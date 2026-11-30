import { describe, expect, it } from "vitest";
import {
  customerTier,
  formatVND,
  formatDate,
  normalizePhone,
  phonePattern,
  productPattern,
} from "@vnwatch/shared";
describe("Định dạng và hợp đồng dữ liệu", () => {
  it("hiển thị đúng tiền, ngày Việt Nam và chuẩn hóa SĐT", () => {
    expect(formatVND("2919000")).toBe("2.919.000 đ");
    expect(formatDate("2026-11-22T20:37:00Z")).toBe("23/11/2026");
    expect(formatDate("2026-11-22T20:37:00Z", true)).toContain("03:37");
    expect(normalizePhone("+84912345678")).toBe("0912345678");
    expect(phonePattern.test("123")).toBe(false);
    expect(productPattern.test("SK-001")).toBe(true);
    expect(customerTier(30_000_000)).toBe("Vàng");
  });
});
