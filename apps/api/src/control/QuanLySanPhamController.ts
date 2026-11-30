import { z } from "zod";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { M, MOVEMENTS, PRODUCT, productPattern } from "@vnwatch/shared";
import { Prisma } from "@prisma/client";
import { storage } from "../config";
import { db, transaction } from "../db";
import { ChiTietDonHang, SanPham } from "../entity";
import { fail, input } from "../services/errors";
import { AuditLogger, recordFailure } from "../services/records";
import { featureExtractor, optimizeImage } from "../services/visual";

export const productStatuses = [
  PRODUCT.active,
  PRODUCT.hidden,
  PRODUCT.discontinued,
] as const;
const spec = (label: string) =>
  z.string().trim().min(1, `Vui lòng nhập ${label.toLowerCase()}.`).max(150);
const assetPath =
  /^\/uploads\/products\/[A-Za-z0-9-]{3,20}\/[A-Za-z0-9-]{1,60}\.webp$/;
function technicalSpecs(required: boolean) {
  const field = (label: string) =>
    required ? spec(label) : z.string().trim().max(150);
  return z.object({
    boMay: field("Bộ máy"),
    xuatXu: field("Xuất xứ"),
    duongKinhMat: field("Đường kính mặt"),
    chatLieuVo: field("Chất liệu vỏ"),
    matKinh: field("Mặt kính"),
    mucChongNuoc: field("Mức chống nước"),
    thoiHanBaoHanh: field("Thời hạn bảo hành"),
    gioiTinh: field("Giới tính"),
  });
}
const productInput = z.object({
  MaSP: z
    .string()
    .trim()
    .regex(productPattern, "Mã gồm 3–20 ký tự chữ, số hoặc dấu gạch nối."),
  TenSP: spec("Tên sản phẩm").max(200),
  ThuongHieu: spec("Thương hiệu").max(100),
  MaDM: z.number().int().positive("Vui lòng chọn danh mục."),
  KieuMay: z.enum(MOVEMENTS),
  ChatLieuDay: spec("Chất liệu dây").max(50),
  GiaGoc: z
    .number()
    .int()
    .positive("Giá gốc phải lớn hơn 0.")
    .max(1_000_000_000_000),
  GiaBan: z
    .number()
    .int()
    .positive("Giá bán phải lớn hơn 0.")
    .max(1_000_000_000_000),
  SoLuongTon: z.number().int().min(0, "Tồn kho không thể âm.").max(1_000_000),
  TrangThai: z.enum(productStatuses),
  images: z
    .array(z.string().regex(assetPath, "Đường dẫn ảnh không hợp lệ."))
    .min(1, "Cần ít nhất một ảnh.")
    .max(15),
  etag: z.string().optional(),
  ThongSoChiTiet: technicalSpecs(true),
});
function validateProduct(
  p: Pick<
    z.output<typeof productInput>,
    "MaSP" | "GiaBan" | "GiaGoc" | "TrangThai" | "images"
  >,
  c: z.RefinementCtx,
) {
  if (p.GiaBan > p.GiaGoc)
    c.addIssue({
      code: "custom",
      path: ["GiaBan"],
      message: "Giá bán không được cao hơn giá gốc.",
    });
  if (p.TrangThai === PRODUCT.active && new Set(p.images).size < 5)
    c.addIssue({
      code: "custom",
      path: ["images"],
      message: "Sản phẩm đang kinh doanh cần ít nhất 5 ảnh khác nhau.",
    });
  if (
    p.images.some((image) => !image.startsWith(`/uploads/products/${p.MaSP}/`))
  )
    c.addIssue({
      code: "custom",
      path: ["images"],
      message: "Ảnh phải thuộc mã sản phẩm này.",
    });
}
export const productFields = productInput.superRefine(validateProduct);
export const productUpdateFields = productInput
  .extend({
    KieuMay: z
      .union([z.enum(MOVEMENTS), z.literal(""), z.null()])
      .transform((value) => value || null),
    ChatLieuDay: z
      .string()
      .trim()
      .max(50)
      .nullable()
      .transform((value) => value || null),
    ThongSoChiTiet: technicalSpecs(false).partial(),
  })
  .superRefine(validateProduct);
type Fields = z.output<typeof productUpdateFields>;
type ProductRow = NonNullable<Awaited<ReturnType<typeof SanPham.timTheoMa>>>;
function referenceSpecs(product: ProductRow | null) {
  const fields = product?.ThongSoChiTiet;
  if (
    !fields ||
    typeof fields !== "object" ||
    Array.isArray(fields) ||
    typeof fields.anhMinhHoa !== "string"
  )
    return {};
  return Object.fromEntries(
    Object.entries(fields).filter(
      ([key, value]) =>
        ["maSanPham", "xuatXuThuongHieu", "anhMinhHoa"].includes(key) &&
        typeof value === "string",
    ),
  ) as Record<string, string>;
}
const etag = (p: ProductRow) =>
  createHash("sha256").update(JSON.stringify(p)).digest("hex");
function adminView(p: ProductRow) {
  const { hinhanhsanpham, ...row } = p;
  return {
    ...row,
    images: hinhanhsanpham.map((i) => i.DuongDan),
    etag: etag(p),
  };
}
export class QuanLySanPhamController {
  async layDanhSachSanPham(q: {
    tuKhoa?: string;
    trangThai?: string;
    maDM?: number;
    trang: number;
  }) {
    const where: Prisma.sanphamWhereInput = {
      ...(q.tuKhoa
        ? {
            OR: [
              { MaSP: { contains: q.tuKhoa } },
              { TenSP: { contains: q.tuKhoa } },
              { ThuongHieu: { contains: q.tuKhoa } },
            ],
          }
        : {}),
      ...(q.trangThai ? { TrangThai: q.trangThai } : {}),
      ...(q.maDM ? { MaDM: q.maDM } : {}),
    };
    const [data, total] = await Promise.all([
      db.sanpham.findMany({
        where,
        orderBy: { MaSP: "asc" },
        include: { danhmuc: true },
        skip: (q.trang - 1) * 15,
        take: 15,
      }),
      db.sanpham.count({ where }),
    ]);
    return { data, total, trang: q.trang, soTrang: Math.ceil(total / 15) };
  }
  async layThongTinSanPham(maSP: string) {
    const row = await SanPham.timTheoMa(maSP);
    if (!row) return fail(404, "SP_KHONG_TIM_THAY", "Không tìm thấy sản phẩm.");
    return adminView(row);
  }
  async taiAnh(maSP: string, files: Express.Multer.File[]) {
    if (!files.length)
      return fail(422, "ANH_LOI", M.ANH_LOI, {
        images: "Hãy chọn ít nhất một ảnh.",
      });
    let optimized: Buffer[];
    try {
      optimized = await Promise.all(
        files.map((file) => optimizeImage(file.buffer)),
      );
    } catch {
      return fail(422, "ANH_LOI", M.ANH_LOI, {
        images: "Chỉ dùng ảnh JPG, PNG hoặc WebP hợp lệ.",
      });
    }
    const dir = join(storage, "uploads/products", maSP);
    await mkdir(dir, { recursive: true });
    return Promise.all(
      optimized.map(async (data) => {
        const file = `${randomUUID()}.webp`;
        await writeFile(join(dir, file), data, { flag: "wx" });
        return `/uploads/products/${maSP}/${file}`;
      }),
    );
  }
  async kiemTraHopLe(p: Fields, existing?: ProductRow | null) {
    const previous = new Map(
      existing?.hinhanhsanpham.map((a) => [a.DuongDan, a.DacTrungAnh]),
    );
    return Promise.all(
      Array.from(new Set(p.images)).map(async (DuongDan, i) => {
        const known = previous.get(DuongDan);
        let feature = known as Prisma.InputJsonValue | null;
        if (!feature) {
          try {
            feature = await featureExtractor.tinhDacTrungAnh(
              await readFile(join(storage, DuongDan)),
            );
          } catch {
            return fail(422, "ANH_LOI", M.ANH_LOI, {
              images: "Không tìm thấy ảnh hoặc ảnh không hợp lệ. Hãy tải lại.",
            });
          }
        }
        return { DuongDan, ThuTu: i + 1, DacTrungAnh: feature };
      }),
    );
  }
  async themSanPham(p: Fields, maTK: number) {
    return this.save(p, maTK, false);
  }
  async capNhatSanPham(maSP: string, p: Fields, maTK: number) {
    if (maSP !== p.MaSP)
      return fail(422, "MA_KHONG_KHOP", "Không thể sửa mã sản phẩm.", {
        MaSP: "Không thể sửa mã sản phẩm.",
      });
    return this.save(p, maTK, true);
  }
  private async save(p: Fields, maTK: number, update: boolean) {
    const before = await SanPham.timTheoMa(p.MaSP);
    if (update && !before)
      return fail(404, "SP_KHONG_TIM_THAY", "Không tìm thấy sản phẩm.");
    if (!update && before)
      return fail(422, "MA_SP_TRUNG", "Mã sản phẩm đã tồn tại.", {
        MaSP: "Mã sản phẩm đã tồn tại.",
      });
    if (update && !referenceSpecs(before).anhMinhHoa) input(productFields, p);
    const images = await this.kiemTraHopLe(p, before);
    const row = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaSP FROM sanpham WHERE MaSP=${p.MaSP} FOR UPDATE`;
      const current = await SanPham.timTheoMa(p.MaSP, tx);
      if (update && (!current || !p.etag || etag(current) !== p.etag))
        return fail(
          409,
          "SP_DA_THAY_DOI",
          "Sản phẩm đã thay đổi. Đóng form và mở lại trước khi lưu.",
        );
      if (!update && current)
        return fail(422, "MA_SP_TRUNG", "Mã sản phẩm đã tồn tại.", {
          MaSP: "Mã sản phẩm đã tồn tại.",
        });
      if (!(await tx.danhmuc.findUnique({ where: { MaDM: p.MaDM } })))
        return fail(422, "DANH_MUC_SAI", "Danh mục không tồn tại.", {
          MaDM: "Danh mục không tồn tại.",
        });
      const { MaSP, images: paths, etag: version, ...fields } = p;
      void paths;
      void version;
      const data = {
        ...fields,
        HinhAnh: images[0].DuongDan,
        ThongSoChiTiet: {
          maSanPham: MaSP,
          ...referenceSpecs(current),
          ...Object.fromEntries(
            Object.entries(p.ThongSoChiTiet).filter(([, value]) => value),
          ),
          ...(p.ChatLieuDay ? { chatLieuDay: p.ChatLieuDay } : {}),
        },
      };
      if (update) await SanPham.capNhat(tx, MaSP, data);
      else await SanPham.taoMoi(tx, { MaSP, ...data });
      await tx.hinhanhsanpham.deleteMany({ where: { MaSP } });
      await tx.hinhanhsanpham.createMany({
        data: images.map((i) => ({ ...i, MaSP })),
      });
      return (await SanPham.timTheoMa(MaSP, tx))!;
    });
    const changes = Object.fromEntries(
      (["GiaGoc", "GiaBan", "SoLuongTon"] as const)
        .filter((key) => String(before?.[key]) !== String(row[key]))
        .map((key) => [key, { before: before?.[key], after: row[key] }]),
    );
    if (Object.keys(changes).length)
      await AuditLogger.ghi(update ? "cap_nhat_san_pham" : "them_san_pham", {
        maTK,
        MaSP: row.MaSP,
        changes,
      }).catch(recordFailure);
    if (before) {
      const kept = new Set(images.map((image) => image.DuongDan));
      await Promise.all(
        before.hinhanhsanpham
          .filter((i) => !kept.has(i.DuongDan) && assetPath.test(i.DuongDan))
          .map((i) => unlink(join(storage, i.DuongDan)).catch(() => undefined)),
      );
    }
    return adminView(row);
  }
  async trangThai(maSP: string, status: string, maTK: number) {
    const row = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaSP FROM sanpham WHERE MaSP=${maSP} FOR UPDATE`;
      const before = await SanPham.timTheoMa(maSP, tx);
      if (!before)
        return fail(404, "SP_KHONG_TIM_THAY", "Không tìm thấy sản phẩm.");
      if (status === PRODUCT.active && before.hinhanhsanpham.length < 5)
        return fail(422, "THIEU_ANH", "Sản phẩm cần ít nhất 5 ảnh để mở bán.");
      return SanPham.capNhat(tx, maSP, { TrangThai: status });
    });
    await AuditLogger.ghi("trang_thai_san_pham", { maTK, maSP, status }).catch(
      recordFailure,
    );
    return row;
  }
  async xoaSanPham(maSP: string, maTK: number) {
    const paths = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaSP FROM sanpham WHERE MaSP=${maSP} FOR UPDATE`;
      const row = await SanPham.timTheoMa(maSP, tx);
      if (!row)
        return fail(404, "SP_KHONG_TIM_THAY", "Không tìm thấy sản phẩm.");
      if (await ChiTietDonHang.coPhatSinhGiaoDich(tx, maSP))
        return fail(409, "SP_CO_GIAO_DICH", M.SP_CO_GIAO_DICH);
      await tx.hinhanhsanpham.deleteMany({ where: { MaSP: maSP } });
      await tx.giohang.deleteMany({ where: { MaSP: maSP } });
      await tx.danhgiasanpham.deleteMany({ where: { MaSP: maSP } });
      await SanPham.xoa(tx, maSP);
      return row.hinhanhsanpham.map((i) => i.DuongDan);
    });
    await Promise.all(
      paths
        .filter((p) => assetPath.test(p))
        .map((p) => unlink(join(storage, p)).catch(() => undefined)),
    );
    await AuditLogger.ghi("xoa_san_pham", { maTK, maSP }).catch(recordFailure);
    return { ok: true };
  }
}
