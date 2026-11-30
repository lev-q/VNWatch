import { COUPON } from "@vnwatch/shared";
import { db, type Tx } from "../src/db";

export async function themMaGiamGiaMau(tx: Tx = db) {
  const now = new Date();
  const expires = new Date(+now + 180 * 24 * 60 * 60 * 1000);
  return tx.magiamgia.createMany({
    skipDuplicates: true,
    data: [
      {
        MaCode: "CHAO5",
        LoaiGiam: COUPON.percent,
        GiaTriGiam: 5,
        GiaTriToiThieu: 1_500_000,
      },
      {
        MaCode: "DONGHO200",
        LoaiGiam: COUPON.amount,
        GiaTriGiam: 200_000,
        GiaTriToiThieu: 3_000_000,
      },
      {
        MaCode: "VNWATCH15",
        LoaiGiam: COUPON.percent,
        GiaTriGiam: 15,
        GiaTriToiThieu: 6_000_000,
      },
    ].map((coupon) => ({
      ...coupon,
      NgayBatDau: now,
      NgayHetHan: expires,
      SoLuotToiDa: 40,
      TrangThai: COUPON.active,
    })),
  });
}
