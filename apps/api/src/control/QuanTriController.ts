import { db, transaction } from "../db";
import { laVietQrThuCong } from "../boundary/CongThanhToanGateway";
import {
  customerTier,
  M,
  ORDER,
  ORDER_WAITING_PAYMENT,
  PAYMENT,
  ROLE,
  WARRANTY,
} from "@vnwatch/shared";
import { Prisma } from "@prisma/client";
import { BaoHanh, DanhMuc, DonHang, LichSuDonHang, ThanhToan } from "../entity";
import { AuditLogger, EventLogger, recordFailure } from "../services/records";
import { fail } from "../services/errors";
import { hoanTonVaTienKhiHuy, makeId, viewOrder } from "./DatHangController";
import { saveInvoice, type Report } from "../services/reports";

const waitingPayment = {
  TrangThai: ORDER[0],
  thanhtoan: {
    some: { PhuongThuc: { not: "COD" }, TrangThai: PAYMENT.unpaid },
  },
} satisfies Prisma.donhangWhereInput;

export class QuanTriController {
  async xacNhanThanhToan(maTK: number, MaDH: string) {
    const result = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${MaDH} FOR UPDATE`;
      const order = await DonHang.doc({ MaDH }, tx);
      if (!order) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
      const pay = order.thanhtoan[0];
      if (!pay || !laVietQrThuCong(pay) || order.TrangThai === ORDER[5])
        return fail(
          409,
          "VIETQR_KHONG_THE_XAC_NHAN",
          M.VIETQR_KHONG_THE_XAC_NHAN,
        );
      if (
        !Number.isSafeInteger(Number(pay.SoTien)) ||
        Number(pay.SoTien) <= 0 ||
        Number(pay.SoTien) !== Number(order.TongThanhToan)
      )
        return fail(422, "VIETQR_SO_TIEN_SAI", M.VIETQR_SO_TIEN_SAI);
      if (pay.TrangThai === PAYMENT.paid) return { order, changed: false };
      if (order.TrangThai !== ORDER[0] || pay.TrangThai !== PAYMENT.unpaid)
        return fail(
          409,
          "VIETQR_KHONG_THE_XAC_NHAN",
          M.VIETQR_KHONG_THE_XAC_NHAN,
        );
      await ThanhToan.luuKetQuaGiaoDich(tx, pay.MaTT, {
        TrangThai: PAYMENT.paid,
        ThoiGianThanhToan: new Date(),
        KetQuaGiaoDich: M.VIETQR_DA_NHAN_TIEN,
      });
      await LichSuDonHang.luu(tx, {
        MaDH,
        MaTKXuLy: maTK,
        TrangThaiCu: order.TrangThai,
        TrangThaiMoi: order.TrangThai,
        GhiChu: M.VIETQR_XAC_NHAN_THANH_CONG,
      });
      return { order: (await DonHang.doc({ MaDH }, tx))!, changed: true };
    });
    if (result.changed)
      await AuditLogger.ghi("xac_nhan_thanh_toan", {
        maTK,
        MaDH,
        soTien: Number(result.order.TongThanhToan),
      }).catch(recordFailure);
    return viewOrder(result.order);
  }
  async danhSachDon(q: { q?: string; trangThai?: string; trang: number }) {
    const where: Prisma.donhangWhereInput = {
      ...(q.trangThai === ORDER_WAITING_PAYMENT
        ? waitingPayment
        : q.trangThai === ORDER[0]
          ? { TrangThai: ORDER[0], NOT: waitingPayment }
          : q.trangThai
            ? { TrangThai: q.trangThai }
            : {}),
      ...(q.q
        ? {
            OR: [
              { MaDH: { contains: q.q } },
              { SoDienThoaiNhan: { contains: q.q } },
            ],
          }
        : {}),
    };
    const [data, total] = await Promise.all([
      db.donhang.findMany({
        where,
        orderBy: [{ NgayDat: "desc" }, { MaDH: "desc" }],
        skip: (q.trang - 1) * 15,
        take: 15,
        include: { thanhtoan: { take: 1, orderBy: { MaTT: "desc" } } },
      }),
      db.donhang.count({ where }),
    ]);
    return {
      data: data.map((row) => ({
        ...row,
        vietQrThuCong: Boolean(
          row.thanhtoan[0] && laVietQrThuCong(row.thanhtoan[0]),
        ),
      })),
      total,
      trang: q.trang,
      soTrang: Math.ceil(total / 15),
    };
  }
  async chiTietDon(MaDH: string) {
    const row = await DonHang.doc({ MaDH });
    return row
      ? viewOrder(row)
      : fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
  }
  async doiTrangThaiDon(
    maTK: number,
    MaDH: string,
    trangThai: string,
    note: string,
  ) {
    const result = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${MaDH} FOR UPDATE`;
      const row = await DonHang.doc({ MaDH }, tx);
      if (!row) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
      if (row.TrangThai === trangThai)
        return { order: row, previous: row.TrangThai };
      const current = ORDER.indexOf(row.TrangThai as (typeof ORDER)[number]);
      if (
        current < 0 ||
        current >= 4 ||
        (trangThai !== ORDER[5] && trangThai !== ORDER[current + 1])
      )
        return fail(
          409,
          "TRANG_THAI_SAI",
          "Đơn hàng chỉ được chuyển sang bước kế tiếp hoặc hủy trước khi hoàn thành.",
        );
      const pay = row.thanhtoan[0];
      const cancel = trangThai === ORDER[5];
      const completed = trangThai === ORDER[4];
      if (!cancel && pay.PhuongThuc !== "COD" && pay.TrangThai !== PAYMENT.paid)
        return fail(409, "CHUA_THANH_TOAN", M.DON_CAN_THANH_TOAN);
      if (cancel) {
        if (await hoanTonVaTienKhiHuy(tx, row)) {
          note = [note, M.DON_HOAN_TIEN_MO_PHONG]
            .filter(Boolean)
            .join(" ")
            .slice(0, 255);
        }
      }
      if (completed) {
        if (pay.PhuongThuc === "COD")
          await ThanhToan.luuKetQuaGiaoDich(tx, pay.MaTT, {
            TrangThai: PAYMENT.paid,
            ThoiGianThanhToan: new Date(),
          });
        if (row.MaTK !== null) {
          const u = await tx.taikhoan.update({
            where: { MaTK: row.MaTK },
            data: { TongChiTieu: { increment: row.TongThanhToan } },
          });
          await tx.taikhoan.update({
            where: { MaTK: u.MaTK },
            data: { NhomKhachHang: customerTier(Number(u.TongChiTieu)) },
          });
        }
        for (const line of row.chitietdonhang) {
          const details = line.sanpham.ThongSoChiTiet;
          const months =
            details && typeof details === "object" && !Array.isArray(details)
              ? parseInt(String(details.thoiHanBaoHanh), 10)
              : 0;
          if (!Number.isFinite(months) || months <= 0) continue;
          const start = new Date();
          const end = new Date(start);
          const day = start.getUTCDate();
          end.setUTCDate(1);
          end.setUTCMonth(end.getUTCMonth() + months);
          end.setUTCDate(
            Math.min(
              day,
              new Date(
                Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
              ).getUTCDate(),
            ),
          );
          let maPhieu = makeId("BH");
          while (
            await tx.baohanh.findFirst({
              where: { MaPhieu: maPhieu },
              select: { MaBH: true },
            })
          )
            maPhieu = makeId("BH");
          await tx.baohanh.createMany({
            data: Array.from({ length: line.SoLuong }, (_, n) => ({
              MaDH,
              MaSP: line.MaSP,
              MaPhieu: maPhieu,
              SoThuTu: n + 1,
              NgayBatDau: start,
              NgayHetHan: end,
              TrangThai: WARRANTY.valid,
            })),
          });
        }
      }
      await tx.donhang.update({
        where: { MaDH },
        data: {
          TrangThai: trangThai,
          MaNguoiXuLy: maTK,
          NgayCapNhat: new Date(),
        },
      });
      await LichSuDonHang.luu(tx, {
        MaDH,
        TrangThaiCu: row.TrangThai,
        TrangThaiMoi: trangThai,
        MaTKXuLy: maTK,
        GhiChu: note || null,
      });
      return {
        order: (await DonHang.doc({ MaDH }, tx))!,
        previous: row.TrangThai,
      };
    });
    if (result.previous !== trangThai) {
      await AuditLogger.ghi("trang_thai_don", {
        maTK,
        MaDH,
        before: result.previous,
        after: trangThai,
      }).catch(recordFailure);
      if (trangThai === ORDER[4])
        await saveInvoice(result.order).catch(recordFailure);
    }
    return viewOrder(result.order);
  }
  async danhSachKhach(q: string, trang: number) {
    const where = {
      VaiTro: ROLE.customer,
      ...(q
        ? {
            OR: [
              { HoTen: { contains: q } },
              { Email: { contains: q } },
              { SoDienThoai: { contains: q } },
            ],
          }
        : {}),
    };
    const select = {
      MaTK: true,
      HoTen: true,
      Email: true,
      SoDienThoai: true,
      NgayTao: true,
      TongChiTieu: true,
      NhomKhachHang: true,
      TrangThai: true,
    };
    const [data, total] = await Promise.all([
      db.taikhoan.findMany({
        where,
        select,
        orderBy: { NgayTao: "desc" },
        skip: (trang - 1) * 15,
        take: 15,
      }),
      db.taikhoan.count({ where }),
    ]);
    return { data, total, trang, soTrang: Math.ceil(total / 15) };
  }
  async doiTrangThaiKhach(maTK: number, target: number, TrangThai: string) {
    const updated = await db.taikhoan.updateMany({
      where: { MaTK: target, VaiTro: ROLE.customer },
      data: { TrangThai },
    });
    if (!updated.count)
      return fail(
        404,
        "TAI_KHOAN_KHONG_TIM_THAY",
        "Không tìm thấy tài khoản khách hàng.",
      );
    await AuditLogger.ghi("trang_thai_khach_hang", {
      maTK,
      target,
      TrangThai,
    }).catch(recordFailure);
    return { ok: true };
  }
  async luuDanhMuc(
    maTK: number,
    data: {
      TenDM: string;
      MaDMCha: number | null;
      ThuTuHienThi: number;
      MoTa?: string;
    },
    id?: number,
  ) {
    const saved = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDM FROM danhmuc ORDER BY MaDM FOR UPDATE`;
      const all = await tx.danhmuc.findMany();
      const path = new Set<number>(id ? [id] : []);
      let parent = data.MaDMCha;
      while (parent !== null) {
        if (path.has(parent))
          return fail(
            422,
            "DANH_MUC_VONG",
            "Danh mục không thể là cha của chính nó hoặc của tổ tiên.",
          );
        path.add(parent);
        const row = all.find((c) => c.MaDM === parent);
        if (!row)
          return fail(422, "DANH_MUC_SAI", "Danh mục cha không tồn tại.");
        parent = row.MaDMCha;
      }
      if (
        all.some(
          (c) =>
            c.MaDM !== id &&
            c.MaDMCha === data.MaDMCha &&
            c.TenDM.localeCompare(data.TenDM, "vi", { sensitivity: "base" }) ===
              0,
        )
      )
        return fail(422, "DANH_MUC_TRUNG", "Tên danh mục đã tồn tại cùng cấp.");
      return id
        ? tx.danhmuc.update({ where: { MaDM: id }, data })
        : tx.danhmuc.create({ data });
    });
    await AuditLogger.ghi("luu_danh_muc", { maTK, MaDM: saved.MaDM }).catch(
      recordFailure,
    );
    return saved;
  }
  async xoaDanhMuc(maTK: number, id: number) {
    await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDM FROM danhmuc WHERE MaDM=${id} FOR UPDATE`;
      if (
        (await tx.danhmuc.count({ where: { MaDMCha: id } })) ||
        (await tx.sanpham.count({ where: { MaDM: id } }))
      )
        return fail(
          409,
          "DANH_MUC_KHONG_RONG",
          "Danh mục còn danh mục con hoặc sản phẩm. Hãy chuyển chúng trước khi xóa.",
        );
      await tx.danhmuc.delete({ where: { MaDM: id } });
    });
    await AuditLogger.ghi("xoa_danh_muc", { maTK, id }).catch(recordFailure);
    return { ok: true };
  }
  async dashboard(from: Date, to: Date): Promise<Report> {
    const range = { gte: from, lt: to };
    const [states, revenue, top, chat, visual, pending] = await Promise.all([
      db.donhang.groupBy({
        by: ["TrangThai"],
        where: { NgayDat: range },
        _count: { _all: true },
      }),
      db.donhang.aggregate({
        where: { NgayDat: range, TrangThai: ORDER[4] },
        _sum: { TongThanhToan: true },
      }),
      db.chitietdonhang.groupBy({
        by: ["MaSP"],
        where: { donhang: { NgayDat: range, TrangThai: { not: ORDER[5] } } },
        _sum: { SoLuong: true },
        orderBy: { _sum: { SoLuong: "desc" } },
        take: 5,
      }),
      db.tinnhan.count({ where: { NguoiGui: "KhachHang", ThoiGian: range } }),
      EventLogger.dem("visual_search", from, to),
      db.donhang.count({ where: { ...waitingPayment, NgayDat: range } }),
    ]);
    const products = await db.sanpham.findMany({
      where: { MaSP: { in: top.map((p) => p.MaSP) } },
      select: { MaSP: true, TenSP: true },
    });
    return {
      from: from.toISOString().slice(0, 10),
      to: new Date(+to - 1).toISOString().slice(0, 10),
      revenue: Number(revenue._sum.TongThanhToan ?? 0),
      total: states.reduce((sum, row) => sum + row._count._all, 0),
      visual,
      chat,
      statuses: [
        { status: ORDER_WAITING_PAYMENT, count: pending },
        ...ORDER.map((status) => ({
          status,
          count: Math.max(
            0,
            (states.find((s) => s.TrangThai === status)?._count._all ?? 0) -
              (status === ORDER[0] ? pending : 0),
          ),
        })),
      ],
      top: top.map((row) => ({
        name: products.find((p) => p.MaSP === row.MaSP)?.TenSP ?? row.MaSP,
        count: row._sum.SoLuong ?? 0,
      })),
    };
  }
  danhMuc() {
    return DanhMuc.layDanhSach();
  }
  baoHanh(maDH: string) {
    return BaoHanh.layTheoDon(maDH);
  }
}
