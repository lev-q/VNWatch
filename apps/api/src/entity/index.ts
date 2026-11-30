import { Prisma } from "@prisma/client";
import { db, type Tx } from "../db";
import { INTENT, PRODUCT, REVIEW } from "@vnwatch/shared";
import { similarity, type Feature } from "../services/visual";

const visible = { TrangThai: PRODUCT.active };
export const literalLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");
export class SanPham {
  static laySanPhamNoiBat() {
    return db.sanpham.findMany({
      where: { ...visible, SoLuongTon: { gt: 0 } },
      orderBy: [{ chitietdonhang: { _count: "desc" } }, { MaSP: "asc" }],
      take: 8,
    });
  }
  static timSanPham(q: string) {
    return db.sanpham.findMany({
      where: {
        ...visible,
        OR: [
          { TenSP: { contains: literalLike(q) } },
          { ThuongHieu: { contains: literalLike(q) } },
          { MaSP: { contains: literalLike(q) } },
        ],
      },
      orderBy: [{ SoLuongTon: "desc" }, { MaSP: "asc" }],
      take: 40,
    });
  }
  static layDanhSachTheoMa(ids: string[]) {
    return db.sanpham.findMany({ where: { ...visible, MaSP: { in: ids } } });
  }
  static traCuuTuVan(q: {
    tuKhoa?: string;
    thuongHieu?: string;
    giaTu?: number;
    giaDen?: number;
    kieuMay?: string;
    conHang?: boolean;
    maSP?: string;
  }) {
    return db.sanpham.findMany({
      where: {
        ...visible,
        ...(q.maSP ? { MaSP: q.maSP } : {}),
        ...(q.thuongHieu ? { ThuongHieu: q.thuongHieu } : {}),
        ...(q.kieuMay ? { KieuMay: q.kieuMay } : {}),
        ...(q.conHang !== undefined
          ? { SoLuongTon: q.conHang ? { gt: 0 } : 0 }
          : {}),
        ...(q.giaTu !== undefined || q.giaDen !== undefined
          ? {
              GiaBan: {
                ...(q.giaTu !== undefined ? { gte: q.giaTu } : {}),
                ...(q.giaDen !== undefined ? { lte: q.giaDen } : {}),
              },
            }
          : {}),
        ...(q.tuKhoa
          ? {
              OR: [
                { MaSP: { contains: literalLike(q.tuKhoa) } },
                { TenSP: { contains: literalLike(q.tuKhoa) } },
                { ThuongHieu: { contains: literalLike(q.tuKhoa) } },
              ],
            }
          : {}),
      },
      orderBy: [{ GiaBan: "asc" }, { MaSP: "asc" }],
      take: 10,
      select: {
        MaSP: true,
        TenSP: true,
        ThuongHieu: true,
        GiaBan: true,
        SoLuongTon: true,
        KieuMay: true,
        ChatLieuDay: true,
        ThongSoChiTiet: true,
      },
    });
  }
  static layChiTiet(maSP: string) {
    return db.sanpham.findFirst({
      where: { MaSP: maSP, ...visible },
      include: {
        danhmuc: true,
        hinhanhsanpham: {
          orderBy: { ThuTu: "asc" },
          select: { MaHA: true, DuongDan: true, ThuTu: true },
        },
        danhgiasanpham: {
          where: { TrangThai: REVIEW.visible },
          orderBy: { NgayDanhGia: "desc" },
          take: 60,
          select: {
            MaDG: true,
            SoSao: true,
            NoiDung: true,
            NgayDanhGia: true,
            taikhoan: { select: { HoTen: true } },
          },
        },
      },
    });
  }
  static laySanPham(MaSP: string, tx: Tx = db) {
    return tx.sanpham.findUnique({ where: { MaSP } });
  }
  static laySanPhamTheoDanhSach(ids: string[], tx: Tx = db) {
    return tx.sanpham.findMany({ where: { MaSP: { in: ids } } });
  }
  static timTheoMa(MaSP: string, tx: Tx = db) {
    return tx.sanpham.findUnique({
      where: { MaSP },
      include: { hinhanhsanpham: { orderBy: { ThuTu: "asc" } } },
    });
  }
  static timTheoMaSP = SanPham.timTheoMa;
  static layDanhSach(args: Prisma.sanphamFindManyArgs) {
    return db.sanpham.findMany(args);
  }
  static taoMoi(tx: Tx, data: Prisma.sanphamUncheckedCreateInput) {
    return tx.sanpham.create({ data });
  }
  static capNhat(
    tx: Tx,
    MaSP: string,
    data: Prisma.sanphamUncheckedUpdateInput,
  ) {
    return tx.sanpham.update({ where: { MaSP }, data });
  }
  static xoa(tx: Tx, MaSP: string) {
    return tx.sanpham.delete({ where: { MaSP } });
  }
  static async getSanPham(
    where: Prisma.sanphamWhereInput,
    matchesSpecs?: (specs: Prisma.JsonValue) => boolean,
  ) {
    const rows = await db.sanpham.findMany({
      where: { ...where, ...visible, SoLuongTon: { gt: 0 } },
      orderBy: [{ GiaBan: "asc" }, { MaSP: "asc" }],
      take: matchesSpecs ? undefined : 5,
    });
    return matchesSpecs
      ? rows.filter((row) => matchesSpecs(row.ThongSoChiTiet)).slice(0, 5)
      : rows;
  }
  static async layThuongHieu() {
    const rows = await db.sanpham.findMany({
      where: visible,
      select: { ThuongHieu: true },
      distinct: ["ThuongHieu"],
    });
    return rows.map((row) => row.ThuongHieu);
  }
  static kiemTraTonKho(tx: Tx, MaSP: string, SoLuong: number) {
    return tx.sanpham.findFirst({
      where: { MaSP, ...visible, SoLuongTon: { gte: SoLuong } },
    });
  }
  static truTonKho(tx: Tx, MaSP: string, SoLuong: number) {
    return tx.sanpham.updateMany({
      where: { MaSP, ...visible, SoLuongTon: { gte: SoLuong } },
      data: { SoLuongTon: { decrement: SoLuong } },
    });
  }
}
export class HinhAnhSanPham {
  static async soKhopVectorDacTrung(query: Feature) {
    const images = await db.hinhanhsanpham.findMany({
      where: { DacTrungAnh: { not: Prisma.DbNull }, sanpham: visible },
      select: { MaSP: true, DacTrungAnh: true },
    });
    const aggregate = new Map<string, number>();
    for (const img of images) {
      const data = img.DacTrungAnh;
      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        !Array.isArray(data.vector)
      )
        continue;
      aggregate.set(
        img.MaSP,
        Math.max(
          aggregate.get(img.MaSP) ?? 0,
          similarity(query, data as unknown as Feature),
        ),
      );
    }
    return Array.from(aggregate, ([maSP, score]) => ({ maSP, score })).sort(
      (a, b) => b.score - a.score,
    );
  }
}
export class GioHang {
  static layMatHang(tx: Tx, MaTK: number, MaSP: string) {
    return tx.giohang.findUnique({ where: { MaTK_MaSP: { MaTK, MaSP } } });
  }
  static layDanhSachMatHang(MaTK: number, tx: Tx = db) {
    return tx.giohang.findMany({
      where: { MaTK },
      orderBy: { MaSP: "asc" },
      include: {
        sanpham: {
          select: {
            MaSP: true,
            TenSP: true,
            GiaBan: true,
            HinhAnh: true,
            SoLuongTon: true,
            TrangThai: true,
            ThuongHieu: true,
          },
        },
      },
    });
  }
  static themHoacCapNhat(tx: Tx, MaTK: number, MaSP: string, SoLuong: number) {
    return tx.giohang.upsert({
      where: { MaTK_MaSP: { MaTK, MaSP } },
      create: { MaTK, MaSP, SoLuong },
      update: { SoLuong, NgayCapNhat: new Date() },
    });
  }
  static capNhatSoLuong = GioHang.themHoacCapNhat;
  static xoaMatHang(tx: Tx, MaTK: number, MaSP: string) {
    return tx.giohang.deleteMany({ where: { MaTK, MaSP } });
  }
  static xoaMatHangDaDat(tx: Tx, MaTK: number) {
    return tx.giohang.deleteMany({ where: { MaTK } });
  }
}
export class TaiKhoan {
  static layThongTinDaLuu(tx: Tx, MaTK: number) {
    return tx.taikhoan.findUniqueOrThrow({
      where: { MaTK },
      select: {
        HoTen: true,
        Email: true,
        SoDienThoai: true,
        DiaChiMacDinh: true,
      },
    });
  }
  static luuThongTinNhanHang(
    tx: Tx,
    MaTK: number,
    SoDienThoai: string,
    DiaChiMacDinh: string,
  ) {
    return tx.taikhoan.update({
      where: { MaTK },
      data: { SoDienThoai, DiaChiMacDinh },
    });
  }
}
export class MaGiamGia {
  static kiemTraMa(tx: Tx, MaCode: string) {
    return tx.magiamgia.findUnique({ where: { MaCode } });
  }
  static tangLuotDung(tx: Tx, MaCode: string) {
    return tx.$executeRaw`UPDATE magiamgia SET SoLuotDaDung=SoLuotDaDung+1 WHERE MaCode=${MaCode} AND SoLuotDaDung<SoLuotToiDa`;
  }
}
export class DonHang {
  static taoDonHang(tx: Tx, data: Prisma.donhangUncheckedCreateInput) {
    return tx.donhang.create({ data });
  }
  static doc(where: Prisma.donhangWhereInput, tx: Tx = db) {
    return tx.donhang.findFirst({
      where,
      include: {
        chitietdonhang: {
          orderBy: { MaSP: "asc" },
          include: {
            sanpham: {
              select: { TenSP: true, HinhAnh: true, ThongSoChiTiet: true },
            },
          },
        },
        thanhtoan: { orderBy: { MaTT: "desc" }, take: 1 },
        lichsudonhang: { orderBy: [{ ThoiGian: "asc" }, { MaLS: "asc" }] },
      },
    });
  }
}
export class ChiTietDonHang {
  static luuChiTiet(tx: Tx, data: Prisma.chitietdonhangCreateManyInput[]) {
    return tx.chitietdonhang.createMany({ data });
  }
  static coPhatSinhGiaoDich(tx: Tx, MaSP: string) {
    return tx.chitietdonhang.count({ where: { MaSP } });
  }
}
export class ThanhToan {
  static taoThanhToan(tx: Tx, data: Prisma.thanhtoanUncheckedCreateInput) {
    return tx.thanhtoan.create({ data });
  }
  static luuKetQuaGiaoDich(
    tx: Tx,
    MaTT: number,
    data: Prisma.thanhtoanUncheckedUpdateInput,
  ) {
    return tx.thanhtoan.update({ where: { MaTT }, data });
  }
}
export class DanhMuc {
  static layDanhSach() {
    return db.danhmuc.findMany({
      orderBy: [{ ThuTuHienThi: "asc" }, { MaDM: "asc" }],
      include: { _count: { select: { sanpham: true } } },
    });
  }
}
export class LichSuDonHang {
  static luu(tx: Tx, data: Prisma.lichsudonhangUncheckedCreateInput) {
    return tx.lichsudonhang.create({ data });
  }
}
export class BaoHanh {
  static layTheoDon(MaDH: string) {
    return db.baohanh.findMany({
      where: { MaDH },
      include: { sanpham: { select: { TenSP: true } } },
    });
  }
}
export class DanhGiaSanPham {
  static danhGia(data: Prisma.danhgiasanphamUncheckedCreateInput, tx: Tx = db) {
    return tx.danhgiasanpham.create({ data });
  }
}
export class HoiThoai {
  static getHoiThoai(MaHoiThoai: string, tx: Tx = db) {
    return tx.hoithoai.findUnique({ where: { MaHoiThoai } });
  }
  static layDanhSachCuaKhach(MaTK: number, skip: number, take: number) {
    return db.hoithoai.findMany({
      where: { MaTK, tinnhan: { some: {} } },
      orderBy: [{ NgayCapNhat: "desc" }, { MaHoiThoai: "desc" }],
      select: {
        MaHoiThoai: true,
        TieuDe: true,
        TrangThai: true,
        NgayCapNhat: true,
      },
      skip,
      take,
    });
  }
}
export class TinNhan {
  static saveTinNhan(data: Prisma.tinnhanUncheckedCreateInput, tx: Tx = db) {
    return tx.tinnhan.create({ data });
  }
  static getLichSuTinNhan(MaHoiThoai: string, take = 60, tx: Tx = db) {
    return tx.tinnhan
      .findMany({ where: { MaHoiThoai }, orderBy: { MaTinNhan: "desc" }, take })
      .then((rows) => rows.reverse());
  }
  static layTinNhanCuaKhach(MaHoiThoai: string, take: number, before?: number) {
    return db.tinnhan.findMany({
      where: {
        MaHoiThoai,
        ...(before === undefined ? {} : { MaTinNhan: { lt: before } }),
        OR: [{ YDinh: null }, { YDinh: { not: INTENT.contact } }],
      },
      orderBy: { MaTinNhan: "desc" },
      take,
    });
  }
}
