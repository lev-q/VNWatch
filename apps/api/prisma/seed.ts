import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { parse } from "csv-parse/sync";
import {
  ACCOUNT,
  ROLE,
  ORDER,
  PAYMENT,
  COUPON,
  WARRANTY,
  CHAT,
  SENDER,
  INTENT,
  CHAT_MODE,
} from "@vnwatch/shared";
import { db, transaction } from "../src/db";
import { root, storage } from "../src/config";
import { featureExtractor, optimizeImage } from "../src/services/visual";
import { watchArt } from "./watch-art";
import { themMaGiamGiaMau } from "./sample-coupons";

const now = new Date();
const day = (n: number) => new Date(+now + n * 86400_000);
const onlyImages = process.argv.includes("--images");
const csv = await readFile(
  join(root, "seed-assets/products.csv"),
  "utf8",
).catch(() => readFile(join(root, "seed-assets/products.sample.csv"), "utf8"));
const rows = parse(csv, {
  columns: true,
  skip_empty_lines: true,
  bom: true,
}) as Record<string, string>[];
const accounts = [
  [
    "admin@vnwatch.vn",
    "Quản trị VNWatch",
    "Admin@123",
    ROLE.admin,
    null,
    null,
    0,
    ACCOUNT.active,
  ],
  [
    "nhanvien@vnwatch.vn",
    "Nhân viên tư vấn",
    "NhanVien@123",
    ROLE.staff,
    null,
    null,
    0,
    ACCOUNT.active,
  ],
  [
    "khach1@vnwatch.vn",
    "Nguyễn Minh Anh",
    "Khach@123",
    ROLE.customer,
    "0912345678",
    "298 Cầu Diễn, Hà Nội",
    12000000,
    ACCOUNT.active,
  ],
  [
    "khach2@vnwatch.vn",
    "Trần Hoàng Nam",
    "Khach@123",
    ROLE.customer,
    "0987654321",
    null,
    0,
    ACCOUNT.active,
  ],
  [
    "khoa@vnwatch.vn",
    "Tài khoản kiểm thử",
    "Khach@123",
    ROLE.customer,
    "0901234567",
    null,
    0,
    ACCOUNT.blocked,
  ],
] as const;
const categories = [
  "Đồng hồ Nam",
  "Đồng hồ Nữ",
  "Đồng hồ Cặp đôi",
  "Đồng hồ Thông minh",
  "Đồng hồ Nam > Automatic",
  "Đồng hồ Nam > Quartz",
];
try {
  const assets = await Promise.all(
    rows.map(async (row) => {
      if (!/^[A-Za-z0-9-]{3,20}$/.test(row.MaSP))
        throw new Error("MaSP seed không hợp lệ.");
      const dir = join(storage, "uploads/products", row.MaSP);
      await mkdir(dir, { recursive: true });
      return Promise.all(
        Array.from({ length: 5 }, async (_, i) => {
          const source = await readFile(
            join(root, "seed-assets/products", row.MaSP, `${i + 1}.jpg`),
          ).catch(() => null);
          const bytes = source
            ? await optimizeImage(source)
            : await sharp(
                Buffer.from(
                  watchArt(
                    row.MauMatSo,
                    row.MauVo,
                    row.MauDay,
                    row.ThuongHieu,
                    i,
                  ),
                ),
              )
                .webp({ quality: 88 })
                .toBuffer();
          const name = `${i + 1}.webp`;
          await writeFile(join(dir, name), bytes);
          return {
            DuongDan: `/uploads/products/${row.MaSP}/${name}`,
            ThuTu: i + 1,
            DacTrungAnh: await featureExtractor.tinhDacTrungAnh(bytes),
          };
        }),
      );
    }),
  );
  if (onlyImages) {
    for (const [index, row] of rows.entries()) {
      for (const image of assets[index]) {
        await db.hinhanhsanpham.updateMany({
          where: { MaSP: row.MaSP, DuongDan: image.DuongDan },
          data: { DacTrungAnh: image.DacTrungAnh },
        });
      }
    }
    console.log("Ảnh và đặc trưng đã được cập nhật.");
  } else {
    const hashes = await Promise.all(
      accounts.map((a) => bcrypt.hash(a[2], 10)),
    );
    await transaction(async (tx) => {
      const users: {
        MaTK: number;
        HoTen: string;
        SoDienThoai: string | null;
        DiaChiMacDinh: string | null;
      }[] = [];
      for (const [
        i,
        [
          Email,
          HoTen,
          ,
          VaiTro,
          SoDienThoai,
          DiaChiMacDinh,
          TongChiTieu,
          TrangThai,
        ],
      ] of accounts.entries()) {
        const row = await tx.taikhoan.upsert({
          where: { Email },
          update: {},
          create: {
            Email,
            HoTen,
            VaiTro,
            SoDienThoai,
            DiaChiMacDinh,
            TongChiTieu,
            TrangThai,
            MatKhauHash: hashes[i],
            NhomKhachHang: TongChiTieu ? "Bạc" : "Thường",
          },
        });
        users.push(row);
      }
      for (const [i, path] of categories.entries()) {
        const TenDM = path.split(" > ").at(-1)!;
        await tx.danhmuc.upsert({
          where: { MaDM: i + 1 },
          update: {},
          create: {
            MaDM: i + 1,
            TenDM,
            MaDMCha: i > 3 ? 1 : null,
            ThuTuHienThi: i + 1,
          },
        });
      }
      for (const [i, p] of rows.entries()) {
        const { MaSP, TenSP, ThuongHieu, KieuMay, ChatLieuDay, TrangThai } = p;
        const MaDM = categories.indexOf(p.DanhMuc) + 1;
        if (MaDM === 0) throw new Error(`Danh mục không hợp lệ của ${MaSP}`);
        const exists = await tx.sanpham.findUnique({
          where: { MaSP },
          select: { MaSP: true },
        });
        if (!exists)
          await tx.sanpham.create({
            data: {
              MaSP,
              TenSP,
              ThuongHieu,
              KieuMay,
              ChatLieuDay,
              TrangThai,
              MaDM,
              GiaGoc: Number(p.GiaGoc),
              GiaBan: Number(p.GiaBan),
              SoLuongTon: Number(p.SoLuongTon),
              HinhAnh: assets[i][0].DuongDan,
              ThongSoChiTiet: {
                maSanPham: MaSP,
                boMay: p.BoMay,
                xuatXu: p.XuatXu,
                duongKinhMat: p.DuongKinhMat,
                chatLieuVo: p.ChatLieuVo,
                matKinh: p.MatKinh,
                chatLieuDay: ChatLieuDay,
                mucChongNuoc: p.MucChongNuoc,
                thoiHanBaoHanh: p.BaoHanh,
                gioiTinh: p.GioiTinh,
              },
              hinhanhsanpham: { create: assets[i] },
            },
          });
      }
      for (const [
        MaCode,
        LoaiGiam,
        GiaTriGiam,
        GiaTriToiThieu,
        SoLuotToiDa,
        SoLuotDaDung,
        TrangThai,
        until,
      ] of [
        ["VNWATCH10", COUPON.percent, 10, 1000000, 100, 0, COUPON.active, 180],
        ["GIAM500K", COUPON.amount, 500000, 5000000, 50, 0, COUPON.active, 180],
        ["HETHAN", COUPON.percent, 15, 0, 100, 0, COUPON.active, -1],
        ["HETLUOT", COUPON.amount, 100000, 0, 5, 5, COUPON.active, 180],
        ["NGUNGDUNG", COUPON.percent, 5, 0, 100, 0, COUPON.inactive, 180],
      ] as const) {
        await tx.magiamgia.upsert({
          where: { MaCode },
          update: {},
          create: {
            MaCode,
            LoaiGiam,
            GiaTriGiam,
            GiaTriToiThieu,
            NgayBatDau: day(-30),
            NgayHetHan: day(until),
            SoLuotToiDa,
            SoLuotDaDung,
            TrangThai,
          },
        });
      }
      await themMaGiamGiaMau(tx);
      const seeds = [
        [2, 0, "COD", PAYMENT.unpaid, ["SK-001"], -2],
        [2, 0, "VIETQR", PAYMENT.paid, ["OR-001"], -3],
        [3, 1, "VNPAY", PAYMENT.paid, ["CZ-001"], -4],
        [2, 3, "COD", PAYMENT.unpaid, ["TS-001"], -5],
        [
          2,
          4,
          "COD",
          PAYMENT.paid,
          ["CS-001", "SK-001", "OR-002", "CZ-001"],
          -32,
        ],
        [3, 5, "VIETQR", PAYMENT.refund, ["CZ-002"], -7],
        [
          2,
          4,
          "COD",
          PAYMENT.paid,
          ["OR-001", "CS-001", "SK-001", "OR-002"],
          -790,
        ],
      ] as const;
      for (const [
        i,
        [account, status, PhuongThuc, pay, lines, days],
      ] of seeds.entries()) {
        const MaDH = `DHSEED000${i + 1}`;
        if (await tx.donhang.findUnique({ where: { MaDH } })) continue;
        const u = users[account];
        const products = await tx.sanpham.findMany({
          where: { MaSP: { in: [...lines] } },
        });
        if (products.length !== lines.length)
          throw new Error("Dữ liệu mẫu cần đủ mã sản phẩm trong đơn seed.");
        const TamTinh = products.reduce((sum, p) => sum + Number(p.GiaBan), 0);
        const MaCode = i === 1 ? "VNWATCH10" : null;
        const TienGiam = MaCode ? Math.floor(TamTinh / 10) : 0;
        const NgayDat = day(days);
        const TongThanhToan = TamTinh - TienGiam;
        await tx.donhang.create({
          data: {
            MaDH,
            MaTK: u.MaTK,
            HoTenNhan: u.HoTen,
            SoDienThoaiNhan: u.SoDienThoai!,
            DiaChiNhan: u.DiaChiMacDinh ?? "Cầu Giấy, Hà Nội",
            MaCode,
            TamTinh,
            TienGiam,
            TongThanhToan,
            TrangThai: ORDER[status],
            NgayDat,
            thanhtoan: {
              create: {
                PhuongThuc,
                TrangThai: pay,
                SoTien: TongThanhToan,
                ThoiGianThanhToan: pay === PAYMENT.unpaid ? null : NgayDat,
                NgayTao: NgayDat,
              },
            },
            lichsudonhang: {
              create: (status === 5
                ? [0, 5]
                : Array.from({ length: status + 1 }, (_, n) => n)
              ).map((n, j) => ({
                TrangThaiMoi: ORDER[n],
                TrangThaiCu: j ? ORDER[n === 5 ? 0 : n - 1] : null,
                MaTKXuLy: j ? users[1].MaTK : null,
                ThoiGian: new Date(+NgayDat + j * 1800_000),
              })),
            },
            chitietdonhang: {
              create: products.map((p) => ({
                MaSP: p.MaSP,
                SoLuong: 1,
                DonGia: p.GiaBan,
                ThanhTien: p.GiaBan,
              })),
            },
          },
        });
        if (status !== 5)
          await tx.sanpham.updateMany({
            where: { MaSP: { in: [...lines] } },
            data: { SoLuongTon: { decrement: 1 } },
          });
        if (MaCode)
          await tx.magiamgia.update({
            where: { MaCode },
            data: { SoLuotDaDung: { increment: 1 } },
          });
        if (status === 4) {
          for (const [j, p] of products.entries()) {
            const repair = i === 4 && j === 2;
            await tx.baohanh.create({
              data: {
                MaDH,
                MaSP: p.MaSP,
                MaPhieu: `BH${String(NgayDat.getUTCFullYear()).slice(2)}${String(NgayDat.getUTCMonth() + 1).padStart(2, "0")}${String(NgayDat.getUTCDate()).padStart(2, "0")}S00${j}`,
                NgayBatDau: NgayDat,
                NgayHetHan: i === 6 ? day(-60) : day(700),
                TrangThai:
                  i === 6
                    ? WARRANTY.expired
                    : repair
                      ? WARRANTY.repair
                      : WARRANTY.valid,
                GhiChu: repair ? "Đang kiểm tra bộ máy." : null,
              },
            });
            await tx.danhgiasanpham.create({
              data: {
                MaTK: u.MaTK,
                MaSP: p.MaSP,
                SoSao: 4 + (j % 2),
                NoiDung: "Đồng hồ vừa tay, thông tin sản phẩm rõ ràng.",
                NgayDanhGia: NgayDat,
              },
            });
          }
        }
      }
      if (
        !(await tx.hoithoai.findFirst({
          where: { TieuDe: "Hội thoại mẫu VNWatch" },
        }))
      ) {
        await tx.hoithoai.create({
          data: {
            MaHoiThoai: randomUUID(),
            MaTK: users[2].MaTK,
            TieuDe: "Hội thoại mẫu VNWatch",
            TrangThai: CHAT.waiting,
            tinnhan: {
              create: [
                {
                  NguoiGui: SENDER.customer,
                  NoiDung: "Tôi cần tư vấn chọn đồng hồ.",
                  YDinh: INTENT.product,
                },
                {
                  NguoiGui: SENDER.bot,
                  NoiDung:
                    "Bạn muốn chọn đồng hồ với ngân sách khoảng bao nhiêu?",
                  YDinh: INTENT.product,
                  CheDo: CHAT_MODE.ai,
                  TenMoHinh: "mock",
                },
              ],
            },
          },
        });
      }
    });
    const amount = await db.sanpham.count();
    console.log(
      `VNWatch sẵn sàng: ${amount} sản phẩm; dữ liệu mẫu hiện có được giữ nguyên.`,
    );
  }
} finally {
  await db.$disconnect();
}
