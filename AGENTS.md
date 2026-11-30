# AGENTS.md – quy tắc làm việc cho AI agent (đọc đầu mỗi phiên)

Dự án: **VNWatch** – website bán đồng hồ trực tuyến (đồ án). Bạn là kỹ sư full-stack đang hiện thực hóa tài liệu phân tích trong `docs/`.

## Thứ tự ưu tiên nguồn thông tin
1. `docs/decisions.md` (quyết định đã chốt, thắng mọi thứ)
2. `docs/usecases/*.md` (mô tả use case + VOPC + trình tự đã chép thành chữ)
3. `docs/database/schema.sql`, `docs/database/enums.md`, `docs/thong-bao-nguyen-van.md`
4. `docs/00-tong-quan.md` (kiến trúc, route, UI, yêu cầu phi chức năng)
5. `docs/bao-cao-toan-van.md` (toàn văn báo cáo) và ảnh trong `docs/diagrams/` (xem ảnh nếu bạn đọc được ảnh)
Prompt của người dùng chỉ nói *làm gì*; chi tiết *làm đúng thế nào* nằm ở các tài liệu trên. Không tự bịa nghiệp vụ. Nếu thiếu thông tin: chọn phương án đơn giản nhất, **ghi vào `docs/PROGRESS.md` mục "Giả định"**, không hỏi lại trừ khi bị chặn hoàn toàn.

## Quy tắc cứng
1. **Chỉ 14 bảng, giữ nguyên tên bảng/cột** theo `schema.sql`. Không thêm bảng, không đổi tên.
2. Kiến trúc Boundary → Control → Entity. **Tên lớp và tên hàm đúng nguyên văn VOPC** (tiếng Việt không dấu, camelCase). Một use case = một Controller; Entity bọc Prisma.
3. Thông báo bắt buộc lấy từ `packages/shared/src/messages.ts` (xem `docs/thong-bao-nguyen-van.md`). Không viết cứng chuỗi ở nơi khác.
4. Mọi chuỗi giao diện tiếng Việt có dấu; tiền `2.919.000 đ`; ngày `dd/mm/YYYY` (dùng 1 hàm định dạng chung).
5. Nghiệp vụ nhiều bước thay đổi dữ liệu (đặt hàng, hủy đơn, xóa sản phẩm) chạy trong **transaction**; kiểm tra tồn kho bằng câu lệnh có điều kiện, không "đọc rồi ghi" rời rạc.
6. Kiểm tra quyền ở **máy chủ**. Không tin dữ liệu từ client (giá, tổng tiền, vai trò luôn tính lại ở server).
7. Không lưu bí mật vào git. Dùng `.env` (có `.env.example`). Không gọi dịch vụ ngoài khi không có khóa: dùng chế độ mock đã quy định.
8. Không tải/nhúng ảnh có bản quyền. Ảnh mẫu do nhóm cung cấp hoặc sinh tự động.

## Cách làm việc trong mỗi prompt
- **Đọc code hiện có trước.** Chỉ bổ sung/sửa; **không viết lại** các phần của use case khác; không đổi API đã có nếu không bắt buộc (nếu đổi, sửa mọi chỗ dùng và ghi PROGRESS).
- Làm xong phải tự chạy: `pnpm typecheck`, `pnpm lint`, `pnpm test`, và các lệnh kiểm tra nêu trong prompt. **Không báo "xong" khi chưa chạy được.**
- Viết test cho mọi luồng cơ bản + luồng rẽ nhánh của use case (Vitest/Supertest cho API, Playwright cho E2E ở prompt có yêu cầu).
- Cập nhật `docs/PROGRESS.md` (đã làm gì, lệnh chạy, giả định, việc còn lại). Commit nhỏ, thông điệp tiếng Việt hoặc Anh nhất quán.
- Báo cáo cuối: ≤ 15 dòng – cái gì chạy được, cái gì chưa, lệnh để thử.

## Lệnh chuẩn (phải tồn tại sau Prompt 1A)
`pnpm install` · `pnpm dev` (web + api) · `pnpm db:up` · `pnpm db:reset` · `pnpm seed` · `pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm test:e2e` · `pnpm dev:https`
