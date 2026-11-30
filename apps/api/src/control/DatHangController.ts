import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import {
  COUPON,
  formatVND,
  M,
  METHODS,
  normalizePhone,
  ORDER,
  PAYMENT,
  phonePattern,
  productPattern,
} from "@vnwatch/shared";
import { db, transaction, type Tx } from "../db";
import { env } from "../config";
import {
  ChiTietDonHang,
  DonHang,
  GioHang,
  LichSuDonHang,
  MaGiamGia,
  SanPham,
  TaiKhoan,
  ThanhToan,
} from "../entity";
import {
  CongThanhToanGateway,
  kiemTraCauHinhVietQr,
  laVietQrThuCong,
  type NoticePayment,
} from "../boundary/CongThanhToanGateway";
import { fail } from "../services/errors";
import { AuditLogger, Mailer, recordFailure } from "../services/records";
import { GioHangController, type Line } from "./GioHangController";

const cart = new GioHangController();
export const gateway = new CongThanhToanGateway();
export const muaNgayInput = z.object({
  maSP: z.string().trim().regex(productPattern),
  soLuong: z.number().int().min(1).max(999),
});
export const orderInput = z.object({
  hoTen: z.string().trim().min(2, "Vui lòng nhập họ tên.").max(100),
  soDienThoai: z
    .string()
    .trim()
    .regex(phonePattern, "Số điện thoại Việt Nam không hợp lệ.")
    .transform(normalizePhone),
  diaChi: z.string().trim().min(8, "Địa chỉ nhận hàng cần rõ ràng.").max(255),
  ghiChu: z.string().trim().max(255).default(""),
  maCode: z
    .string()
    .trim()
    .max(30)
    .transform((s) => s.toUpperCase())
    .optional(),
  phuongThuc: z.enum(METHODS),
  tongDaXem: z.number().int().nonnegative().optional(),
  muaNgay: muaNgayInput.optional(),
});
export type OrderInput = z.output<typeof orderInput>;
export const makeId = (prefix: "DH" | "BH") => {
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replaceAll("-", "");
  const tail = Array.from(
    randomBytes(4),
    (n) => "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"[n % 36],
  ).join("");
  return prefix + date + tail;
};
const ref = () => `VN${randomBytes(7).toString("hex")}-${Date.now()}`;
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export function viewOrder(
  order: NonNullable<Awaited<ReturnType<typeof DonHang.doc>>>,
) {
  return {
    ...order,
    vietQrThuCong: Boolean(
      order.thanhtoan[0] && laVietQrThuCong(order.thanhtoan[0]),
    ),
    lichsudonhang: order.lichsudonhang.map((row) => ({
      ...row,
      GhiChu: row.GhiChu?.startsWith("idempotency:") ? null : row.GhiChu,
    })),
  };
}
export async function hoanTonVaTienKhiHuy(
  tx: Tx,
  order: NonNullable<Awaited<ReturnType<typeof DonHang.doc>>>,
) {
  const pay = order.thanhtoan[0];
  const refund = pay?.TrangThai === PAYMENT.paid;
  if (pay && refund && laVietQrThuCong(pay))
    return fail(409, "HOAN_TIEN_CAN_XU_LY", M.VIETQR_HOAN_TIEN_THU_CONG);
  // Cổng thật có thể đã nhận tiền dù callback chưa tới VNWatch.
  if (pay?.PhuongThuc === "VNPAY" && env.VNPAY_MODE === "real")
    return fail(409, "HOAN_TIEN_CAN_XU_LY", M.DON_HOAN_TIEN_LIEN_HE);
  for (const line of order.chitietdonhang)
    await tx.sanpham.update({
      where: { MaSP: line.MaSP },
      data: { SoLuongTon: { increment: line.SoLuong } },
    });
  if (refund)
    await ThanhToan.luuKetQuaGiaoDich(tx, pay.MaTT, {
      TrangThai: PAYMENT.refund,
      KetQuaGiaoDich: M.DON_HOAN_TIEN_MO_PHONG,
    });
  return refund;
}
export class DatHangController {
  async huyDonHang(maTK: number, MaDH: string) {
    const result = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${MaDH} FOR UPDATE`;
      const row = await DonHang.doc({ MaDH, MaTK: maTK }, tx);
      if (!row) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
      if (row.TrangThai === ORDER[5]) return { row, changed: false };
      if (row.TrangThai !== ORDER[0])
        return fail(409, "DON_HUY_KHONG_HOP_LE", M.DON_HUY_KHONG_HOP_LE);
      if (row.thanhtoan[0] && laVietQrThuCong(row.thanhtoan[0]))
        return fail(409, "THANH_TOAN_CAN_DOI_SOAT", M.VIETQR_CAN_LIEN_HE);
      const refund = await hoanTonVaTienKhiHuy(tx, row);
      await tx.donhang.update({
        where: { MaDH },
        data: { TrangThai: ORDER[5], NgayCapNhat: new Date() },
      });
      await LichSuDonHang.luu(tx, {
        MaDH,
        TrangThaiCu: row.TrangThai,
        TrangThaiMoi: ORDER[5],
        MaTKXuLy: maTK,
        GhiChu: refund ? M.DON_HOAN_TIEN_MO_PHONG : M.DON_HUY_THANH_CONG,
      });
      return {
        row: (await DonHang.doc({ MaDH, MaTK: maTK }, tx))!,
        changed: true,
      };
    });
    if (result.changed)
      await AuditLogger.ghi("trang_thai_don", {
        maTK,
        MaDH,
        before: ORDER[0],
        after: ORDER[5],
      }).catch(recordFailure);
    return viewOrder(result.row);
  }
  async chonLaiPhuongThuc(
    maTK: number,
    MaDH: string,
    method: (typeof METHODS)[number] | null,
  ) {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${MaDH} FOR UPDATE`;
      const order = await DonHang.doc({ MaDH, MaTK: maTK }, tx);
      if (!order) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
      const pay = order.thanhtoan[0];
      if (pay && laVietQrThuCong(pay))
        return fail(409, "THANH_TOAN_CAN_DOI_SOAT", M.VIETQR_CAN_LIEN_HE);
      if (
        !pay ||
        order.TrangThai !== ORDER[0] ||
        pay.TrangThai !== PAYMENT.unpaid ||
        pay.PhuongThuc === "COD" ||
        (method !== null && pay.MaGiaoDich)
      )
        return fail(409, "THANH_TOAN_KHONG_HOP_LE", M.THANH_TOAN_KHONG_DOI);
      if (
        pay.MaGiaoDich &&
        pay.PhuongThuc === "VNPAY" &&
        env.VNPAY_MODE === "real"
      )
        return fail(409, "THANH_TOAN_CAN_DOI_SOAT", M.DON_HOAN_TIEN_LIEN_HE);
      await ThanhToan.luuKetQuaGiaoDich(tx, pay.MaTT, {
        PhuongThuc: method ?? pay.PhuongThuc,
        MaGiaoDich: method && method !== "COD" ? ref() : null,
        KetQuaGiaoDich:
          method === "VIETQR" && env.VIETQR_MODE === "manual"
            ? M.VIETQR_CHO_DOI_SOAT
            : null,
      });
      return viewOrder((await DonHang.doc({ MaDH, MaTK: maTK }, tx))!);
    });
  }
  async layThongTinDatHang(maTK: number, muaNgay?: Line) {
    const [gioHang, taiKhoan] = await Promise.all([
      muaNgay ? cart.chuyenDatHang(maTK, db, muaNgay) : cart.layGioHang(maTK),
      TaiKhoan.layThongTinDaLuu(db, maTK),
    ]);
    return { gioHang, taiKhoan };
  }
  async apDungMaGiamGia(maTK: number, maCode: string, muaNgay?: Line) {
    const { tamTinh } = await cart.chuyenDatHang(maTK, db, muaNgay);
    const tienGiam = await this.checkCoupon(
      db,
      maCode.trim().toUpperCase(),
      tamTinh,
    );
    return { tamTinh, tienGiam, tongThanhToan: tamTinh - tienGiam };
  }
  private async checkCoupon(tx: Tx, maCode: string, tamTinh: number) {
    const code = await MaGiamGia.kiemTraMa(tx, maCode);
    if (!code)
      return fail(
        422,
        "MAGIAMGIA_KHONG_TIM_THAY",
        "Mã giảm giá không tồn tại.",
      );
    if (code.TrangThai !== COUPON.active)
      return fail(422, "MAGIAMGIA_NGUNG", "Mã giảm giá đã ngừng hoạt động.");
    if (code.NgayBatDau > new Date())
      return fail(
        422,
        "MAGIAMGIA_CHUA_DEN_HAN",
        "Mã giảm giá chưa đến thời gian áp dụng.",
      );
    if (code.NgayHetHan <= new Date())
      return fail(422, "MAGIAMGIA_HET_HAN", "Mã giảm giá đã hết hạn.");
    if (code.SoLuotDaDung >= code.SoLuotToiDa)
      return fail(422, "MAGIAMGIA_HET_LUOT", "Mã giảm giá đã hết lượt.");
    if (tamTinh < Number(code.GiaTriToiThieu))
      return fail(
        422,
        "MAGIAMGIA_TOI_THIEU",
        `Đơn hàng cần đạt tối thiểu ${formatVND(String(code.GiaTriToiThieu))}.`,
      );
    return Math.min(
      tamTinh,
      code.LoaiGiam === COUPON.percent
        ? Math.floor((tamTinh * Number(code.GiaTriGiam)) / 100)
        : Number(code.GiaTriGiam),
    );
  }
  kiemTraThongTinNhanHang(data: unknown) {
    return orderInput.parse(data);
  }
  async xacNhanDatHang(maTK: number, b: OrderInput, key: string) {
    if (b.phuongThuc === "VIETQR" && env.VIETQR_MODE === "manual")
      kiemTraCauHinhVietQr();
    const signature = `idempotency:${digest(key)}:`;
    const fingerprint = digest(JSON.stringify(b));
    const result = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaTK FROM taikhoan WHERE MaTK=${maTK} FOR UPDATE`;
      const old = await tx.lichsudonhang.findFirst({
        where: { MaTKXuLy: maTK, GhiChu: { startsWith: signature } },
      });
      if (old) {
        if (old.GhiChu !== signature + fingerprint)
          return fail(
            409,
            "YEU_CAU_TRUNG",
            "Yêu cầu này đã được dùng cho thông tin đặt hàng khác.",
          );
        const existing = await DonHang.doc({ MaDH: old.MaDH, MaTK: maTK }, tx);
        if (existing) return { order: existing, retry: true };
      }
      const receiver = await TaiKhoan.layThongTinDaLuu(tx, maTK);
      const { items } = await cart.chuyenDatHang(maTK, tx, b.muaNgay);
      // Đọc giá tại phiên bản đã khóa để đơn lấy đúng giá trước khi trừ tồn.
      for (const item of items)
        await tx.$queryRaw`SELECT MaSP FROM sanpham WHERE MaSP=${item.maSP} FOR UPDATE`;
      const products = await tx.$queryRaw<
        {
          MaSP: string;
          GiaBan: string;
          SoLuongTon: number;
          TrangThai: string;
        }[]
      >`SELECT MaSP, GiaBan, SoLuongTon, TrangThai FROM sanpham WHERE MaSP IN (${Prisma.join(items.map((i) => i.maSP))}) FOR UPDATE`;
      const prices = new Map(products.map((p) => [p.MaSP, Number(p.GiaBan)]));
      const snapshot = items.map((i) => ({
        MaSP: i.maSP,
        SoLuong: i.soLuong,
        DonGia: prices.get(i.maSP) ?? i.giaBan,
        ThanhTien: (prices.get(i.maSP) ?? i.giaBan) * i.soLuong,
      }));
      const subtotal = snapshot.reduce((sum, i) => sum + i.ThanhTien, 0);
      if (!Number.isSafeInteger(subtotal) || subtotal > 999999999999999)
        return fail(422, "TONG_QUA_LON", "Tổng đơn hàng vượt giới hạn.");
      if (b.maCode)
        await tx.$queryRaw`SELECT MaCode FROM magiamgia WHERE MaCode=${b.maCode} FOR UPDATE`;
      const discount = b.maCode
        ? await this.checkCoupon(tx, b.maCode, subtotal)
        : 0;
      const total = subtotal - discount;
      if (b.tongDaXem !== undefined && b.tongDaXem !== total)
        return fail(
          409,
          "TONG_DA_DOI",
          "Tổng đơn hàng đã đổi. Vui lòng kiểm tra lại.",
        );
      if (b.phuongThuc !== "COD" && total <= 0)
        return fail(
          422,
          "TONG_BANG_KHONG",
          "Vui lòng chọn COD khi tổng đơn bằng 0 đ.",
        );
      for (const row of snapshot) {
        if (!(await SanPham.truTonKho(tx, row.MaSP, row.SoLuong)).count)
          return fail(409, "GIO_VUOT_TON_KHO", M.GIO_VUOT_TON_KHO);
      }
      if (b.maCode && !(await MaGiamGia.tangLuotDung(tx, b.maCode)))
        return fail(409, "MAGIAMGIA_HET_LUOT", "Mã giảm giá đã hết lượt.");
      const maDH = await this.taoDonHang(
        tx,
        maTK,
        b,
        subtotal,
        discount,
        signature + fingerprint,
        snapshot,
      );
      const order = await DonHang.doc({ MaDH: maDH }, tx);
      if (!order) throw new Error("Không đọc được đơn vừa tạo.");
      return { order, retry: false, email: receiver.Email };
    });
    if (result.email)
      await Mailer.xacNhan(
        result.order.MaDH,
        result.email,
        result.order.HoTenNhan,
      ).catch(recordFailure);
    return { order: viewOrder(result.order), retry: result.retry };
  }
  async taoDonHang(
    tx: Tx,
    maTK: number,
    b: OrderInput,
    subtotal: number,
    discount: number,
    note: string,
    lines: {
      MaSP: string;
      SoLuong: number;
      DonGia: number;
      ThanhTien: number;
    }[],
  ) {
    let maDH = makeId("DH");
    while (
      await tx.donhang.findUnique({
        where: { MaDH: maDH },
        select: { MaDH: true },
      })
    )
      maDH = makeId("DH");
    await DonHang.taoDonHang(tx, {
      MaDH: maDH,
      MaTK: maTK,
      HoTenNhan: b.hoTen,
      SoDienThoaiNhan: b.soDienThoai,
      DiaChiNhan: b.diaChi,
      GhiChu: b.ghiChu || null,
      MaCode: b.maCode || null,
      TamTinh: subtotal,
      TienGiam: discount,
      TongThanhToan: subtotal - discount,
      TrangThai: ORDER[0],
    });
    await ChiTietDonHang.luuChiTiet(
      tx,
      lines.map((i) => ({ ...i, MaDH: maDH })),
    );
    await ThanhToan.taoThanhToan(tx, {
      MaDH: maDH,
      PhuongThuc: b.phuongThuc,
      SoTien: subtotal - discount,
      TrangThai: PAYMENT.unpaid,
      MaGiaoDich: b.phuongThuc === "COD" ? null : ref(),
      KetQuaGiaoDich:
        b.phuongThuc === "VIETQR" && env.VIETQR_MODE === "manual"
          ? M.VIETQR_CHO_DOI_SOAT
          : null,
    });
    await LichSuDonHang.luu(tx, {
      MaDH: maDH,
      MaTKXuLy: maTK,
      TrangThaiMoi: ORDER[0],
      GhiChu: note,
    });
    await TaiKhoan.luuThongTinNhanHang(tx, maTK, b.soDienThoai, b.diaChi);
    if (!b.muaNgay) await GioHang.xoaMatHangDaDat(tx, maTK);
    return maDH;
  }
  async guiYeuCauThanhToan(
    maTK: number,
    maDH: string,
    ip: string,
  ): Promise<{
    order: ReturnType<typeof viewOrder>;
    payment: Awaited<
      ReturnType<CongThanhToanGateway["guiYeuCauThanhToan"]>
    > | null;
  }> {
    const order = await DonHang.doc({ MaDH: maDH, MaTK: maTK });
    if (!order) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
    const pay = order.thanhtoan[0];
    if (
      !pay ||
      pay.PhuongThuc === "COD" ||
      pay.TrangThai !== PAYMENT.unpaid ||
      order.TrangThai === ORDER[5]
    )
      return { order: viewOrder(order), payment: null };
    if (!pay.MaGiaoDich) return { order: viewOrder(order), payment: null };
    if (
      env.VIETQR_MODE === "manual" &&
      pay.PhuongThuc === "VIETQR" &&
      pay.KetQuaGiaoDich !== M.VIETQR_CHO_DOI_SOAT
    ) {
      kiemTraCauHinhVietQr();
      await transaction(async (tx) => {
        await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${maDH} FOR UPDATE`;
        const current = await DonHang.doc({ MaDH: maDH, MaTK: maTK }, tx);
        const payment = current?.thanhtoan[0];
        if (
          current?.TrangThai !== ORDER[5] &&
          payment?.PhuongThuc === "VIETQR" &&
          payment.TrangThai === PAYMENT.unpaid
        )
          await ThanhToan.luuKetQuaGiaoDich(tx, payment.MaTT, {
            KetQuaGiaoDich: M.VIETQR_CHO_DOI_SOAT,
          });
      });
      return this.guiYeuCauThanhToan(maTK, maDH, ip);
    }
    return {
      order: viewOrder(order),
      payment: await gateway.guiYeuCauThanhToan(
        maDH,
        Number(pay.SoTien),
        pay.PhuongThuc,
        pay.MaGiaoDich,
        ip,
        laVietQrThuCong(pay),
      ),
    };
  }
  async thanhToanLai(
    maTK: number,
    maDH: string,
    method: "VIETQR" | "VNPAY",
    ip: string,
  ) {
    await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${maDH} FOR UPDATE`;
      const order = await DonHang.doc({ MaDH: maDH, MaTK: maTK }, tx);
      if (!order) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
      const pay = order.thanhtoan[0];
      if (
        !pay ||
        pay.PhuongThuc === "COD" ||
        pay.TrangThai !== PAYMENT.unpaid ||
        order.TrangThai === ORDER[5]
      )
        return fail(
          409,
          "THANH_TOAN_KHONG_HOP_LE",
          "Đơn này không thể thanh toán lại.",
        );
      if (laVietQrThuCong(pay)) {
        if (method !== "VIETQR")
          return fail(409, "THANH_TOAN_CAN_DOI_SOAT", M.VIETQR_CAN_LIEN_HE);
        return;
      }
      if (
        pay.MaGiaoDich &&
        pay.PhuongThuc === "VNPAY" &&
        env.VNPAY_MODE === "real"
      )
        return fail(409, "THANH_TOAN_CAN_DOI_SOAT", M.DON_HOAN_TIEN_LIEN_HE);
      await ThanhToan.luuKetQuaGiaoDich(tx, pay.MaTT, {
        PhuongThuc: method,
        MaGiaoDich: ref(),
        KetQuaGiaoDich:
          method === "VIETQR" && env.VIETQR_MODE === "manual"
            ? M.VIETQR_CHO_DOI_SOAT
            : null,
      });
    });
    return this.guiYeuCauThanhToan(maTK, maDH, ip);
  }
  xacThucGiaoDich(
    known: { SoTien: unknown; MaGiaoDich: string | null; PhuongThuc: string },
    n: NoticePayment,
  ) {
    if (known.MaGiaoDich !== n.ref || known.PhuongThuc !== n.method)
      return fail(
        409,
        "GIAO_DICH_KHONG_KHOP",
        "Mã giao dịch không khớp với đơn hàng.",
      );
    if (Number(known.SoTien) !== n.soTien)
      return fail(422, "SAI_SO_TIEN", "Số tiền thanh toán không khớp.");
  }
  async luuKetQuaGiaoDich(n: NoticePayment) {
    const lookup = await db.thanhtoan.findFirst({
      where: { MaGiaoDich: n.ref, ...(n.maDH ? { MaDH: n.maDH } : {}) },
    });
    if (!lookup) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaDH FROM donhang WHERE MaDH=${lookup.MaDH} FOR UPDATE`;
      const order = await DonHang.doc({ MaDH: lookup.MaDH }, tx);
      if (!order) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
      const current = order.thanhtoan[0];
      if (current && laVietQrThuCong(current))
        return fail(403, "VIETQR_MOCK_TAT", M.VIETQR_MOCK_TAT);
      this.xacThucGiaoDich(current, n);
      if (current.TrangThai === PAYMENT.paid)
        return { maDH: order.MaDH, paid: true, retry: true };
      if (current.TrangThai !== PAYMENT.unpaid || order.TrangThai === ORDER[5])
        return fail(409, "DON_DA_HUY", "Đơn hàng đã hủy.");
      if (n.expires && n.expires < Date.now())
        return fail(409, "GIAO_DICH_HET_HAN", "Mã giao dịch đã hết hạn.");
      await ThanhToan.luuKetQuaGiaoDich(tx, current.MaTT, {
        TrangThai: n.success ? PAYMENT.paid : PAYMENT.unpaid,
        ThoiGianThanhToan: n.success ? new Date() : null,
        KetQuaGiaoDich: n.ketQua.slice(0, 100),
      });
      return { maDH: order.MaDH, paid: n.success, retry: false };
    });
  }
}
