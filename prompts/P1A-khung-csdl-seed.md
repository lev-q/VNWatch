# Prompt 1A – Khung dự án, cơ sở dữ liệu 14 bảng, dữ liệu mẫu

Bạn là kiến trúc sư full-stack. Hãy dựng **từ đầu** khung dự án **VNWatch** trong thư mục hiện tại (đã có `AGENTS.md`, `docs/`, `seed-assets/`). Đọc trước: `AGENTS.md`, `docs/decisions.md`, `docs/00-tong-quan.md`, `docs/database/schema.sql`, `docs/database/enums.md`, `docs/database/seed-spec.md`.

## Việc cần làm
1. **Monorepo pnpm** đúng QĐ-01: `apps/api`, `apps/web`, `packages/shared`. TypeScript strict, ESLint + Prettier, `.editorconfig`, `.gitignore`, `.env.example`.
2. **Hạ tầng CSDL:** `docker-compose.yml` (MySQL 8, utf8mb4, volume), script `pnpm db:up`. Prisma schema **khớp 100%** `schema.sql` (14 bảng, tên cột nguyên văn, kiểu DECIMAL/JSON/DATETIME, khóa chính/ngoại, chỉ mục). Migration đầu tiên + `pnpm db:reset` (xóa → migrate → seed).
3. **Lớp Entity** trong `apps/api/src/entity/` – mỗi bảng một lớp bọc Prisma, đặt sẵn **đúng tên hàm VOPC** của 5 UC làm khung (thân hàm có thể `throw new Error('Chưa cài đặt – Prompt 2-UCx')`): xem bảng "Các lớp" trong `docs/usecases/*.md`. Chưa viết Controller/Boundary của các UC (để Giai đoạn 2).
4. **`packages/shared`:** `constants.ts` (mọi giá trị ở `enums.md`), `messages.ts` (`docs/thong-bao-nguyen-van.md`), `format.ts` (`formatVND`, `formatDate` dd/mm/YYYY), `validators.ts` (SĐT VN, email, MaSP, MaDH).
5. **API tối thiểu:** Express, `GET /api/health` (kiểm tra kết nối DB), middleware lỗi chuẩn `{code,message,errors}`, CORS, helmet, logger, nạp `.env` bằng Zod. Dịch vụ phụ trợ dạng khung có giao diện rõ: `EventLogger`, `AuditLogger`, `Mailer` (ghi tệp vào `storage/`), theo QĐ-02, QĐ-11, QĐ-14.
6. **Web tối thiểu:** Vite + React + TS + Tailwind (token màu ở `00-tong-quan.md` mục 5), React Router với các route trống có `<h1>`, layout có Header/Footer sơ khởi. Chưa làm giao diện chi tiết (Prompt 1B).
7. **Seed (`apps/api/prisma/seed.ts`) theo `docs/database/seed-spec.md`:** tài khoản, 6 danh mục, 12 sản phẩm từ `seed-assets/products.csv` hoặc `products.sample.csv`, ≥ 5 ảnh/sản phẩm, mã giảm giá, 7 đơn mẫu + chi tiết + thanh toán + lịch sử + bảo hành + đánh giá, hội thoại mẫu. Tồn kho phải khớp công thức trong seed-spec.
   - **Trình sinh ảnh minh họa** (`pnpm seed:images`): với sản phẩm thiếu ảnh, vẽ SVG đồng hồ (mặt số `MauMatSo`, vỏ `MauVo`, dây `MauDay`, 5 biến thể góc/kích thước/độ sáng) → PNG/JPG bằng `sharp` < 500 KB vào `apps/api/storage/uploads/products/<MaSP>/`. Phục vụ tĩnh qua `/uploads/...`.
   - Cột `DacTrungAnh` để `NULL` ở bước này (Prompt UC1 sẽ tính). Ghi chú điều đó vào PROGRESS.
8. **Tài liệu chạy:** `README.md` gốc (cài đặt từng bước, biến môi trường, lệnh chuẩn trong AGENTS.md) và `docs/PROGRESS.md` cập nhật.

## Ràng buộc
- Không thêm bảng nào ngoài 14 bảng. Không để lộ `MatKhauHash`. Mật khẩu seed băm bằng bcrypt.
- Không dùng dịch vụ ngoài cần khóa.

## Tiêu chí hoàn thành (tự kiểm tra rồi mới báo xong)
- [ ] `pnpm install && pnpm db:up && pnpm db:reset` chạy sạch từ máy trắng.
- [ ] `pnpm dev` → web `http://localhost:5173` và `GET /api/health` trả `ok` + `db: connected`.
- [ ] `SHOW TABLES` có đúng 14 bảng; script `pnpm db:verify` so cột thực tế với `schema.sql` và báo khớp.
- [ ] Seed đúng số lượng: 5 tài khoản, 6 danh mục, 12 sản phẩm (mỗi cái ≥ 5 ảnh), 5 mã giảm giá, 7 đơn; kiểm tra bằng truy vấn: tồn kho = tồn ban đầu − SL đơn không `Hủy`.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test` (ít nhất test định dạng tiền/ngày, validator SĐT, seed) đều xanh.
