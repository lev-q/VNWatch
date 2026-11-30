import { createHmac, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { M } from "@vnwatch/shared";
import { env } from "../config";
import { fail } from "../services/errors";

export function hmac(
  payload: string,
  key: string,
  algorithm: "sha256" | "sha512" = "sha256",
) {
  return createHmac(algorithm, key).update(payload).digest("hex");
}
export function equalSignature(a: string, b: string) {
  return (
    /^[a-f0-9]+$/i.test(a) &&
    a.length === b.length &&
    timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"))
  );
}
function tlv(id: string, value: string) {
  return id + Buffer.byteLength(value).toString().padStart(2, "0") + value;
}
export function crc16(str: string) {
  let crc = 0xffff;
  for (const byte of Buffer.from(str)) {
    crc ^= byte << 8;
    for (let j = 0; j < 8; j++)
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
export function vietQr(maDH: string, soTien: number) {
  const merchant =
    tlv("00", "A000000727") +
    tlv("01", tlv("00", env.BANK_BIN) + tlv("01", env.BANK_ACCOUNT)) +
    tlv("02", "QRIBFTTA");
  const body =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", merchant) +
    tlv("53", "704") +
    tlv("54", String(soTien)) +
    tlv("58", "VN") +
    tlv("62", tlv("08", maDH)) +
    "6304";
  return body + crc16(body);
}
export function laVietQrThuCong(pay: {
  PhuongThuc: string;
  KetQuaGiaoDich?: string | null;
}) {
  return (
    pay.PhuongThuc === "VIETQR" &&
    (env.VIETQR_MODE === "manual" ||
      pay.KetQuaGiaoDich === M.VIETQR_CHO_DOI_SOAT ||
      pay.KetQuaGiaoDich === M.VIETQR_DA_NHAN_TIEN)
  );
}
export function kiemTraCauHinhVietQr() {
  if (
    !env.BANK_NAME ||
    !env.BANK_ACCOUNT_NAME.trim() ||
    env.BANK_ACCOUNT_NAME === "VNWATCH DEMO" ||
    /^0+$/.test(env.BANK_ACCOUNT)
  )
    return fail(503, "VIETQR_CHUA_CAU_HINH", M.VIETQR_CHUA_CAU_HINH);
}
const vnpEncode = (s: string) =>
  encodeURIComponent(s)
    .replace(
      /[!'()*~]/g,
      (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
    )
    .replace(/%20/g, "+");
export function vnpCanonical(params: Record<string, string>) {
  return Object.keys(params)
    .filter(
      (k) =>
        k !== "vnp_SecureHash" &&
        k !== "vnp_SecureHashType" &&
        params[k] !== "",
    )
    .sort()
    .map((k) => `${vnpEncode(k)}=${vnpEncode(params[k])}`)
    .join("&");
}
const vnpSecret = () => env.VNPAY_HASH_SECRET || env.PAYMENT_WEBHOOK_SECRET;
const dateTime = (d: Date) => {
  const values = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  return ["year", "month", "day", "hour", "minute", "second"]
    .map((key) => values.find((v) => v.type === key)?.value)
    .join("");
};
export type NoticePayment = {
  maDH?: string;
  ref: string;
  soTien: number;
  success: boolean;
  ketQua: string;
  method: "VIETQR" | "VNPAY";
  expires?: number;
};
export class CongThanhToanGateway {
  async guiYeuCauThanhToan(
    maDH: string,
    soTien: number,
    method: string,
    ref: string,
    ip: string,
    thuCong = false,
  ) {
    return this.goiAPI(maDH, soTien, method, ref, ip, thuCong);
  }
  async goiAPI(
    maDH: string,
    soTien: number,
    method: string,
    ref: string,
    ip: string,
    thuCong = false,
  ) {
    if (env.PAYMENT_FORCE_ERROR === "true")
      return fail(
        503,
        "CONG_THANH_TOAN_LOI",
        "Cổng thanh toán chưa phản hồi. Bạn có thể thanh toán lại ngay.",
      );
    const manual =
      method === "VIETQR" && (thuCong || env.VIETQR_MODE === "manual");
    if (manual) kiemTraCauHinhVietQr();
    const issued = Number(ref.split("-").at(-1));
    const expires = issued + 900_000;
    if (!manual && (!Number.isSafeInteger(issued) || expires <= Date.now()))
      return fail(
        409,
        "GIAO_DICH_HET_HAN",
        "Liên kết đã hết hạn. Hãy chọn Thanh toán lại ngay.",
      );
    if (method === "VIETQR") {
      const payload = vietQr(maDH, soTien);
      return {
        method,
        maDH,
        soTien,
        ref,
        expires: manual ? null : expires,
        payload,
        qr: await QRCode.toDataURL(payload, { width: 280, margin: 2 }),
        bank: env.BANK_ACCOUNT_NAME,
        bankName: env.BANK_NAME,
        accountNumber: env.BANK_ACCOUNT,
        accountName: env.BANK_ACCOUNT_NAME,
        manual,
        mock: !manual,
      };
    }
    const real = env.VNPAY_MODE === "real";
    if (
      real &&
      (!env.VNPAY_TMN_CODE || !env.VNPAY_HASH_SECRET || !env.VNPAY_RETURN_URL)
    )
      return fail(
        503,
        "VNPAY_CHUA_CAU_HINH",
        "VNPAY Sandbox chưa được cấu hình.",
      );
    const params = {
      vnp_Amount: String(soTien * 100),
      vnp_Command: "pay",
      vnp_CreateDate: dateTime(new Date(issued)),
      vnp_CurrCode: "VND",
      vnp_IpAddr: ip.replace(/^::ffff:/, "") || "127.0.0.1",
      vnp_Locale: "vn",
      vnp_OrderInfo: `Thanh toan ${maDH}`,
      vnp_OrderType: "other",
      vnp_ReturnUrl:
        env.VNPAY_RETURN_URL ||
        new URL(`/dat-hang/thanh-toan/${maDH}`, env.WEB_ORIGIN).href,
      vnp_TmnCode: env.VNPAY_TMN_CODE || "VNWDEMO",
      vnp_TxnRef: ref,
      vnp_ExpireDate: dateTime(new Date(expires)),
      vnp_Version: "2.1.0",
    };
    const canonical = vnpCanonical(params);
    const url =
      (real
        ? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"
        : "/mock-vnpay") +
      `?${canonical}&vnp_SecureHash=${hmac(canonical, vnpSecret(), "sha512")}`;
    return { method, maDH, soTien, ref, expires, url, mock: !real };
  }
  xacThucVnpay(raw: unknown, kind: "request" | "callback") {
    if (!raw || typeof raw !== "object")
      return fail(422, "VNPAY_SAI", "Dữ liệu xác nhận VNPAY không hợp lệ.");
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (
        !/^vnp_[A-Za-z0-9]+$/.test(key) ||
        typeof value !== "string" ||
        value.length > 500
      )
        return fail(422, "VNPAY_SAI", "Dữ liệu xác nhận VNPAY không hợp lệ.");
      params[key] = value;
    }
    if (
      !equalSignature(
        params.vnp_SecureHash ?? "",
        hmac(vnpCanonical(params), vnpSecret(), "sha512"),
      ) ||
      params.vnp_TmnCode !== (env.VNPAY_TMN_CODE || "VNWDEMO")
    )
      return fail(401, "CHU_KY_SAI", "Chữ ký thanh toán không hợp lệ.");
    const ref = params.vnp_TxnRef || "";
    const soTien = Number(params.vnp_Amount) / 100;
    if (
      !ref ||
      !Number.isSafeInteger(soTien) ||
      soTien <= 0 ||
      (kind === "request" && params.vnp_Command !== "pay")
    )
      return fail(
        422,
        "VNPAY_SAI",
        "Mã giao dịch hoặc số tiền VNPAY không hợp lệ.",
      );
    return {
      params,
      ref,
      soTien,
      success:
        params.vnp_ResponseCode === "00" &&
        params.vnp_TransactionStatus === "00",
    };
  }
  nhanKetQuaGiaoDich(
    maDH: string,
    soTien: number,
    ref: string,
    success: boolean,
  ): NoticePayment {
    return {
      maDH,
      soTien,
      ref,
      success,
      method: "VIETQR",
      ketQua: success ? "VietQR sandbox thành công" : "VietQR sandbox thất bại",
    };
  }
}
