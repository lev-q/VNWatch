import { COUPON, M } from "@vnwatch/shared";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "../db";
import { fail } from "../services/errors";

export const maGiamGia = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,30}$/);
export const couponFields = z
  .object({
    LoaiGiam: z.enum([COUPON.percent, COUPON.amount]),
    GiaTriGiam: z.coerce.number().int().positive().max(9_999_999_999_999),
    GiaTriToiThieu: z.coerce
      .number()
      .int()
      .nonnegative()
      .max(999_999_999_999_999),
    NgayBatDau: z.string().datetime(),
    NgayHetHan: z.string().datetime(),
    SoLuotToiDa: z.coerce.number().int().positive().max(2_147_483_647),
    TrangThai: z.enum([COUPON.active, COUPON.inactive]),
  })
  .superRefine((data, ctx) => {
    if (data.LoaiGiam === COUPON.percent && data.GiaTriGiam > 100)
      ctx.addIssue({
        code: "custom",
        path: ["GiaTriGiam"],
        message: M.MA_GIAM_PHAN_TRAM,
      });
    if (new Date(data.NgayBatDau) >= new Date(data.NgayHetHan))
      ctx.addIssue({
        code: "custom",
        path: ["NgayHetHan"],
        message: M.MA_GIAM_KHOANG_NGAY,
      });
  });
type CouponFields = z.output<typeof couponFields>;

export class QuanLyMaGiamGiaController {
  danhSach() {
    return db.magiamgia.findMany({
      orderBy: [{ NgayBatDau: "desc" }, { MaCode: "asc" }],
    });
  }
  async tao(MaCode: string, data: CouponFields) {
    try {
      return await db.magiamgia.create({ data: { ...data, MaCode } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      )
        return fail(409, "MA_GIAM_TRUNG", M.MA_GIAM_TRUNG);
      throw error;
    }
  }
  async capNhat(MaCode: string, data: CouponFields) {
    const updated = await db.magiamgia.updateMany({
      where: { MaCode, SoLuotDaDung: { lte: data.SoLuotToiDa } },
      data,
    });
    if (!updated.count) {
      if (
        !(await db.magiamgia.findUnique({
          where: { MaCode },
          select: { MaCode: true },
        }))
      )
        return fail(404, "MA_GIAM_KHONG_CO", M.MA_GIAM_KHONG_CO);
      return fail(409, "MA_GIAM_VUOT_LUOT", M.MA_GIAM_VUOT_LUOT);
    }
    return db.magiamgia.findUniqueOrThrow({ where: { MaCode } });
  }
}
