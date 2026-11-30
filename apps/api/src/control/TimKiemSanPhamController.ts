import { M, PRODUCT } from "@vnwatch/shared";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "../db";
import { DanhMuc, HinhAnhSanPham, SanPham, literalLike } from "../entity";
import { fail } from "../services/errors";
import { featureExtractor } from "../services/visual";
import { EventLogger, recordFailure } from "../services/records";
import { env } from "../config";

export const catalogFilters = z
  .object({
    q: z.string().trim().max(100).optional(),
    maDM: z.coerce.number().int().positive().optional(),
    thuongHieu: z.string().trim().max(100).optional(),
    kieuMay: z.string().trim().max(50).optional(),
    chatLieuDay: z.string().trim().max(50).optional(),
    gioiTinh: z.string().trim().max(50).optional(),
    duongKinhMat: z.string().trim().max(100).optional(),
    chatLieuVo: z.string().trim().max(100).optional(),
    matKinh: z.string().trim().max(100).optional(),
    xuatXu: z.string().trim().max(100).optional(),
    uuDai: z.enum(["1"]).optional(),
    conHang: z.enum(["1"]).optional(),
    anhThat: z.enum(["1"]).optional(),
    min: z.coerce.number().int().nonnegative().optional(),
    max: z.coerce.number().int().nonnegative().optional(),
    sapXep: z.enum(["moi", "gia-tang", "gia-giam", "ban-chay"]).default("moi"),
    trang: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
  })
  .refine(
    (data) =>
      data.min === undefined || data.max === undefined || data.min <= data.max,
    {
      path: ["max"],
      message: "Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.",
    },
  );

export class TimKiemSanPhamController {
  layGoiY() {
    return SanPham.laySanPhamNoiBat();
  }
  async timKiem(tuKhoa: string) {
    const rows = tuKhoa
      ? await SanPham.timSanPham(tuKhoa)
      : await this.layGoiY();
    return {
      data: rows,
      message: rows.length ? undefined : M.TIM_KIEM_KHONG_THAY,
    };
  }
  async timKiemBangAnh(file?: Express.Multer.File) {
    if (
      !file ||
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
    )
      return fail(422, "ANH_LOI", M.ANH_LOI);
    let query;
    try {
      query = await featureExtractor.tinhDacTrungAnh(file.buffer, true);
    } catch {
      return fail(422, "ANH_LOI", M.ANH_LOI);
    }
    const matched = (await HinhAnhSanPham.soKhopVectorDacTrung(query))
      .filter(
        (item) => item.score > 0 && item.score >= env.VISUAL_SEARCH_THRESHOLD,
      )
      .slice(0, 8);
    await EventLogger.ghi("visual_search", { ketQua: matched.length }).catch(
      recordFailure,
    );
    if (!matched.length) return fail(422, "ANH_LOI", M.ANH_LOI);
    const rows = await SanPham.layDanhSachTheoMa(
      matched.map((item) => item.maSP),
    );
    if (!rows.length) return fail(422, "ANH_LOI", M.ANH_LOI);
    return {
      data: matched.flatMap((item) =>
        rows
          .filter((row) => row.MaSP === item.maSP)
          .map((row) => ({
            ...row,
            doTuongDong: Math.round(item.score * 100),
          })),
      ),
    };
  }
  async xemChiTiet(maSP: string) {
    return (
      (await SanPham.layChiTiet(maSP)) ??
      fail(404, "SP_KHONG_CON_KINH_DOANH", M.SP_KHONG_CON_KINH_DOANH)
    );
  }
  async danhMuc() {
    return DanhMuc.layDanhSach();
  }
  soSanh(ids: string[]) {
    return SanPham.layDanhSachTheoMa(ids);
  }
  async boLoc() {
    const [rows, categories] = await Promise.all([
      db.sanpham.findMany({
        where: { TrangThai: PRODUCT.active },
        select: {
          ThuongHieu: true,
          ChatLieuDay: true,
          KieuMay: true,
          ThongSoChiTiet: true,
          MaDM: true,
        },
      }),
      DanhMuc.layDanhSach(),
    ]);
    const distinct = (values: (string | null | undefined)[]) =>
      [...new Set(values.filter((s): s is string => !!s))].sort(
        (first, second) => first.localeCompare(second, "vi", { numeric: true }),
      );
    const spec = (json: Prisma.JsonValue, key: string) => {
      if (!json || typeof json !== "object" || Array.isArray(json)) return;
      const value = json[key];
      return typeof value === "string" ? value : undefined;
    };
    const brandCountries: Record<string, string> = Object.create(null);
    const brandCounts: Record<string, number> = Object.create(null);
    for (const row of rows) {
      const country =
        spec(row.ThongSoChiTiet, "xuatXuThuongHieu") ??
        spec(row.ThongSoChiTiet, "xuatXu");
      if (country)
        brandCountries[row.ThuongHieu] =
          country === "Thụy Sỹ" ? "Thụy Sĩ" : country;
      brandCounts[row.ThuongHieu] = (brandCounts[row.ThuongHieu] ?? 0) + 1;
    }
    const brandsByCategory = Object.fromEntries(
      categories.map((category) => {
        const ids = descendantIds(category.MaDM, categories);
        return [
          category.MaDM,
          distinct(
            rows
              .filter((row) => ids.has(row.MaDM))
              .map((row) => row.ThuongHieu),
          ),
        ];
      }),
    );
    return {
      thuongHieu: distinct(rows.map((p) => p.ThuongHieu)),
      chatLieuDay: distinct(rows.map((p) => p.ChatLieuDay)),
      kieuMay: distinct(rows.map((p) => p.KieuMay)),
      gioiTinh: distinct(rows.map((p) => spec(p.ThongSoChiTiet, "gioiTinh"))),
      duongKinhMat: distinct(
        rows.map((p) => spec(p.ThongSoChiTiet, "duongKinhMat")),
      ),
      chatLieuVo: distinct(
        rows.map((p) => spec(p.ThongSoChiTiet, "chatLieuVo")),
      ),
      matKinh: distinct(rows.map((p) => spec(p.ThongSoChiTiet, "matKinh"))),
      xuatXu: distinct(Object.values(brandCountries)),
      brandCountries,
      brandCounts,
      brandsByCategory,
    };
  }
  async danhSach(q: z.output<typeof catalogFilters>) {
    const ids = q.maDM
      ? [...descendantIds(q.maDM, await DanhMuc.layDanhSach())]
      : [];
    const specFilters: Prisma.sanphamWhereInput[] = [];
    for (const key of [
      "gioiTinh",
      "duongKinhMat",
      "chatLieuVo",
      "matKinh",
    ] as const) {
      if (q[key])
        specFilters.push({
          ThongSoChiTiet: { path: `$.${key}`, equals: q[key] },
        });
    }
    if (q.xuatXu) {
      const names = q.xuatXu === "Thụy Sĩ" ? [q.xuatXu, "Thụy Sỹ"] : [q.xuatXu];
      specFilters.push({
        OR: ["xuatXuThuongHieu", "xuatXu"].flatMap((key) =>
          names.map((name) => ({
            ThongSoChiTiet: { path: `$.${key}`, equals: name },
          })),
        ),
      });
    }
    const where: Prisma.sanphamWhereInput = {
      TrangThai: PRODUCT.active,
      ...(ids.length ? { MaDM: { in: ids } } : {}),
      ...(q.thuongHieu ? { ThuongHieu: q.thuongHieu } : {}),
      ...(q.kieuMay ? { KieuMay: q.kieuMay } : {}),
      ...(q.chatLieuDay ? { ChatLieuDay: q.chatLieuDay } : {}),
      ...(q.uuDai ? { GiaGoc: { gt: db.sanpham.fields.GiaBan } } : {}),
      ...(q.conHang ? { SoLuongTon: { gt: 0 } } : {}),
      // Tệp ảnh đã nhập từ Duy Anh giữ tiền tố này khi quản trị sửa thông số.
      ...(q.anhThat ? { HinhAnh: { contains: "/duy-anh-" } } : {}),
      AND: specFilters,
      ...(q.min !== undefined || q.max !== undefined
        ? { GiaBan: { gte: q.min, lte: q.max } }
        : {}),
      ...(q.q
        ? {
            OR: [
              { TenSP: { contains: literalLike(q.q) } },
              { MaSP: { contains: literalLike(q.q) } },
              { ThuongHieu: { contains: literalLike(q.q) } },
            ],
          }
        : {}),
    };
    const order: Prisma.sanphamOrderByWithRelationInput =
      q.sapXep === "ban-chay"
        ? { chitietdonhang: { _count: "desc" } }
        : q.sapXep === "gia-tang"
          ? { GiaBan: "asc" }
          : q.sapXep === "gia-giam"
            ? { GiaBan: "desc" }
            : { MaSP: "desc" };
    const [data, total] = await db.$transaction([
      db.sanpham.findMany({
        where,
        orderBy: [order, { MaSP: "asc" }],
        skip: (q.trang - 1) * q.limit,
        take: q.limit,
      }),
      db.sanpham.count({ where }),
    ]);
    return {
      data,
      total,
      trang: q.trang,
      soTrang: Math.ceil(total / q.limit),
      message: total
        ? undefined
        : q.q
          ? M.TIM_KIEM_KHONG_THAY
          : M.LOC_KHONG_CO_KET_QUA,
    };
  }
}

function descendantIds(
  root: number,
  categories: { MaDM: number; MaDMCha: number | null }[],
) {
  const ids = new Set([root]);
  for (const parent of ids) {
    for (const category of categories) {
      if (category.MaDMCha === parent) ids.add(category.MaDM);
    }
  }
  return ids;
}
