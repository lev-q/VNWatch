import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { M } from "@vnwatch/shared";
import { env } from "../src/config";
import {
  CongThanhToanGateway,
  crc16,
  laVietQrThuCong,
  vietQr,
} from "../src/boundary/CongThanhToanGateway";

const saved = { ...env };
beforeEach(() =>
  Object.assign(env, {
    VIETQR_MODE: "manual",
    BANK_BIN: "970422",
    BANK_NAME: "MB Bank",
    BANK_ACCOUNT: "123456789012",
    BANK_ACCOUNT_NAME: "TAI KHOAN KIEM THU",
    PAYMENT_FORCE_ERROR: "false",
  }),
);
afterEach(() => Object.assign(env, saved));
function fields(payload: string) {
  const result: Record<string, string> = {};
  for (let i = 0; i < payload.length;) {
    const length = Number(payload.slice(i + 2, i + 4));
    result[payload.slice(i, i + 2)] = payload.slice(i + 4, i + 4 + length);
    i += 4 + length;
  }
  return result;
}
describe("VietQR chuyển khoản thủ công", () => {
  it("mã QR chứa đúng BIN, tài khoản, số tiền, mã đơn và CRC16", () => {
    expect(crc16("123456789")).toBe("29B1");
    const payload = vietQr("DH261123TEST", 1950000);
    const data = fields(payload);
    const merchant = fields(data["38"]);
    expect(merchant["00"]).toBe("A000000727");
    expect(fields(merchant["01"])).toEqual({
      "00": "970422",
      "01": "123456789012",
    });
    expect(merchant["02"]).toBe("QRIBFTTA");
    expect(data["54"]).toBe("1950000");
    expect(fields(data["62"])["08"]).toBe("DH261123TEST");
    expect(data["63"]).toBe(crc16(payload.slice(0, -4)));
  });
  it("tạo QR thủ công cả khi mã tham chiếu cũ, không trả nút mô phỏng hoặc hạn giả", async () => {
    const payment = await new CongThanhToanGateway().goiAPI(
      "DH261123TEST",
      1950000,
      "VIETQR",
      "VNtest-1",
      "127.0.0.1",
    );
    expect(payment).toMatchObject({
      manual: true,
      mock: false,
      expires: null,
      accountNumber: "123456789012",
      accountName: "TAI KHOAN KIEM THU",
      bankName: "MB Bank",
    });
    expect(payment).toHaveProperty(
      "qr",
      expect.stringContaining("data:image/png;base64,"),
    );
  });
  it("không tạo QR thật khi còn tài khoản mẫu", async () => {
    env.BANK_ACCOUNT = "0000000000";
    await expect(
      new CongThanhToanGateway().goiAPI(
        "DH261123TEST",
        1950000,
        "VIETQR",
        "VNtest-1",
        "127.0.0.1",
      ),
    ).rejects.toThrow(M.VIETQR_CHUA_CAU_HINH);
  });
  it("giao dịch thủ công đã lưu vẫn được bảo vệ sau khi đổi cấu hình về mock", () => {
    env.VIETQR_MODE = "mock";
    expect(
      laVietQrThuCong({
        PhuongThuc: "VIETQR",
        KetQuaGiaoDich: M.VIETQR_CHO_DOI_SOAT,
      }),
    ).toBe(true);
    expect(
      laVietQrThuCong({
        PhuongThuc: "VIETQR",
        KetQuaGiaoDich: M.VIETQR_DA_NHAN_TIEN,
      }),
    ).toBe(true);
    expect(laVietQrThuCong({ PhuongThuc: "COD" })).toBe(false);
  });
});
