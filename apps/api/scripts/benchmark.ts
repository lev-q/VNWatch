import { performance } from "node:perf_hooks";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createHash, randomUUID } from "node:crypto";
import { env } from "../src/config";
import { db } from "../src/db";
import { makeApp } from "../src/app";

const target = new URL(env.DATABASE_URL);
if (
  target.pathname !== "/vnwatch_test" ||
  !["127.0.0.1", "localhost", "db"].includes(target.hostname)
)
  throw new Error("Đo tải cần cơ sở dữ liệu vnwatch_test cục bộ đã seed.");
const server = makeApp().listen(0, "127.0.0.1");
const http = request(server);
const files: {
  route: string;
  requests: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
}[] = [];
async function measure(
  label: string,
  tasks: (() => PromiseLike<{ status: number }>)[],
) {
  const values = (
    await Promise.all(
      tasks.map(async (task) => {
        const start = performance.now();
        const { status } = await task();
        if (status !== 200 && status !== 201)
          throw new Error(`${label}: HTTP ${status}`);
        return performance.now() - start;
      }),
    )
  ).sort((a, b) => a - b);
  const at = (quantile: number) =>
    Math.round(values[Math.ceil(values.length * quantile) - 1]);
  files.push({
    route: label,
    requests: tasks.length,
    p50Ms: at(0.5),
    p95Ms: at(0.95),
    maxMs: at(1),
  });
}
try {
  const source = await db.sanpham.findUniqueOrThrow({
    where: { MaSP: "SK-001" },
  });
  const total = await db.sanpham.count();
  if (total < 100)
    await db.sanpham.createMany({
      data: Array.from({ length: 100 - total }, (_, n) => ({
        MaSP: `BENCH-${String(n + 1).padStart(3, "0")}`,
        TenSP: `Seiko kiểm thử tải ${n + 1}`,
        ThuongHieu: source.ThuongHieu,
        MaDM: source.MaDM,
        GiaGoc: source.GiaGoc,
        GiaBan: source.GiaBan,
        SoLuongTon: 5,
        KieuMay: source.KieuMay,
        TrangThai: source.TrangThai,
      })),
    });
  await measure(
    "Danh mục",
    Array.from({ length: 20 }, () => () => http.get("/api/san-pham")),
  );
  await measure(
    "Tìm từ khóa",
    Array.from({ length: 20 }, () => () => http.get("/api/tim-kiem?q=Seiko")),
  );
  const product = await db.sanpham.findUniqueOrThrow({
    where: { MaSP: "CS-001" },
  });
  if (product.SoLuongTon < 20)
    throw new Error("Cần seed mới để chạy bài đo đặt 20 đơn.");
  const profiles = [];
  for (let i = 0; i < 20; i++) {
    const user = await db.taikhoan.create({
      data: {
        HoTen: "Khách đo tải",
        Email: `load-${randomUUID()}@vnwatch.test`,
      },
    });
    await db.giohang.create({
      data: { MaTK: user.MaTK, MaSP: product.MaSP, SoLuong: 1 },
    });
    const token = jwt.sign(
      {
        sub: String(user.MaTK),
        proof: createHash("sha256").update("oauth").digest("hex"),
        purpose: "account",
      },
      env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: "5m" },
    );
    profiles.push(token);
  }
  await measure(
    "Đặt COD",
    profiles.map(
      (token) => () =>
        http
          .post("/api/dat-hang")
          .set("Cookie", `vnwatch_session=${token}`)
          .set("Idempotency-Key", randomUUID())
          .send({
            hoTen: "Khách đo tải",
            soDienThoai: "0987654321",
            diaChi: "298 Cầu Diễn, Hà Nội",
            phuongThuc: "COD",
          }),
    ),
  );
  console.log(JSON.stringify(files, null, 2));
} finally {
  server.close();
  await db.$disconnect();
}
