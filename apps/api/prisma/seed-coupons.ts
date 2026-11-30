import { db } from "../src/db";
import { themMaGiamGiaMau } from "./sample-coupons";

try {
  const result = await themMaGiamGiaMau();
  console.log(`Đã thêm ${result.count} mã giảm giá mẫu.`);
} finally {
  await db.$disconnect();
}
