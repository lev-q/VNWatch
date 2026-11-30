import { beforeAll, afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID, createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import {
  ACCOUNT,
  CHAT,
  COUPON,
  M,
  ORDER,
  ORDER_WAITING_PAYMENT,
  PAYMENT,
  PRODUCT,
  ROLE,
} from "@vnwatch/shared";
import type { Express } from "express";

const testUrl = process.env.VNWATCH_TEST_DATABASE_URL;
const suite = testUrl ? describe : describe.skip;
suite("Nghiệp vụ VNWatch trên MySQL", () => {
  let app: Express;
  let db: (typeof import("../src/db"))["db"];
  let config: typeof import("../src/config");
  const agent = () => request.agent(app);
  const signIn = (
    a: ReturnType<typeof agent>,
    email: string,
    matKhau = "Khach@123",
  ) => a.post("/api/auth/dang-nhap").send({ email, matKhau });
  const add = (a: ReturnType<typeof agent>, maSP: string, soLuong = 1) =>
    a.post("/api/gio-hang").send({ maSP, soLuong });
  const checkout = (
    a: ReturnType<typeof agent>,
    method = "COD",
    key = randomUUID(),
    extra = {},
  ) =>
    a
      .post("/api/dat-hang")
      .set("Idempotency-Key", key)
      .send({
        hoTen: "Người thử VNWatch",
        soDienThoai: "0987654321",
        diaChi: "298 Cầu Diễn, Hà Nội",
        phuongThuc: method,
        ...extra,
      });
  async function newUser(a: ReturnType<typeof agent>) {
    const email = `qa-${randomUUID().slice(0, 8)}@vnwatch.test`;
    const matKhau = "Demo@12345";
    await a
      .post("/api/auth/dang-ky")
      .send({
        hoTen: "Khách Kiểm Thử",
        email,
        soDienThoai: "0987654321",
        matKhau,
        nhapLai: matKhau,
      })
      .expect(201);
    return { email, matKhau };
  }
  beforeAll(async () => {
    const url = new URL(testUrl!);
    if (
      !/^\/vnwatch_test(?:_[a-z0-9_]+)?$/.test(url.pathname) ||
      !["127.0.0.1", "localhost", "db"].includes(url.hostname)
    )
      throw new Error("Các bài kiểm thử cần database vnwatch_test cục bộ.");
    process.env.DATABASE_URL = testUrl;
    ({ db } = await import("../src/db"));
    config = await import("../src/config");
    config.env.VIETQR_MODE = "mock";
    config.env.LLM_PROVIDER = "mock";
    config.env.LLM_API_KEY = "";
    const { makeApp } = await import("../src/app");
    app = makeApp();
    app.set("trust proxy", "loopback");
  }, 20000);
  afterAll(async () => {
    await db?.$disconnect();
  });
  it("UC1: gợi ý, tìm từ khóa/ảnh, chi tiết, không tìm thấy và ảnh lỗi", async () => {
    const a = agent();
    const ask = await a.get("/api/tim-kiem/goi-y").expect(200);
    expect(ask.body.length).toBeGreaterThan(0);
    const words = await a.get("/api/tim-kiem?q=seiko").expect(200);
    expect(words.body.data.map((p: { MaSP: string }) => p.MaSP)).toContain(
      "SK-001",
    );
    const none = await a.get("/api/tim-kiem?q=111111aa").expect(200);
    expect(none.body.message).toBe(M.TIM_KIEM_KHONG_THAY);
    const special = await a.get("/api/tim-kiem").query({ q: "%" }).expect(200);
    expect(special.body.data).toHaveLength(0);
    const details = await a.get("/api/san-pham/SK-001").expect(200);
    expect(details.body.hinhanhsanpham).toHaveLength(5);
    await a.get("/api/san-pham/SK-002").expect(404);
    const bytes = await readFile(
      resolve(config.storage, "uploads/products/SK-001/1.webp"),
    );
    const image = await a
      .post("/api/tim-kiem/hinh-anh")
      .attach("anh", bytes, "watch.webp")
      .expect(200);
    expect(image.body.data[0].MaSP).toBe("SK-001");
    const invalid = await a
      .post("/api/tim-kiem/hinh-anh")
      .attach("anh", Buffer.from("invalid"), "watch.webp")
      .expect(422);
    expect(invalid.body.message).toBe(M.ANH_LOI);
    const pixels = Buffer.alloc(120 * 120 * 3);
    for (let i = 0; i < 120 * 120; i++) {
      const x = i % 120,
        y = Math.floor(i / 120);
      const value = ((x * 113 + y * 29 + (x ^ y) * 17) % 201) + 25;
      pixels.set([value, value, value], i * 3);
    }
    for (const bytes of [
      await sharp({
        create: { width: 120, height: 120, channels: 3, background: "#fff" },
      })
        .png()
        .toBuffer(),
      await sharp(pixels, { raw: { width: 120, height: 120, channels: 3 } })
        .png()
        .toBuffer(),
    ]) {
      const noWatch = await a
        .post("/api/tim-kiem/hinh-anh")
        .attach("anh", bytes, "photo.png")
        .expect(422);
      expect(noWatch.body.message).toBe(M.ANH_LOI);
    }
  });
  it("Trang chủ lọc ảnh thật trước khi phân trang và giữ bộ sắp xếp", async () => {
    const prefix = `QA-${randomUUID().slice(0, 8)}`;
    const category = await db.danhmuc.findFirstOrThrow();
    const rows = [
      { suffix: "A", file: "duy-anh-a.webp", status: PRODUCT.active },
      { suffix: "B", file: "duy-anh-b.webp", status: PRODUCT.active },
      { suffix: "C", file: "1.webp", status: PRODUCT.active },
      { suffix: "D", file: "duy-anh-d.webp", status: PRODUCT.hidden },
    ].map(({ suffix, file, status }) => {
      const MaSP = `${prefix}-${suffix}`;
      return {
        MaSP,
        TenSP: MaSP,
        ThuongHieu: prefix,
        MaDM: category.MaDM,
        GiaGoc: 1000000,
        GiaBan: 1000000,
        HinhAnh: `/uploads/products/${MaSP}/${file}`,
        TrangThai: status,
      };
    });
    const [first, second, illustrated, hidden] = rows;
    await db.sanpham.createMany({ data: rows });
    try {
      const a = agent();
      for (const [sapXep, expected] of [
        ["ban-chay", first.MaSP],
        ["moi", second.MaSP],
      ]) {
        const result = await a
          .get("/api/san-pham")
          .query({ thuongHieu: prefix, anhThat: "1", sapXep, limit: 1 })
          .expect(200);
        expect(result.body.total).toBe(2);
        expect(result.body.soTrang).toBe(2);
        expect(result.body.data).toMatchObject([{ MaSP: expected }]);
        expect(result.body.data).toHaveLength(1);
      }

      const catalog = await a
        .get("/api/san-pham")
        .query({ thuongHieu: prefix })
        .expect(200);
      expect(catalog.body.total).toBe(3);
      expect(catalog.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ MaSP: illustrated.MaSP }),
        ]),
      );

      for (const MaSP of [illustrated.MaSP, hidden.MaSP]) {
        const empty = await a
          .get("/api/san-pham")
          .query({ q: MaSP, anhThat: "1" })
          .expect(200);
        expect(empty.body).toMatchObject({ data: [], total: 0 });
      }
    } finally {
      await db.sanpham.deleteMany({
        where: { MaSP: { in: rows.map((row) => row.MaSP) } },
      });
    }
  });
  it("Danh mục giữ nhóm cha, bộ lọc kết hợp và giới hạn so sánh", async () => {
    const a = agent();
    const menu = await a.get("/api/san-pham/bo-loc").expect(200);
    expect(menu.body.brandsByCategory[1]).toContain("Seiko");
    expect(menu.body.brandCounts.Tissot).toBeGreaterThan(10);
    const filtered = await a
      .get("/api/san-pham")
      .query({
        maDM: 1,
        thuongHieu: "Tissot",
        xuatXu: "Thụy Sĩ",
        uuDai: "1",
        conHang: "1",
        gioiTinh: "Nam",
      })
      .expect(200);
    expect(filtered.body.total).toBeGreaterThan(1);
    expect(
      filtered.body.data.every(
        (row: { ThuongHieu: string; GiaGoc: string; GiaBan: string }) =>
          row.ThuongHieu === "Tissot" &&
          Number(row.GiaGoc) > Number(row.GiaBan),
      ),
    ).toBe(true);
    const compare = await a
      .get("/api/san-pham/so-sanh")
      .query({ ma: "SK-001,CZ-001,SK-002" })
      .expect(200);
    expect(
      compare.body.map((row: { MaSP: string }) => row.MaSP).sort(),
    ).toEqual(["CZ-001", "SK-001"]);
    await a
      .get("/api/san-pham/so-sanh")
      .query({ ma: "CS-001,CZ-001,SK-001,TS-001" })
      .expect(422);
  });
  it("UC3: yêu cầu đăng nhập, kiểm tra tồn, đồng bộ giỏ cũ, sửa và xóa", async () => {
    const a = agent(),
      other = agent();
    await a.get("/api/gio-hang").expect(401);
    await add(a, "LG-001").expect(401);
    await a
      .post("/api/gio-hang/kiem-tra")
      .send({ maSP: "LG-001", soLuong: 1 })
      .expect(401);
    for (const path of ["xem-tam", "dong-bo"]) {
      await a
        .post(`/api/gio-hang/${path}`)
        .send({ items: [{ maSP: "LG-001", soLuong: 1 }] })
        .expect(401);
    }
    const u = await newUser(a);
    const b = await signIn(a, u.email, u.matKhau).expect(200);
    expect(b.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(b.headers["set-cookie"][0]).toContain("SameSite=Lax");
    expect(b.body).not.toHaveProperty("MatKhauHash");
    const out = await a
      .post("/api/gio-hang/kiem-tra")
      .send({ maSP: "LG-001", soLuong: 3 })
      .expect(409);
    expect(out.body.message).toBe(M.GIO_VUOT_TON_KHO);
    await a
      .post("/api/gio-hang/kiem-tra")
      .send({ maSP: "GM-001", soLuong: 1 })
      .expect(409);
    await a
      .post("/api/gio-hang/kiem-tra")
      .send({ maSP: "SK-002", soLuong: 1 })
      .expect(409);
    await a
      .post("/api/gio-hang/kiem-tra")
      .send({ maSP: "LG-001", soLuong: 1 })
      .expect(200);
    await add(a, "LG-001").expect(201);
    const synced = await a
      .post("/api/gio-hang/dong-bo")
      .send({
        items: [
          { maSP: "LG-001", soLuong: 3 },
          { maSP: "GM-001", soLuong: 1 },
        ],
      })
      .expect(200);
    expect(synced.body.soLuong).toBe(2);
    expect(synced.body.warnings).toHaveLength(2);
    await add(a, "LG-001").expect(409);
    await a.patch("/api/gio-hang/LG-001").send({ soLuong: 3 }).expect(409);
    const set = await a
      .patch("/api/gio-hang/LG-001")
      .send({ soLuong: 1 })
      .expect(200);
    expect(set.body.tamTinh).toBe(37710000);
    await other.delete("/api/gio-hang/LG-001").expect(401);
    const removed = await a.delete("/api/gio-hang/LG-001").expect(200);
    expect(removed.body.items).toHaveLength(0);
  });
  it("UC4: mua ngay chỉ đặt sản phẩm đã chọn, giữ giỏ và không tạo đơn trùng", async () => {
    const a = request.agent(app).set("X-Forwarded-For", "127.0.0.101");
    const u = await newUser(a);
    const session = await signIn(a, u.email, u.matKhau).expect(200);
    await add(a, "SK-001", 2).expect(201);
    await add(a, "CS-001").expect(201);
    const savedCart = await db.giohang.findMany({
      where: { MaTK: session.body.MaTK },
    });
    const before = (await a.get("/api/gio-hang").expect(200)).body;
    const stock = (await a.get("/api/san-pham/SK-001").expect(200)).body;
    const muaNgay = { maSP: "SK-001", soLuong: 1 };
    const info = (
      await a.get("/api/dat-hang/thong-tin").query(muaNgay).expect(200)
    ).body;
    expect(info.gioHang.items).toHaveLength(1);
    expect(info.gioHang.items[0]).toMatchObject(muaNgay);
    expect(info.gioHang.tamTinh).toBe(Number(stock.GiaBan));
    const coupon = (
      await a
        .post("/api/dat-hang/ma-giam-gia")
        .send({ maCode: "VNWATCH10", muaNgay })
        .expect(200)
    ).body;
    expect(coupon.tienGiam).toBe(Math.floor(Number(stock.GiaBan) / 10));
    expect((await a.get("/api/gio-hang")).body).toEqual(before);
    await checkout(a, "COD", randomUUID(), { muaNgay, tongDaXem: 1 }).expect(
      409,
    );
    expect((await a.get("/api/gio-hang")).body).toEqual(before);
    const key = randomUUID();
    const body = { muaNgay, maCode: "VNWATCH10", giaBan: 1, tongThanhToan: 1 };
    const results = await Promise.all([
      checkout(a, "COD", key, body),
      checkout(a, "COD", key, body),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 201]);
    const order = results[0].body;
    try {
      expect(results[1].body.MaDH).toBe(order.MaDH);
      expect(order.chitietdonhang).toHaveLength(1);
      expect(order.chitietdonhang[0]).toMatchObject({
        MaSP: "SK-001",
        SoLuong: 1,
      });
      expect(Number(order.TongThanhToan)).toBe(
        Number(stock.GiaBan) - coupon.tienGiam,
      );
      expect(
        await db.giohang.findMany({ where: { MaTK: session.body.MaTK } }),
      ).toEqual(savedCart);
      expect((await a.get("/api/san-pham/SK-001")).body.SoLuongTon).toBe(
        stock.SoLuongTon - 1,
      );
    } finally {
      await a
        .post(`/api/don-hang/cua-toi/${order.MaDH}/huy`)
        .send({})
        .expect(200);
    }
  });
  it("UC4: mua ngay yêu cầu đăng nhập, chặn dữ liệu sai và thiếu tồn, mua được khi giỏ trống", async () => {
    const a = request.agent(app).set("X-Forwarded-For", "127.0.0.102");
    const muaNgay = { maSP: "CS-001", soLuong: 1 };
    await a.get("/api/dat-hang/thong-tin").query(muaNgay).expect(401);
    await a
      .post("/api/dat-hang/ma-giam-gia")
      .send({ maCode: "VNWATCH10", muaNgay })
      .expect(401);
    await checkout(a, "COD", randomUUID(), { muaNgay }).expect(401);
    const u = await newUser(a);
    await signIn(a, u.email, u.matKhau).expect(200);
    for (const invalid of [
      { maSP: "CS-001", soLuong: 0 },
      { maSP: "CS-001", soLuong: 1.5 },
      { maSP: "CS-001", soLuong: 1000 },
      { maSP: "CS-001", soLuong: "1" },
      { maSP: "../x", soLuong: 1 },
    ])
      await checkout(a, "COD", randomUUID(), { muaNgay: invalid }).expect(422);
    await a.get("/api/dat-hang/thong-tin?maSP=CS-001").expect(422);
    for (const maSP of ["GM-001", "SK-002", "KHONG-CO"]) {
      const direct = { maSP, soLuong: 1 };
      await a.get("/api/dat-hang/thong-tin").query(direct).expect(409);
      await checkout(a, "COD", randomUUID(), { muaNgay: direct }).expect(409);
    }
    const stock = (await a.get("/api/san-pham/CS-001")).body.SoLuongTon;
    await checkout(a, "COD", randomUUID(), {
      muaNgay: { ...muaNgay, soLuong: stock + 1 },
    }).expect(409);
    const order = (
      await checkout(a, "COD", randomUUID(), { muaNgay }).expect(201)
    ).body;
    try {
      expect(order.chitietdonhang[0]).toMatchObject({
        MaSP: "CS-001",
        SoLuong: 1,
      });
      expect((await a.get("/api/gio-hang")).body.soLuong).toBe(0);
    } finally {
      await a
        .post(`/api/don-hang/cua-toi/${order.MaDH}/huy`)
        .send({})
        .expect(200);
    }
  });
  it("UC4: giảm giá, xác nhận COD, ghi giá, giữ giỏ trước xác nhận và khóa đặt trùng", async () => {
    const a = agent();
    const u = await newUser(a);
    await signIn(a, u.email, u.matKhau).expect(200);
    await add(a, "CS-001").expect(201);
    for (const maCode of ["HETHAN", "HETLUOT", "NGUNGDUNG", "SAI", "GIAM500K"])
      await a.post("/api/dat-hang/ma-giam-gia").send({ maCode }).expect(422);
    const valid = await a
      .post("/api/dat-hang/ma-giam-gia")
      .send({ maCode: "VNWATCH10" })
      .expect(200);
    expect(valid.body.tienGiam).toBe(195000);
    await checkout(a, "COD", randomUUID(), { diaChi: "x" }).expect(422);
    expect((await a.get("/api/gio-hang").expect(200)).body.soLuong).toBe(1);
    const key = randomUUID();
    const order = (
      await checkout(a, "COD", key, { maCode: "VNWATCH10" }).expect(201)
    ).body;
    expect(order.TrangThai).toBe(ORDER[0]);
    expect(order.thanhtoan[0].TrangThai).toBe(PAYMENT.unpaid);
    expect(Number(order.chitietdonhang[0].DonGia)).toBe(1950000);
    expect(
      (await checkout(a, "COD", key, { maCode: "VNWATCH10" }).expect(200)).body
        .MaDH,
    ).toBe(order.MaDH);
    await checkout(a, "COD", key, {
      maCode: "VNWATCH10",
      ghiChu: "đã thay đổi",
    }).expect(409);
    expect((await a.get("/api/gio-hang").expect(200)).body.soLuong).toBe(0);
    const guest = agent();
    await guest
      .post("/api/tra-cuu/don-hang")
      .send({ maDH: order.MaDH, soDienThoai: "0900000000" })
      .expect(404);
    await guest
      .post("/api/tra-cuu/don-hang")
      .send({ maDH: order.MaDH, soDienThoai: "0987654321" })
      .expect(200);
    await guest
      .post("/api/tra-cuu/bao-hanh")
      .send({ maPhieu: "DHSEED0005", soDienThoai: "0912345678" })
      .expect(200);
  });
  it("VietQR thủ công: QR nhận thật, chỉ Admin xác nhận và ghi lịch sử đúng một lần", async () => {
    const previous = { ...config.env };
    Object.assign(config.env, {
      VIETQR_MODE: "manual",
      BANK_BIN: "970422",
      BANK_NAME: "MB Bank",
      BANK_ACCOUNT: "123456789012",
      BANK_ACCOUNT_NAME: "TAI KHOAN KIEM THU",
    });
    const customer = request.agent(app).set("X-Forwarded-For", "127.0.0.110");
    const manager = request.agent(app).set("X-Forwarded-For", "127.0.0.111");
    const staff = request.agent(app).set("X-Forwarded-For", "127.0.0.112");
    try {
      const u = await newUser(customer);
      await signIn(customer, u.email, u.matKhau).expect(200);
      const adminSession = await signIn(
        manager,
        "admin@vnwatch.vn",
        "Admin@123",
      ).expect(200);
      await signIn(staff, "nhanvien@vnwatch.vn", "NhanVien@123").expect(200);
      const order = (
        await checkout(customer, "VIETQR", randomUUID(), {
          muaNgay: { maSP: "CS-001", soLuong: 1 },
        }).expect(201)
      ).body;
      const id = order.MaDH;
      const endpoint = `/api/admin/don-hang/${id}/xac-nhan-thanh-toan`;
      const qr = (
        await customer.get(`/api/dat-hang/${id}/thanh-toan`).expect(200)
      ).body.payment;
      expect(qr).toMatchObject({
        mock: false,
        manual: true,
        accountNumber: "123456789012",
        bankName: "MB Bank",
        expires: null,
      });
      expect(qr.payload).toContain("970422");
      expect(qr.payload).toContain("123456789012");
      expect(qr.payload).toContain(id);
      await request(app).post(endpoint).expect(401);
      await customer.post(endpoint).expect(403);
      await staff.post(endpoint).expect(403);
      await customer
        .post(`/api/mock-vietqr/${id}`)
        .send({ ref: qr.ref, success: true })
        .expect(403);
      await customer
        .post("/api/thanh-toan/vietqr/webhook")
        .send({})
        .expect(403);
      await customer
        .patch(`/api/dat-hang/${id}/phuong-thuc`)
        .send({ phuongThuc: null })
        .expect(409);
      await customer
        .post(`/api/don-hang/cua-toi/${id}/huy`)
        .send({})
        .expect(409);
      await customer
        .post(`/api/thanh-toan/${id}/thanh-toan-lai`)
        .send({ phuongThuc: "VNPAY" })
        .expect(409);
      config.env.VIETQR_MODE = "mock";
      await customer
        .post(`/api/mock-vietqr/${id}`)
        .send({ ref: qr.ref, success: true })
        .expect(403);
      config.env.VIETQR_MODE = "manual";
      const stock = (await customer.get("/api/san-pham/CS-001")).body
        .SoLuongTon;
      const results = await Promise.all([
        manager.post(endpoint),
        manager.post(endpoint).send({
          soTien: 1,
          maGiaoDich: "KHONG_TIN_CLIENT",
          daKiemTra: false,
        }),
      ]);
      expect(results.map((r) => r.status)).toEqual([200, 200]);
      const updated = results[0].body;
      expect(updated.TrangThai).toBe(ORDER[0]);
      expect(updated.thanhtoan[0]).toMatchObject({
        TrangThai: PAYMENT.paid,
        MaGiaoDich: qr.ref,
        SoTien: order.TongThanhToan,
      });
      expect(updated.thanhtoan[0].ThoiGianThanhToan).toBeTruthy();
      const history = await db.lichsudonhang.findMany({
        where: {
          MaDH: id,
          GhiChu: { startsWith: M.VIETQR_XAC_NHAN_THANH_CONG },
        },
      });
      expect(history).toHaveLength(1);
      expect(history[0].MaTKXuLy).toBe(adminSession.body.MaTK);
      expect(history[0].GhiChu).toBe(M.VIETQR_XAC_NHAN_THANH_CONG);
      expect((await customer.get("/api/san-pham/CS-001")).body.SoLuongTon).toBe(
        stock,
      );
      expect(
        (await customer.get(`/api/dat-hang/${id}/thanh-toan`)).body.payment,
      ).toBeNull();
      await manager.post(endpoint).expect(200);
      expect(
        await db.lichsudonhang.count({
          where: { MaDH: id, GhiChu: M.VIETQR_XAC_NHAN_THANH_CONG },
        }),
      ).toBe(1);
      const cancellation = await manager
        .patch(`/api/admin/don-hang/${id}/trang-thai`)
        .send({ trangThai: ORDER[5] })
        .expect(409);
      expect(cancellation.body.message).toBe(M.VIETQR_HOAN_TIEN_THU_CONG);
      await manager
        .patch(`/api/admin/don-hang/${id}/trang-thai`)
        .send({ trangThai: ORDER[1] })
        .expect(200);
    } finally {
      Object.assign(config.env, previous);
    }
  });
  it("VietQR thủ công: xác nhận trực tiếp từng đơn, chặn đơn hủy và phương thức khác", async () => {
    const previous = { ...config.env };
    Object.assign(config.env, {
      VIETQR_MODE: "manual",
      BANK_NAME: "MB Bank",
      BANK_ACCOUNT: "123456789012",
      BANK_ACCOUNT_NAME: "TAI KHOAN KIEM THU",
    });
    const customer = request.agent(app).set("X-Forwarded-For", "127.0.0.113");
    const manager = request.agent(app).set("X-Forwarded-For", "127.0.0.114");
    try {
      const u = await newUser(customer);
      await signIn(customer, u.email, u.matKhau).expect(200);
      await signIn(manager, "admin@vnwatch.vn", "Admin@123").expect(200);
      const make = async (method = "VIETQR") =>
        (
          await checkout(customer, method, randomUUID(), {
            muaNgay: { maSP: "CS-001", soLuong: 1 },
          }).expect(201)
        ).body;
      const first = await make(),
        second = await make();
      const confirm = (id: string) =>
        manager.post(`/api/admin/don-hang/${id}/xac-nhan-thanh-toan`);
      const results = await Promise.all([
        confirm(first.MaDH),
        confirm(second.MaDH),
      ]);
      expect(results.map((r) => r.status)).toEqual([200, 200]);
      const canceled = await make();
      expect(
        (await customer.get(`/api/don-hang/cua-toi/${canceled.MaDH}`)).body
          .thanhtoan[0].TrangThai,
      ).toBe(PAYMENT.unpaid);
      await manager
        .patch(`/api/admin/don-hang/${canceled.MaDH}/trang-thai`)
        .send({ trangThai: ORDER[5] })
        .expect(200);
      await confirm(canceled.MaDH).expect(409);
      for (const method of ["COD", "VNPAY"])
        await confirm((await make(method)).MaDH).expect(409);
      await confirm("DH000000NONE").expect(404);
    } finally {
      Object.assign(config.env, previous);
    }
  });
  it("UC4: callback VietQR ký đúng, sai số tiền, gửi lặp và đổi cổng", async () => {
    const a = agent();
    const u = await newUser(a);
    await signIn(a, u.email, u.matKhau).expect(200);
    await add(a, "OR-001").expect(201);
    const order = (await checkout(a, "VIETQR").expect(201)).body;
    const p = (
      await a.get(`/api/dat-hang/${order.MaDH}/thanh-toan`).expect(200)
    ).body.payment;
    expect(p.qr).toMatch(/^data:image\/png/);
    const callback = (amount: number, sign = true) => {
      const raw = JSON.stringify({
        maDH: order.MaDH,
        ref: p.ref,
        soTien: amount,
        success: true,
      });
      const sig = createHmac("sha256", config.env.PAYMENT_WEBHOOK_SECRET)
        .update(raw)
        .digest("hex");
      return request(app)
        .post("/api/thanh-toan/vietqr/webhook")
        .set("Content-Type", "application/json")
        .set("X-Signature", sign ? sig : "0".repeat(64))
        .send(raw);
    };
    await callback(p.soTien, false).expect(401);
    await callback(p.soTien + 1).expect(422);
    await callback(p.soTien).expect(200);
    expect((await callback(p.soTien).expect(200)).body.retry).toBe(true);
    const paid = await a.get(`/api/don-hang/cua-toi/${order.MaDH}`).expect(200);
    expect(paid.body.thanhtoan[0].TrangThai).toBe(PAYMENT.paid);
    await add(a, "CZ-001").expect(201);
    const v = (await checkout(a, "VNPAY").expect(201)).body;
    const vp = (await a.get(`/api/dat-hang/${v.MaDH}/thanh-toan`).expect(200))
      .body.payment;
    const params = Object.fromEntries(
      new URL(vp.url, "http://localhost").searchParams,
    );
    const cancelled = await a
      .post("/api/mock-vnpay/ket-qua")
      .send({ params, success: false })
      .expect(200);
    expect(cancelled.body.paid).toBe(false);
    const retry = await a
      .post(`/api/thanh-toan/${v.MaDH}/thanh-toan-lai`)
      .send({ phuongThuc: "VIETQR" })
      .expect(200);
    expect(retry.body.payment.ref).not.toBe(vp.ref);
    expect(await db.thanhtoan.count({ where: { MaDH: v.MaDH } })).toBe(1);
    await a
      .post(`/api/mock-vietqr/${v.MaDH}`)
      .send({ ref: retry.body.payment.ref })
      .expect(200);
    await add(a, "CS-001").expect(201);
    const vnpOrder = (await checkout(a, "VNPAY").expect(201)).body;
    config.env.PAYMENT_FORCE_ERROR = "true";
    try {
      await a.get(`/api/dat-hang/${vnpOrder.MaDH}/thanh-toan`).expect(503);
    } finally {
      config.env.PAYMENT_FORCE_ERROR = "false";
    }
    const vnp = (
      await a.get(`/api/dat-hang/${vnpOrder.MaDH}/thanh-toan`).expect(200)
    ).body.payment;
    const signed = Object.fromEntries(
      new URL(vnp.url, "http://localhost").searchParams,
    );
    const confirm = () =>
      a.post("/api/mock-vnpay/ket-qua").send({ params: signed, success: true });
    expect((await confirm().expect(200)).body.paid).toBe(true);
    expect((await confirm().expect(200)).body.retry).toBe(true);
  });
  it("UC4: hủy thanh toán giữ đơn, hủy đơn hoàn kho và nhân viên tự cập nhật trạng thái", async () => {
    const customer = agent().set("X-Forwarded-For", "192.0.2.10");
    const staff = agent().set("X-Forwarded-For", "192.0.2.11");
    const u = await newUser(customer);
    await signIn(customer, u.email, u.matKhau).expect(200);
    await signIn(staff, "nhanvien@vnwatch.vn", "NhanVien@123").expect(200);
    const sku = "CS-001";
    const stock = async () =>
      (await db.sanpham.findUniqueOrThrow({ where: { MaSP: sku } })).SoLuongTon;
    const initial = await stock();
    async function create(method: "COD" | "VIETQR" | "VNPAY") {
      await add(customer, sku).expect(201);
      return (await checkout(customer, method).expect(201)).body;
    }
    const cancel = (id: string, paymentOnly = false) =>
      customer
        .post(`/api/don-hang/cua-toi/${id}/huy`)
        .send({ chiKhiChuaThanhToan: paymentOnly });
    const method = (id: string, phuongThuc: string | null) =>
      customer.patch(`/api/dat-hang/${id}/phuong-thuc`).send({ phuongThuc });
    const cod = await create("COD");
    await staff.post(`/api/don-hang/cua-toi/${cod.MaDH}/huy`).expect(404);
    await cancel(cod.MaDH, true).expect(409);
    expect((await cancel(cod.MaDH).expect(200)).body.TrangThai).toBe(ORDER[5]);
    await cancel(cod.MaDH).expect(200);
    expect(await stock()).toBe(initial);

    const unpaid = await create("VIETQR");
    const pending = await staff
      .get("/api/admin/don-hang")
      .query({ q: unpaid.MaDH, trangThai: ORDER_WAITING_PAYMENT })
      .expect(200);
    expect(pending.body.total).toBe(1);
    const paused = (await method(unpaid.MaDH, null).expect(200)).body;
    expect(paused.TrangThai).toBe(ORDER[0]);
    expect(paused.thanhtoan[0].MaGiaoDich).toBeNull();
    expect(await stock()).toBe(initial - 1);
    await customer
      .post(`/api/mock-vietqr/${unpaid.MaDH}`)
      .send({ ref: unpaid.thanhtoan[0].MaGiaoDich })
      .expect(404);
    const resumed = (await method(unpaid.MaDH, "VNPAY").expect(200)).body;
    expect(resumed.thanhtoan[0].MaTT).toBe(unpaid.thanhtoan[0].MaTT);
    expect(resumed.thanhtoan[0].MaGiaoDich).not.toBe(
      unpaid.thanhtoan[0].MaGiaoDich,
    );
    await method(unpaid.MaDH, null).expect(200);
    expect(
      (await method(unpaid.MaDH, "COD").expect(200)).body.thanhtoan[0]
        .PhuongThuc,
    ).toBe("COD");
    await cancel(unpaid.MaDH).expect(200);
    expect(await stock()).toBe(initial);

    const real = await create("VNPAY");
    const mode = config.env.VNPAY_MODE;
    config.env.VNPAY_MODE = "real";
    try {
      const manual = await cancel(real.MaDH, true).expect(409);
      expect(manual.body.message).toBe(M.DON_HOAN_TIEN_LIEN_HE);
    } finally {
      config.env.VNPAY_MODE = mode;
    }
    await cancel(real.MaDH, true).expect(200);
    await cancel(real.MaDH).expect(200);
    expect(await stock()).toBe(initial);

    async function payOnline() {
      const order = await create("VIETQR");
      await customer
        .post(`/api/mock-vietqr/${order.MaDH}`)
        .send({ ref: order.thanhtoan[0].MaGiaoDich })
        .expect(200);
      return order;
    }
    const paid = await payOnline();
    await cancel(paid.MaDH, true).expect(409);
    const refunded = (await cancel(paid.MaDH).expect(200)).body;
    expect(refunded.thanhtoan[0].TrangThai).toBe(PAYMENT.refund);
    expect(await stock()).toBe(initial);

    const later = await payOnline();
    await db.thanhtoan.updateMany({
      where: { MaDH: later.MaDH },
      data: { ThoiGianThanhToan: new Date(Date.now() - 10 * 60_000) },
    });
    const read = () =>
      db.donhang.findUniqueOrThrow({ where: { MaDH: later.MaDH } });
    expect((await read()).TrangThai).toBe(ORDER[0]);
    const advance = (trangThai: string) =>
      staff
        .patch(`/api/admin/don-hang/${later.MaDH}/trang-thai`)
        .send({ trangThai });
    await advance(ORDER[3]).expect(409);
    await advance(ORDER[1]).expect(200);
    expect((await read()).TrangThai).toBe(ORDER[1]);
    await advance(ORDER[1]).expect(200);
    expect(
      await db.lichsudonhang.count({
        where: { MaDH: later.MaDH, TrangThaiMoi: ORDER[1] },
      }),
    ).toBe(1);
    await cancel(later.MaDH).expect(409);
    await advance(ORDER[2]).expect(200);
    await advance(ORDER[3]).expect(200);
    expect(await stock()).toBe(initial - 1);
  });
  it("UC4: hai khách mua mẫu còn một chiếc thì chỉ một đơn được tạo", async () => {
    const a = agent(),
      b = agent();
    for (const client of [a, b]) {
      const u = await newUser(client);
      await signIn(client, u.email, u.matKhau).expect(200);
    }
    await add(a, "LG-001").expect(201);
    await checkout(a).expect(201);
    const before = await db.sanpham.findUniqueOrThrow({
      where: { MaSP: "LG-001" },
    });
    expect(before.SoLuongTon).toBe(1);
    await add(a, "LG-001").expect(201);
    await add(b, "LG-001").expect(201);
    const results = await Promise.all([checkout(a), checkout(b)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      (await db.sanpham.findUniqueOrThrow({ where: { MaSP: "LG-001" } }))
        .SoLuongTon,
    ).toBe(0);
  });
  it("Quản trị tạo, sửa và ngừng mã giảm giá với quyền và dữ liệu hợp lệ", async () => {
    const admin = agent().set("X-Forwarded-For", "192.0.2.19");
    const staff = agent().set("X-Forwarded-For", "192.0.2.20");
    await signIn(admin, "admin@vnwatch.vn", "Admin@123").expect(200);
    await signIn(staff, "nhanvien@vnwatch.vn", "NhanVien@123").expect(200);
    const path = "/api/admin/ma-giam-gia";
    const MaCode = `QA-${randomUUID().slice(0, 6).toUpperCase()}`;
    const fields = {
      MaCode,
      LoaiGiam: COUPON.percent,
      GiaTriGiam: 10,
      GiaTriToiThieu: 0,
      NgayBatDau: new Date(Date.now() - 60000).toISOString(),
      NgayHetHan: new Date(Date.now() + 86400_000).toISOString(),
      SoLuotToiDa: 5,
      TrangThai: COUPON.active,
    };
    await staff.get(path).expect(403);
    await staff.post(path).send(fields).expect(403);
    await admin
      .post(path)
      .send({ ...fields, GiaTriGiam: 101 })
      .expect(422);
    await admin
      .post(path)
      .send({ ...fields, NgayHetHan: fields.NgayBatDau })
      .expect(422);
    await admin.post(path).send(fields).expect(201);
    await admin.post(path).send(fields).expect(409);
    await db.magiamgia.update({ where: { MaCode }, data: { SoLuotDaDung: 2 } });
    await admin
      .put(`${path}/${MaCode}`)
      .send({ ...fields, SoLuotToiDa: 1 })
      .expect(409);
    const updated = (
      await admin
        .put(`${path}/${MaCode}`)
        .send({ ...fields, TrangThai: COUPON.inactive })
        .expect(200)
    ).body;
    expect(updated).toMatchObject({
      TrangThai: COUPON.inactive,
      SoLuotDaDung: 2,
    });
    const list = (await admin.get(path).expect(200)).body;
    expect(list.map((row: { MaCode: string }) => row.MaCode)).toEqual(
      expect.arrayContaining(["CHAO5", "DONGHO200", "VNWATCH15", MaCode]),
    );
  });
  it("UC5: Admin thêm/sửa/xóa, validation, dữ liệu giao dịch và từ chối Nhân viên", async () => {
    const a = agent(),
      staff = agent();
    await signIn(a, "admin@vnwatch.vn", "Admin@123").expect(200);
    await signIn(staff, "nhanvien@vnwatch.vn", "NhanVien@123").expect(200);
    await staff.get("/api/admin/san-pham").expect(403);
    const id = `QA-${randomUUID().slice(0, 8)}`.toUpperCase();
    const fixture = await readFile(
      resolve(config.storage, "uploads/products/SK-001/1.webp"),
    );
    let upload = a.post(`/api/admin/san-pham/${id}/anh`);
    for (let i = 0; i < 5; i++)
      upload = upload.attach("anh", fixture, `${i}.webp`);
    const images = (await upload.expect(201)).body.images;
    const draft = {
      MaSP: id,
      TenSP: "Đồng hồ kiểm thử",
      ThuongHieu: "VNWatch QA",
      MaDM: 1,
      KieuMay: "Quartz",
      ChatLieuDay: "Da",
      GiaGoc: 2000000,
      GiaBan: 1900000,
      SoLuongTon: 10,
      TrangThai: PRODUCT.active,
      images,
      ThongSoChiTiet: {
        boMay: "Quartz",
        xuatXu: "Việt Nam",
        duongKinhMat: "39 mm",
        chatLieuVo: "Thép",
        matKinh: "Khoáng",
        mucChongNuoc: "5 ATM",
        thoiHanBaoHanh: "12 tháng",
        gioiTinh: "Nam",
      },
    };
    const invalid = await a
      .post("/api/admin/san-pham")
      .send({
        ...draft,
        GiaBan: 3000000,
        SoLuongTon: -1,
        images: images.slice(0, 2),
      })
      .expect(422);
    expect(invalid.body.errors).toHaveProperty("GiaBan");
    expect(invalid.body.errors).toHaveProperty("SoLuongTon");
    const added = (await a.post("/api/admin/san-pham").send(draft).expect(201))
      .body;
    await a.post("/api/admin/san-pham").send(draft).expect(422);
    await a
      .put(`/api/admin/san-pham/${id}`)
      .send({ ...draft, etag: added.etag, GiaBan: 1800000 })
      .expect(200);
    expect(
      Number((await a.get(`/api/san-pham/${id}`).expect(200)).body.GiaBan),
    ).toBe(1800000);
    await a
      .put(`/api/admin/san-pham/${id}`)
      .send({ ...draft, etag: added.etag })
      .expect(409);
    const historical = await a.delete("/api/admin/san-pham/SK-001").expect(409);
    expect(historical.body.message).toBe(M.SP_CO_GIAO_DICH);
    await a.delete(`/api/admin/san-pham/${id}`).expect(200);
    await a.get(`/api/san-pham/${id}`).expect(404);

    const catalog = await a
      .get("/api/san-pham")
      .query({ q: "CRE312NR03" })
      .expect(200);
    const sku = catalog.body.data[0].MaSP;
    const saved = (await a.get(`/api/admin/san-pham/${sku}`).expect(200)).body;
    const update = await a
      .put(`/api/admin/san-pham/${sku}`)
      .send({
        ...saved,
        GiaGoc: Number(saved.GiaGoc),
        GiaBan: Number(saved.GiaBan),
        SoLuongTon: saved.SoLuongTon + 1,
      })
      .expect(200);
    expect(update.body.ThongSoChiTiet.maSanPham).toBe("CRE312NR03");
    expect(update.body.ThongSoChiTiet.xuatXuThuongHieu).toBe("Nhật Bản");
    expect(update.body.KieuMay).toBe(null);
    expect(update.body.SoLuongTon).toBe(saved.SoLuongTon + 1);
  });
  it("UC2: FAQ, tiêu chí, không có kết quả, tra cứu riêng, chuyển nhân viên, thử lại", async () => {
    const a = agent(),
      other = agent(),
      staff = agent();
    const row = (await a.post("/api/chatbot/hoi-thoai").send({}).expect(200))
      .body;
    const id = row.MaHoiThoai;
    const send = (text: string, key = randomUUID()) =>
      a
        .post(`/api/chatbot/hoi-thoai/${id}/tin-nhan`)
        .send({ noiDung: text, clientMsgId: key });
    await other.get(`/api/chatbot/hoi-thoai/${id}`).expect(404);
    expect(
      (await send("Bảo hành bao lâu?").expect(200)).body.messages.at(-1).link,
    ).toBe("/chinh-sach-bao-hanh");
    expect(
      (await send("đồng hồ").expect(200)).body.messages.at(-1).text,
    ).toContain("bao nhiêu");
    const picks = (
      await send("đồng hồ nam automatic tầm 7 triệu").expect(200)
    ).body.messages.at(-1);
    expect(picks.products.length).toBeGreaterThan(0);
    expect(
      (await send("đồng hồ nữ dưới 500 nghìn").expect(200)).body.messages.at(-1)
        .text,
    ).toContain("Chưa có mẫu");
    expect(
      (await send("đơn DHSEED0001 đến đâu rồi").expect(200)).body.messages.at(
        -1,
      ).text,
    ).toContain("số điện thoại");
    expect(
      (await send("0900000000").expect(200)).body.messages.at(-1).text,
    ).toBe(M.DON_KHONG_TIM_THAY);
    expect(
      (await send("0912345678").expect(200)).body.messages.at(-1).text,
    ).toContain("Chờ xác nhận".toLowerCase());
    const key = randomUUID();
    config.env.AI_FORCE_ERROR = "true";
    try {
      await send("Gợi ý Casio quartz dưới 3 triệu", key).expect(503);
    } finally {
      config.env.AI_FORCE_ERROR = "false";
    }
    await send("Gợi ý Casio quartz dưới 3 triệu", key).expect(200);
    expect(
      await db.tinnhan.count({
        where: {
          MaHoiThoai: id,
          TenMoHinh: { startsWith: "client:" + key + ":" },
        },
      }),
    ).toBe(1);
    expect(
      (await send("cho tôi gặp nhân viên").expect(200)).body.messages.at(-1)
        .handoff,
    ).toBe(true);
    const off = await a
      .post(`/api/chatbot/hoi-thoai/${id}/chuyen-tiep`)
      .send({})
      .expect(200);
    expect(off.body.online).toBe(false);
    await a
      .post(`/api/chatbot/hoi-thoai/${id}/lien-he`)
      .send({ hoTen: "Khách demo", lienHe: "guest@example.test" })
      .expect(200);
    const queued = await a.get(`/api/chatbot/hoi-thoai/${id}`).expect(200);
    expect(queued.body.hasContact).toBe(true);
    expect(
      queued.body.messages.some((m: { text: string }) =>
        m.text.includes("guest@example.test"),
      ),
    ).toBe(false);
    await signIn(staff, "nhanvien@vnwatch.vn", "NhanVien@123").expect(200);
    await staff.post("/api/admin/hoi-thoai/heartbeat").send({}).expect(200);
    await staff
      .post(`/api/admin/hoi-thoai/${id}/tin-nhan`)
      .send({ action: "reply", noiDung: "Nhân viên đã tiếp nhận yêu cầu." })
      .expect(200);
    const updated = await a.get(`/api/chatbot/hoi-thoai/${id}`).expect(200);
    expect(updated.body.current.TrangThai).toBe(CHAT.staff);
    expect(updated.body.messages.at(-1).text).toContain("tiếp nhận");
  });
  it("UC2: ngân sách trên 30 triệu thay tìm kiếm Casio và gợi ý có dữ liệu thật", async () => {
    const guest = agent().set("X-Forwarded-For", "192.0.2.25");
    const { MaHoiThoai } = (
      await guest.post("/api/chatbot/hoi-thoai").send({}).expect(200)
    ).body;
    const ask = async (noiDung: string) =>
      (
        await guest
          .post(`/api/chatbot/hoi-thoai/${MaHoiThoai}/tin-nhan`)
          .send({ noiDung, clientMsgId: randomUUID() })
          .expect(200)
      ).body.messages.at(-1);
    const casio = await ask("Gợi ý Casio quartz dưới 3 triệu");
    expect(casio.products).toContain("CS-001");
    expect(casio.reasons["CS-001"]).toMatch(/Quartz.*38 mm/);
    const impossible = await ask("Casio trên 30 triệu");
    expect(impossible.text).toContain("Chưa có mẫu");
    expect(impossible.products).toBeUndefined();
    expect((await ask("Đồng ý")).text).toContain("tiêu chí mới");
    const higher = await ask("cho tôi các mẫu đồng hồ trên 30 triệu");
    expect(higher.text).toContain("trên 30.000.000 đ");
    expect(higher.products.length).toBeGreaterThan(0);
    const rows = await db.sanpham.findMany({
      where: { MaSP: { in: higher.products } },
    });
    expect(rows.length).toBe(higher.products.length);
    for (const product of rows) {
      expect(Number(product.GiaBan)).toBeGreaterThan(30_000_000);
      expect(product.SoLuongTon).toBeGreaterThan(0);
      expect(higher.reasons[product.MaSP]).toBeTruthy();
    }
    const first = await ask("Mẫu đầu tiên dùng dây gì?");
    expect(first.products).toEqual([higher.products[0]]);
    expect((await ask("bla abc xyz")).handoff).toBeFalsy();
    expect((await ask("zzz uvw")).handoff).toBe(true);
    expect((await ask("Để sau")).handoff).toBeUndefined();
    const straps = await ask("Tôi muốn mua dây đồng hồ");
    expect(straps.text).toContain("dây đeo còn hàng");
    expect(straps.text).not.toContain("30.000.000");
    expect(straps.products.length).toBeGreaterThan(0);
    const accessories = await db.sanpham.findMany({
      where: { MaSP: { in: straps.products } },
      include: { danhmuc: true },
    });
    expect(
      accessories.every((row) => row.danhmuc.TenDM === "Dây đeo đồng hồ"),
    ).toBe(true);
    const unverified = await ask("Dây rộng 20 mm cho Casio");
    expect(unverified.products).toBeUndefined();
    expect(unverified.handoff).toBe(true);
    await ask("Đồng ý");
    const handoff = await guest
      .get(`/api/chatbot/hoi-thoai/${MaHoiThoai}`)
      .expect(200);
    expect(handoff.body.current.TrangThai).toBe(CHAT.waiting);

    const fresh = (
      await guest.post("/api/chatbot/hoi-thoai").send({}).expect(200)
    ).body;
    expect(fresh.MaHoiThoai).not.toBe(MaHoiThoai);
    await guest.get(`/api/chatbot/hoi-thoai/${MaHoiThoai}`).expect(404);
    const clean = await guest
      .get(`/api/chatbot/hoi-thoai/${fresh.MaHoiThoai}`)
      .expect(200);
    expect(clean.body.messages).toEqual([]);
    expect(clean.body.current.TrangThai).toBe(CHAT.bot);
    expect(await db.tinnhan.count({ where: { MaHoiThoai } })).toBeGreaterThan(
      0,
    );
  });
  it("UC2: lịch sử chỉ liệt kê hội thoại của tài khoản và đọc được tin nhắn cũ", async () => {
    const owner = agent().set("X-Forwarded-For", "192.0.2.26");
    const other = agent().set("X-Forwarded-For", "192.0.2.27");
    const user = await newUser(owner);
    const second = await newUser(other);
    const { MaTK } = (await signIn(owner, user.email, user.matKhau).expect(200))
      .body;
    const otherId = (
      await signIn(other, second.email, second.matKhau).expect(200)
    ).body.MaTK;
    const path = "/api/chatbot/hoi-thoai";
    await agent().get(path).expect(401);
    expect((await owner.get(path).expect(200)).body.data).toEqual([]);
    const ids = Array.from({ length: 21 }, () => randomUUID());
    const last = ids.at(-1)!;
    const foreign = randomUUID();
    await db.hoithoai.createMany({
      data: [
        ...ids.map((MaHoiThoai, index) => ({
          MaHoiThoai,
          MaTK,
          TieuDe: `Đoạn ${index + 1}`,
          NgayCapNhat: new Date(Date.now() - (21 - index) * 1000),
        })),
        { MaHoiThoai: randomUUID(), MaTK },
        { MaHoiThoai: foreign, MaTK: otherId, TieuDe: "Hội thoại riêng" },
      ],
    });
    await db.tinnhan.createMany({
      data: [
        ...ids.map((MaHoiThoai) => ({
          MaHoiThoai,
          NguoiGui: "KhachHang",
          NoiDung: "Tin đầu tiên",
        })),
        ...Array.from({ length: 60 }, (_, index) => ({
          MaHoiThoai: last,
          NguoiGui: "KhachHang",
          NoiDung: `Tin tiếp theo ${index + 1}`,
        })),
        {
          MaHoiThoai: last,
          NguoiGui: "KhachHang",
          YDinh: "de_lai_lien_he",
          NoiDung: "Thông tin liên hệ riêng",
        },
        { MaHoiThoai: foreign, NguoiGui: "KhachHang", NoiDung: "Tin riêng" },
      ],
    });
    const first = (await owner.get(path).expect(200)).body;
    expect(
      first.data.map((row: { MaHoiThoai: string }) => row.MaHoiThoai),
    ).toEqual(ids.slice(1).reverse());
    expect(first.hasMore).toBe(true);
    expect(
      (await owner.get(path).query({ trang: 2 }).expect(200)).body,
    ).toMatchObject({
      data: [{ MaHoiThoai: ids[0] }],
      hasMore: false,
    });
    expect((await other.get(path).expect(200)).body).toMatchObject({
      data: [{ MaHoiThoai: foreign }],
      hasMore: false,
    });
    await other.get(`${path}/${last}`).expect(404);
    await other.get(`${path}/${last}`).query({ before: 100 }).expect(404);
    const recent = (await owner.get(`${path}/${last}`).expect(200)).body;
    expect(recent.messages).toHaveLength(60);
    expect(recent.hasOlder).toBe(true);
    expect(recent.messages[59].text).toBe("Tin tiếp theo 60");
    const older = (
      await owner
        .get(`${path}/${last}`)
        .query({ before: recent.messages[0].id })
        .expect(200)
    ).body;
    expect(older.messages).toMatchObject([{ text: "Tin đầu tiên" }]);
    expect(older.hasOlder).toBe(false);
    await owner.get(`${path}/${last}`).query({ before: 0 }).expect(422);
  });
  it("Đăng nhập, OAuth mock, quản trị, đối soát hoàn tiền và xuất báo cáo", async () => {
    const a = agent(),
      guest = agent(),
      staff = agent();
    const u = await newUser(a);
    for (let i = 0; i < 4; i++)
      await signIn(a, u.email, "Sai@1234").expect(401);
    await signIn(a, u.email, "Sai@1234").expect(423);
    await signIn(a, u.email, u.matKhau).expect(423);
    await db.taikhoan.update({
      where: { Email: u.email },
      data: { KhoaDen: new Date(Date.now() - 10) },
    });
    const session = await signIn(a, u.email, u.matKhau).expect(200);
    const customerCookie = session.headers["set-cookie"][0].split(";")[0];
    await a.get("/api/admin/dashboard").expect(403);
    const locked = await signIn(guest, "khoa@vnwatch.vn").expect(403);
    expect(locked.body.message).toBe(M.TAI_KHOAN_BI_KHOA);
    const email = `oauth-${randomUUID().slice(0, 8)}@vnwatch.test`;
    const profile = { hoTen: "Khách OAuth", email };
    const o = (
      await guest.post("/api/auth/oauth/google/mock").send(profile).expect(200)
    ).body;
    expect(o.VaiTro).toBe(ROLE.customer);
    expect(
      (
        await guest
          .post("/api/auth/oauth/google/mock")
          .send(profile)
          .expect(200)
      ).body.MaTK,
    ).toBe(o.MaTK);
    await guest
      .post("/api/auth/oauth/google/mock")
      .send({ ...profile, email: "admin@vnwatch.vn" })
      .expect(409);
    await signIn(staff, "nhanvien@vnwatch.vn", "NhanVien@123").expect(200);
    await staff.get("/api/admin/khach-hang").expect(403);
    await staff.get("/api/admin/don-hang").expect(200);
    await signIn(a, "admin@vnwatch.vn", "Admin@123").expect(200);
    await a.delete("/api/admin/danh-muc/1").expect(409);
    await a
      .post("/api/admin/danh-muc")
      .send({ TenDM: "Đồng hồ Nam", MaDMCha: null, ThuTuHienThi: 0 })
      .expect(422);
    const customer = await db.taikhoan.findUniqueOrThrow({
      where: { Email: u.email },
    });
    await a
      .patch(`/api/admin/khach-hang/${customer.MaTK}`)
      .send({ TrangThai: ACCOUNT.blocked })
      .expect(200);
    expect(
      (
        await request(app)
          .get("/api/auth/me")
          .set("Cookie", customerCookie)
          .expect(200)
      ).body,
    ).toBe(null);
    await a
      .patch(`/api/admin/khach-hang/${customer.MaTK}`)
      .send({ TrangThai: ACCOUNT.active })
      .expect(200);
    const statusUrl = "/api/admin/don-hang/DHSEED0002/trang-thai";
    const before = (
      await db.sanpham.findUniqueOrThrow({ where: { MaSP: "OR-001" } })
    ).SoLuongTon;
    const cancelled = (
      await a.patch(statusUrl).send({ trangThai: ORDER[5] }).expect(200)
    ).body;
    expect(cancelled.thanhtoan[0].TrangThai).toBe(PAYMENT.refund);
    await a.patch(statusUrl).send({ trangThai: ORDER[5] }).expect(200);
    expect(
      (await db.sanpham.findUniqueOrThrow({ where: { MaSP: "OR-001" } }))
        .SoLuongTon,
    ).toBe(before + 1);
    await a
      .get("/api/admin/don-hang/DHSEED0003/hoa-don")
      .expect("Content-Type", /pdf/)
      .expect(200);
    await a
      .get("/api/admin/dashboard/xuat?format=xlsx")
      .expect("Content-Type", /spreadsheet/)
      .expect(200);
    await a
      .get("/api/admin/dashboard/xuat?format=pdf")
      .expect("Content-Type", /pdf/)
      .expect(200);
  });
});
