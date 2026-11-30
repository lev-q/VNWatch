import { Router, type RequestHandler } from "express";
import multer from "multer";
import { z } from "zod";
import {
  ACCOUNT,
  M,
  METHODS,
  normalizePhone,
  ORDER,
  ORDER_WAITING_PAYMENT,
  PAYMENT,
  phonePattern,
  productPattern,
  REVIEW,
  ROLE,
  WARRANTY,
} from "@vnwatch/shared";
import { db, transaction } from "../db";
import { env } from "../config";
import { ApiFault, fail, input } from "../services/errors";
import {
  auth,
  getNguoiDungHienTai,
  limit,
  wrap,
  yeuCauDangNhap,
  yeuCauVaiTro,
} from "./auth";
import {
  catalogFilters,
  TimKiemSanPhamController,
} from "../control/TimKiemSanPhamController";
import { GioHangController } from "../control/GioHangController";
import {
  DatHangController,
  gateway,
  muaNgayInput,
  orderInput,
  viewOrder,
} from "../control/DatHangController";
import {
  ChatbotController,
  contactInfo,
  guestToken,
} from "../control/ChatbotController";
import {
  productFields,
  productUpdateFields,
  productStatuses,
  QuanLySanPhamController,
} from "../control/QuanLySanPhamController";
import { QuanTriController } from "../control/QuanTriController";
import {
  couponFields,
  maGiamGia,
  QuanLyMaGiamGiaController,
} from "../control/QuanLyMaGiamGiaController";
import { DanhGiaSanPham, DonHang } from "../entity";
import { equalSignature, hmac, laVietQrThuCong } from "./CongThanhToanGateway";
import {
  invoice,
  reportPdf,
  reportXlsx,
  saveInvoice,
} from "../services/reports";
import faq from "../knowledge/faq.vi.json";

export const router = Router();
const catalog = new TimKiemSanPhamController();
const cart = new GioHangController();
const checkout = new DatHangController();
const admin = new QuanTriController();
const coupons = new QuanLyMaGiamGiaController();
const inventory = new QuanLySanPhamController();
const chat = new ChatbotController();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 2 },
});
const product = z
  .string()
  .trim()
  .regex(productPattern, "Mã sản phẩm không hợp lệ.");
const idOrder = z
  .string()
  .trim()
  .regex(/^DH[A-Z0-9]{6,18}$/i, "Mã đơn không hợp lệ.")
  .transform((s) => s.toUpperCase());
const phone = z
  .string()
  .trim()
  .regex(phonePattern, "Số điện thoại không hợp lệ.")
  .transform(normalizePhone);
const uuid = z.string().uuid();
const page = z.coerce.number().int().min(1).max(1000).default(1);
const idNumber = z.coerce.number().int().positive();
const text = z.string().trim().max(100);
const quantity = z
  .number()
  .int()
  .min(1, "Số lượng phải là số nguyên từ 1 trở lên.")
  .max(999);
const line = z.object({ maSP: product, soLuong: quantity });
const lines = z.object({ items: z.array(line).max(50) });
const method = z.enum([METHODS[1], METHODS[2]]);
const orderLookup = z.object({ maDH: idOrder, soDienThoai: phone });
const ownedOrder = async (maTK: number, MaDH: string) => {
  const data = await DonHang.doc({ MaTK: maTK, MaDH });
  return data
    ? viewOrder(data)
    : fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
};
const refText = z.string().min(1).max(100);
const uploadImage = (f: string) => upload.single(f);

router.get(
  "/health",
  wrap(async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ ok: true, db: "connected" });
  }),
);
router.use("/auth", auth);
router.get(
  "/danh-muc",
  wrap(async (_req, res) => res.json(await catalog.danhMuc())),
);
router.get(
  "/san-pham/bo-loc",
  wrap(async (_req, res) => res.json(await catalog.boLoc())),
);
router.get(
  "/san-pham/so-sanh",
  wrap(async (req, res) => {
    const codes = input(
      z
        .string()
        .max(62)
        .transform((value) => value.split(","))
        .pipe(z.array(product).min(1).max(3)),
      req.query.ma,
    );
    res.json(await catalog.soSanh([...new Set(codes)]));
  }),
);
router.get(
  "/san-pham",
  wrap(async (req, res) =>
    res.json(await catalog.danhSach(input(catalogFilters, req.query))),
  ),
);
router.get(
  "/san-pham/:maSP",
  wrap(async (req, res) =>
    res.json(await catalog.xemChiTiet(input(product, req.params.maSP))),
  ),
);
router.get(
  "/tim-kiem/goi-y",
  wrap(async (_req, res) => res.json(await catalog.layGoiY())),
);
router.get(
  "/tim-kiem",
  wrap(async (req, res) =>
    res.json(await catalog.timKiem(input(text.default(""), req.query.q))),
  ),
);
router.post(
  "/tim-kiem/hinh-anh",
  limit(10),
  uploadImage("anh"),
  wrap(async (req, res) => res.json(await catalog.timKiemBangAnh(req.file))),
);
router.get("/chinh-sach", (_req, res) => res.json(faq));

router.post(
  "/tra-cuu/don-hang",
  limit(12),
  wrap(async (req, res) => {
    const b = input(orderLookup, req.body);
    const order = await DonHang.doc({
      MaDH: b.maDH,
      SoDienThoaiNhan: b.soDienThoai,
    });
    if (!order) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
    res.json(viewOrder(order));
  }),
);
router.post(
  "/tra-cuu/bao-hanh",
  limit(12),
  wrap(async (req, res) => {
    const b = input(
      z.object({
        maPhieu: z
          .string()
          .trim()
          .min(6)
          .max(20)
          .transform((s) => s.toUpperCase()),
        soDienThoai: phone,
      }),
      req.body,
    );
    const ma = b.maPhieu.startsWith("DH")
      ? { MaDH: b.maPhieu }
      : { MaPhieu: b.maPhieu };
    const data = await db.baohanh.findMany({
      where: { ...ma, donhang: { SoDienThoaiNhan: b.soDienThoai } },
      include: { sanpham: { select: { TenSP: true } } },
    });
    if (!data.length)
      return fail(404, "BAO_HANH_KHONG_TIM_THAY", M.BAO_HANH_KHONG_TIM_THAY);
    res.json(
      data.map((row) => ({
        ...row,
        TrangThai:
          row.TrangThai === WARRANTY.valid &&
          +row.NgayHetHan < Date.now() - 86400_000
            ? WARRANTY.expired
            : row.TrangThai,
      })),
    );
  }),
);
router.get(
  "/don-hang/cua-toi",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    res.json(
      (
        await db.donhang.findMany({
          where: { MaTK: u.MaTK },
          orderBy: { NgayDat: "desc" },
          take: 100,
          include: { thanhtoan: { orderBy: { MaTT: "desc" }, take: 1 } },
        })
      ).map((row) => ({
        ...row,
        vietQrThuCong: Boolean(
          row.thanhtoan[0] && laVietQrThuCong(row.thanhtoan[0]),
        ),
      })),
    );
  }),
);
router.get(
  "/don-hang/cua-toi/:maDH",
  wrap(async (req, res) =>
    res.json(
      await ownedOrder(
        (await yeuCauDangNhap(req)).MaTK,
        input(idOrder, req.params.maDH),
      ),
    ),
  ),
);
router.post(
  "/don-hang/cua-toi/:maDH/huy",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const { chiKhiChuaThanhToan } = input(
      z.object({ chiKhiChuaThanhToan: z.boolean().default(false) }),
      req.body ?? {},
    );
    const maDH = input(idOrder, req.params.maDH);
    res.json(
      chiKhiChuaThanhToan
        ? await checkout.chonLaiPhuongThuc(u.MaTK, maDH, null)
        : await checkout.huyDonHang(u.MaTK, maDH),
    );
  }),
);
router.post(
  "/danh-gia",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const b = input(
      z.object({
        maSP: product,
        soSao: z.number().int().min(1).max(5),
        noiDung: z.string().trim().max(1500),
      }),
      req.body,
    );
    const result = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaTK FROM taikhoan WHERE MaTK=${u.MaTK} FOR UPDATE`;
      if (
        !(await tx.chitietdonhang.findFirst({
          where: {
            MaSP: b.maSP,
            donhang: { MaTK: u.MaTK, TrangThai: ORDER[4] },
          },
        }))
      )
        return fail(
          403,
          "CHUA_MUA",
          "Bạn có thể đánh giá sau khi đơn chứa sản phẩm đã hoàn thành.",
        );
      if (
        await tx.danhgiasanpham.findFirst({
          where: { MaTK: u.MaTK, MaSP: b.maSP },
        })
      )
        return fail(409, "DA_DANH_GIA", "Bạn đã đánh giá sản phẩm này.");
      return DanhGiaSanPham.danhGia(
        {
          MaTK: u.MaTK,
          MaSP: b.maSP,
          SoSao: b.soSao,
          NoiDung: b.noiDung,
          TrangThai: REVIEW.visible,
        },
        tx,
      );
    });
    res.status(201).json(result);
  }),
);

router.get(
  "/gio-hang",
  wrap(async (req, res) =>
    res.json(await cart.layGioHang((await yeuCauDangNhap(req)).MaTK)),
  ),
);
router.post(
  "/gio-hang/xem-tam",
  wrap(async (req, res) => {
    await yeuCauDangNhap(req);
    res.json(await cart.xemGioTam(input(lines, req.body).items));
  }),
);
router.post(
  "/gio-hang/kiem-tra",
  wrap(async (req, res) => {
    await yeuCauDangNhap(req);
    const b = input(line, req.body);
    const p = await cart.kiemTraSoLuong(b.maSP, b.soLuong);
    res.json({ maSP: p.MaSP, soLuong: b.soLuong, soLuongTon: p.SoLuongTon });
  }),
);
router.post(
  "/gio-hang/dong-bo",
  wrap(async (req, res) =>
    res.json(
      await cart.dongBo(
        (await yeuCauDangNhap(req)).MaTK,
        input(lines, req.body).items,
      ),
    ),
  ),
);
router.post(
  "/gio-hang",
  wrap(async (req, res) =>
    res
      .status(201)
      .json(
        await cart.themVaoGio(
          (await yeuCauDangNhap(req)).MaTK,
          input(line, req.body),
        ),
      ),
  ),
);
router.patch(
  "/gio-hang/:maSP",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const b = input(line, { ...req.body, maSP: req.params.maSP });
    res.json(await cart.themVaoGio(u.MaTK, b, "set"));
  }),
);
router.delete(
  "/gio-hang/:maSP",
  wrap(async (req, res) =>
    res.json(
      await cart.xoaMatHang(
        (await yeuCauDangNhap(req)).MaTK,
        input(product, req.params.maSP),
      ),
    ),
  ),
);

router.get(
  "/dat-hang/thong-tin",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const muaNgay =
      req.query.maSP !== undefined || req.query.soLuong !== undefined
        ? input(muaNgayInput, {
            maSP: req.query.maSP,
            soLuong: Number(req.query.soLuong),
          })
        : undefined;
    res.json(await checkout.layThongTinDatHang(u.MaTK, muaNgay));
  }),
);
router.post(
  "/dat-hang/ma-giam-gia",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const b = input(
      z.object({
        maCode: z.string().trim().min(1, "Vui lòng nhập mã giảm giá.").max(30),
        muaNgay: muaNgayInput.optional(),
      }),
      req.body,
    );
    res.json(await checkout.apDungMaGiamGia(u.MaTK, b.maCode, b.muaNgay));
  }),
);
router.post(
  "/dat-hang",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const b = input(orderInput, req.body);
    const key = input(uuid, req.get("Idempotency-Key"));
    const result = await checkout.xacNhanDatHang(u.MaTK, b, key);
    res.status(result.retry ? 200 : 201).json(result.order);
  }),
);
router.patch(
  "/dat-hang/:maDH/phuong-thuc",
  wrap(async (req, res) => {
    const user = await yeuCauDangNhap(req);
    const { phuongThuc } = input(
      z.object({ phuongThuc: z.enum(METHODS).nullable() }),
      req.body,
    );
    res.json(
      await checkout.chonLaiPhuongThuc(
        user.MaTK,
        input(idOrder, req.params.maDH),
        phuongThuc,
      ),
    );
  }),
);
router.get(
  "/dat-hang/:maDH/thanh-toan",
  wrap(async (req, res) =>
    res.json(
      await checkout.guiYeuCauThanhToan(
        (await yeuCauDangNhap(req)).MaTK,
        input(idOrder, req.params.maDH),
        req.ip ?? "",
      ),
    ),
  ),
);
router.post(
  "/thanh-toan/:maDH/thanh-toan-lai",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const b = input(z.object({ phuongThuc: method }), req.body);
    res.json(
      await checkout.thanhToanLai(
        u.MaTK,
        input(idOrder, req.params.maDH),
        b.phuongThuc,
        req.ip ?? "",
      ),
    );
  }),
);
const qrNotice = z.object({
  maDH: idOrder,
  ref: refText,
  soTien: z.number().int().positive(),
  success: z.boolean(),
});
router.post(
  "/thanh-toan/vietqr/webhook",
  limit(90),
  wrap(async (req, res) => {
    if (env.VIETQR_MODE !== "mock")
      return fail(403, "VIETQR_MOCK_TAT", M.VIETQR_MOCK_TAT);
    const raw = Reflect.get(req, "rawBody");
    if (
      !Buffer.isBuffer(raw) ||
      !equalSignature(
        req.get("X-Signature") ?? "",
        hmac(raw.toString("utf8"), env.PAYMENT_WEBHOOK_SECRET),
      )
    )
      return fail(401, "CHU_KY_SAI", "Chữ ký thanh toán không hợp lệ.");
    const b = input(qrNotice, req.body);
    res.json(
      await checkout.luuKetQuaGiaoDich(
        gateway.nhanKetQuaGiaoDich(b.maDH, b.soTien, b.ref, b.success),
      ),
    );
  }),
);
router.post(
  "/mock-vietqr/:maDH",
  limit(12),
  wrap(async (req, res) => {
    if (env.VIETQR_MODE !== "mock")
      return fail(403, "VIETQR_MOCK_TAT", M.VIETQR_MOCK_TAT);
    const u = await yeuCauDangNhap(req);
    const order = await ownedOrder(u.MaTK, input(idOrder, req.params.maDH));
    const b = input(
      z.object({ ref: refText, success: z.boolean().default(true) }),
      req.body,
    );
    const expiry = Number(b.ref.split("-").at(-1)) + 900_000;
    if (!Number.isSafeInteger(expiry))
      return fail(422, "GIAO_DICH_SAI", "Mã giao dịch không hợp lệ.");
    const data = {
      maDH: order.MaDH,
      soTien: Number(order.TongThanhToan),
      ref: b.ref,
      success: b.success,
    };
    // Mô phỏng thông báo ngân hàng, dùng cùng định dạng xác thực và xử lý như webhook.
    const payload = JSON.stringify(data);
    const sig = hmac(payload, env.PAYMENT_WEBHOOK_SECRET);
    if (!equalSignature(sig, hmac(payload, env.PAYMENT_WEBHOOK_SECRET)))
      return fail(500, "KY_MOCK_LOI", "Không thể ký thông báo thử nghiệm.");
    res.json(
      await checkout.luuKetQuaGiaoDich({
        ...gateway.nhanKetQuaGiaoDich(
          data.maDH,
          data.soTien,
          data.ref,
          data.success,
        ),
        expires: expiry,
      }),
    );
  }),
);
router.post(
  "/mock-vnpay/ket-qua",
  limit(12),
  wrap(async (req, res) => {
    if (env.VNPAY_MODE !== "mock")
      return fail(404, "VNPAY_MOCK_TAT", "VNPAY mô phỏng không được bật.");
    const u = await yeuCauDangNhap(req);
    const b = input(
      z.object({ params: z.record(z.string()), success: z.boolean() }),
      req.body,
    );
    const request = gateway.xacThucVnpay(b.params, "request");
    const pay = await db.thanhtoan.findFirst({
      where: { MaGiaoDich: request.ref, donhang: { MaTK: u.MaTK } },
    });
    if (!pay) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
    const timestamp = Number(request.ref.split("-").at(-1)) + 900_000;
    if (!Number.isSafeInteger(timestamp))
      return fail(422, "GIAO_DICH_SAI", "Mã giao dịch không hợp lệ.");
    const raw = {
      vnp_TmnCode: b.params.vnp_TmnCode,
      vnp_TxnRef: request.ref,
      vnp_Amount: String(request.soTien * 100),
      vnp_ResponseCode: b.success ? "00" : "24",
      vnp_TransactionStatus: b.success ? "00" : "02",
    };
    const { vnpCanonical } = await import("./CongThanhToanGateway");
    const mock = gateway.xacThucVnpay(
      {
        ...raw,
        vnp_SecureHash: hmac(
          vnpCanonical(raw),
          env.VNPAY_HASH_SECRET || env.PAYMENT_WEBHOOK_SECRET,
          "sha512",
        ),
      },
      "callback",
    );
    res.json(
      await checkout.luuKetQuaGiaoDich({
        maDH: pay.MaDH,
        ref: mock.ref,
        soTien: mock.soTien,
        success: mock.success,
        method: "VNPAY",
        ketQua: b.success
          ? "VNPAY mock thành công"
          : "Khách hủy giao dịch VNPAY",
        expires: timestamp,
      }),
    );
  }),
);
router.get(
  "/thanh-toan/vnpay/ipn",
  limit(120),
  wrap(async (req, res) => {
    if (env.VNPAY_MODE !== "real")
      return res.json({ RspCode: "99", Message: "VNPAY Sandbox đang tắt" });
    try {
      const b = gateway.xacThucVnpay(req.query, "callback");
      const r = await checkout.luuKetQuaGiaoDich({
        ref: b.ref,
        soTien: b.soTien,
        success: b.success,
        method: "VNPAY",
        ketQua: `VNPAY ${b.params.vnp_ResponseCode} ${b.params.vnp_TransactionNo ?? ""}`,
      });
      res.json({
        RspCode: r.retry ? "02" : "00",
        Message: r.retry ? "Order already confirmed" : "Confirm success",
      });
    } catch (error) {
      const code = error instanceof ApiFault ? error.code : "";
      res.json({
        RspCode:
          code === "CHU_KY_SAI"
            ? "97"
            : code === "DON_KHONG_TIM_THAY"
              ? "01"
              : code === "SAI_SO_TIEN"
                ? "04"
                : "99",
        Message: "Transaction not confirmed",
      });
    }
  }),
);

router.get(
  "/thanh-toan/vnpay/tro-ve",
  limit(30),
  wrap(async (req, res) => {
    if (env.VNPAY_MODE !== "real")
      return fail(
        404,
        "VNPAY_SANDBOX_TAT",
        "Cổng VNPAY Sandbox chưa được bật.",
      );
    const u = await yeuCauDangNhap(req);
    const result = gateway.xacThucVnpay(req.query, "callback");
    const pay = await db.thanhtoan.findFirst({
      where: {
        MaGiaoDich: result.ref,
        PhuongThuc: "VNPAY",
        donhang: { MaTK: u.MaTK },
      },
      select: { MaDH: true, SoTien: true, TrangThai: true },
    });
    if (!pay) return fail(404, "DON_KHONG_TIM_THAY", M.DON_KHONG_TIM_THAY);
    if (Number(pay.SoTien) !== result.soTien)
      return fail(422, "SAI_SO_TIEN", "Số tiền thanh toán không khớp.");
    res.json({
      maDH: pay.MaDH,
      paid: pay.TrangThai === PAYMENT.paid,
      success: result.success,
    });
  }),
);

const chatCookie = "vnwatch_chat";
router.get(
  "/chatbot/hoi-thoai",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.customer);
    res.json(
      await chat.layDanhSachHoiThoai(u.MaTK, input(page, req.query.trang)),
    );
  }),
);
router.post(
  "/chatbot/hoi-thoai",
  limit(20),
  wrap(async (req, res) => {
    const u = await getNguoiDungHienTai(req);
    const b = input(z.object({ id: uuid.optional() }), req.body);
    const row = await chat.open(
      u?.MaTK ?? null,
      b.id,
      req.cookies?.[chatCookie],
    );
    if (!u)
      res.cookie(chatCookie, guestToken(row.MaHoiThoai), {
        httpOnly: true,
        secure: req.secure || env.WEB_ORIGIN.startsWith("https:"),
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 86400_000,
      });
    res.json(row);
  }),
);
const chatId = (v: unknown) => input(uuid, v);
router.get(
  "/chatbot/hoi-thoai/:id",
  wrap(async (req, res) =>
    res.json(
      await chat.history(
        chatId(req.params.id),
        (await getNguoiDungHienTai(req))?.MaTK ?? null,
        req.cookies?.[chatCookie],
        input(
          z.coerce.number().int().positive().max(2_147_483_647).optional(),
          req.query.before,
        ),
      ),
    ),
  ),
);
router.post(
  "/chatbot/hoi-thoai/:id/tin-nhan",
  limit(15),
  wrap(async (req, res) => {
    const u = await getNguoiDungHienTai(req);
    const b = input(
      z.object({ noiDung: z.string().max(1000), clientMsgId: uuid }),
      req.body,
    );
    res.json(
      await chat.guiCauHoi(
        chatId(req.params.id),
        u?.MaTK ?? null,
        req.cookies?.[chatCookie],
        b.noiDung,
        b.clientMsgId,
      ),
    );
  }),
);
router.post(
  "/chatbot/hoi-thoai/:id/chuyen-tiep",
  wrap(async (req, res) =>
    res.json(
      await chat.handOff(
        chatId(req.params.id),
        (await getNguoiDungHienTai(req))?.MaTK ?? null,
        req.cookies?.[chatCookie],
      ),
    ),
  ),
);
router.post(
  "/chatbot/hoi-thoai/:id/lien-he",
  limit(8),
  wrap(async (req, res) =>
    res.json(
      await chat.leaveContact(
        chatId(req.params.id),
        (await getNguoiDungHienTai(req))?.MaTK ?? null,
        req.cookies?.[chatCookie],
        input(contactInfo, req.body),
      ),
    ),
  ),
);
router.post(
  "/chatbot/san-pham",
  wrap(async (req, res) => {
    const b = input(z.object({ ids: z.array(product).max(30) }), req.body);
    const { SanPham } = await import("../entity");
    res.json(await SanPham.layDanhSachTheoMa(b.ids));
  }),
);

const management = Router();
const inventoryUpload: RequestHandler = (req, _res, next) => {
  void yeuCauVaiTro(req, ROLE.admin).then(() => next(), next);
};
const productStatus = z.enum(productStatuses);
management.get(
  "/san-pham",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await inventory.layDanhSachSanPham(
        input(
          z.object({
            tuKhoa: text.optional(),
            trangThai: productStatus.optional(),
            maDM: idNumber.optional(),
            trang: page,
          }),
          req.query,
        ),
      ),
    );
  }),
);
management.get(
  "/san-pham/:maSP",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await inventory.layThongTinSanPham(input(product, req.params.maSP)),
    );
  }),
);
management.post(
  "/san-pham/:maSP/anh",
  inventoryUpload,
  upload.array("anh", 5),
  wrap(async (req, res) => {
    const maSP = input(product, req.params.maSP);
    res.status(201).json({
      images: await inventory.taiAnh(
        maSP,
        (req.files ?? []) as Express.Multer.File[],
      ),
    });
  }),
);
management.post(
  "/san-pham",
  wrap(async (req, res) =>
    res
      .status(201)
      .json(
        await inventory.themSanPham(
          input(productFields, req.body),
          (await yeuCauVaiTro(req, ROLE.admin)).MaTK,
        ),
      ),
  ),
);
management.put(
  "/san-pham/:maSP",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await inventory.capNhatSanPham(
        input(product, req.params.maSP),
        input(productUpdateFields, req.body),
        u.MaTK,
      ),
    );
  }),
);
management.patch(
  "/san-pham/:maSP/trang-thai",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await inventory.trangThai(
        input(product, req.params.maSP),
        input(productStatus, req.body.TrangThai),
        u.MaTK,
      ),
    );
  }),
);
management.delete(
  "/san-pham/:maSP",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await inventory.xoaSanPham(input(product, req.params.maSP), u.MaTK),
    );
  }),
);

const orderStaff = [ROLE.staff, ROLE.admin];
management.get(
  "/ma-giam-gia",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    res.json(await coupons.danhSach());
  }),
);
management.post(
  "/ma-giam-gia",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    const code = input(maGiamGia, req.body?.MaCode);
    res
      .status(201)
      .json(await coupons.tao(code, input(couponFields, req.body)));
  }),
);
management.put(
  "/ma-giam-gia/:code",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await coupons.capNhat(
        input(maGiamGia, req.params.code),
        input(couponFields, req.body),
      ),
    );
  }),
);
management.get(
  "/don-hang",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ...orderStaff);
    res.json(
      await admin.danhSachDon(
        input(
          z.object({
            q: text.optional(),
            trangThai: z.enum([...ORDER, ORDER_WAITING_PAYMENT]).optional(),
            trang: page,
          }),
          req.query,
        ),
      ),
    );
  }),
);
management.get(
  "/don-hang/:maDH",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ...orderStaff);
    res.json(await admin.chiTietDon(input(idOrder, req.params.maDH)));
  }),
);
management.patch(
  "/don-hang/:maDH/trang-thai",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ...orderStaff);
    const b = input(
      z.object({
        trangThai: z.enum(ORDER),
        ghiChu: z.string().trim().max(255).default(""),
      }),
      req.body,
    );
    res.json(
      await admin.doiTrangThaiDon(
        u.MaTK,
        input(idOrder, req.params.maDH),
        b.trangThai,
        b.ghiChu,
      ),
    );
  }),
);
management.post(
  "/don-hang/:maDH/xac-nhan-thanh-toan",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await admin.xacNhanThanhToan(u.MaTK, input(idOrder, req.params.maDH)),
    );
  }),
);
management.get(
  "/don-hang/:maDH/hoa-don",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ...orderStaff);
    const maDH = input(idOrder, req.params.maDH);
    const order = await DonHang.doc({ MaDH: maDH });
    if (!order || order.TrangThai === ORDER[0] || order.TrangThai === ORDER[5])
      return fail(
        409,
        "HOA_DON_CHUA_CO",
        "Chỉ in hóa đơn sau khi xác nhận đơn.",
      );
    const pdf =
      order.thanhtoan[0]?.TrangThai === PAYMENT.paid
        ? await saveInvoice(order)
        : await invoice(order);
    res.type("pdf").attachment(`${maDH}.pdf`).send(pdf);
  }),
);
management.get(
  "/khach-hang",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    const q = input(z.object({ q: text.default(""), trang: page }), req.query);
    res.json(await admin.danhSachKhach(q.q, q.trang));
  }),
);
management.get(
  "/khach-hang/:maTK",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    const id = input(idNumber, req.params.maTK);
    const row = await db.taikhoan.findFirst({
      where: { MaTK: id, VaiTro: ROLE.customer },
      select: {
        MaTK: true,
        HoTen: true,
        Email: true,
        SoDienThoai: true,
        NgayTao: true,
        TongChiTieu: true,
        NhomKhachHang: true,
        TrangThai: true,
        donhang_donhang_MaTKTotaikhoan: {
          orderBy: { NgayDat: "desc" },
          take: 100,
        },
      },
    });
    if (!row)
      return fail(
        404,
        "TAI_KHOAN_KHONG_TIM_THAY",
        "Không tìm thấy khách hàng.",
      );
    res.json(row);
  }),
);
management.patch(
  "/khach-hang/:maTK",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await admin.doiTrangThaiKhach(
        u.MaTK,
        input(idNumber, req.params.maTK),
        input(z.enum([ACCOUNT.active, ACCOUNT.blocked]), req.body.TrangThai),
      ),
    );
  }),
);
const category = z.object({
  TenDM: z.string().trim().min(1, "Vui lòng nhập tên danh mục.").max(100),
  MaDMCha: idNumber.nullable(),
  ThuTuHienThi: z.number().int().nonnegative().max(10000),
  MoTa: z.string().trim().max(255).optional(),
});
management.get(
  "/danh-muc",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    res.json(await admin.danhMuc());
  }),
);
management.post(
  "/danh-muc",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res
      .status(201)
      .json(await admin.luuDanhMuc(u.MaTK, input(category, req.body)));
  }),
);
management.put(
  "/danh-muc/:id",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(
      await admin.luuDanhMuc(
        u.MaTK,
        input(category, req.body),
        input(idNumber, req.params.id),
      ),
    );
  }),
);
management.delete(
  "/danh-muc/:id",
  wrap(async (req, res) => {
    const u = await yeuCauVaiTro(req, ROLE.admin);
    res.json(await admin.xoaDanhMuc(u.MaTK, input(idNumber, req.params.id)));
  }),
);
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const date = new Date(s);
    return Number.isFinite(+date) && date.toISOString().slice(0, 10) === s;
  }, "Ngày không hợp lệ.");
function dates(value: unknown) {
  const q = input(
    z.object({
      tu: day.optional(),
      den: day.optional(),
      format: z.enum(["xlsx", "pdf"]).optional(),
    }),
    value,
  );
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const start =
    q.tu ??
    new Date(+new Date(today) - 6 * 86400_000).toISOString().slice(0, 10);
  const end = q.den ?? today;
  if (start > end)
    return fail(
      422,
      "NGAY_KHONG_HOP_LE",
      "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.",
    );
  return {
    from: new Date(`${start}T00:00:00+07:00`),
    to: new Date(+new Date(`${end}T00:00:00+07:00`) + 86400_000),
    format: q.format,
  };
}
management.get(
  "/dashboard",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    const q = dates(req.query);
    res.json(await admin.dashboard(q.from, q.to));
  }),
);
management.get(
  "/dashboard/xuat",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ROLE.admin);
    const q = dates(req.query),
      data = await admin.dashboard(q.from, q.to);
    if (q.format === "pdf")
      return res
        .type("pdf")
        .attachment("VNWatch-bao-cao.pdf")
        .send(await reportPdf(data));
    res
      .type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
      .attachment("VNWatch-bao-cao.xlsx")
      .send(await reportXlsx(data));
  }),
);
management.get(
  "/hoi-thoai",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ...orderStaff);
    res.json(await chat.adminList());
  }),
);
management.post(
  "/hoi-thoai/heartbeat",
  wrap(async (req, res) =>
    res.json(chat.heartbeat((await yeuCauVaiTro(req, ...orderStaff)).MaTK)),
  ),
);
management.get(
  "/hoi-thoai/:id/tin-nhan",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ...orderStaff);
    res.json(await chat.adminHistory(chatId(req.params.id)));
  }),
);
management.post(
  "/hoi-thoai/:id/tin-nhan",
  wrap(async (req, res) => {
    await yeuCauVaiTro(req, ...orderStaff);
    const b = input(
      z.object({
        action: z.enum(["reply", "open", "close"]).default("reply"),
        noiDung: z.string().max(1000).optional(),
      }),
      req.body,
    );
    res.json(await chat.adminWrite(chatId(req.params.id), b.action, b.noiDung));
  }),
);
router.use("/admin", management);
