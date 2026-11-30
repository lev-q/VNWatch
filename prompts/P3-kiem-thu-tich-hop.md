# Prompt 3 – Kiểm thử tích hợp, báo cáo kiểm thử (Chương 4) và tài khoản demo

Đã xong toàn bộ 1A–1D và 2-UC1…UC5. Đọc: `AGENTS.md`, `docs/usecases/*.md`, `docs/00-tong-quan.md` mục 6 (yêu cầu phi chức năng), `docs/database/seed-spec.md`. Lưu ý: báo cáo gốc **chưa có Chương 3 và 4** – nhiệm vụ này tạo tài liệu để nhóm đưa vào Chương 4 (QĐ-16). Thư mục kết quả: `docs/testing/`.

## 1. Kế hoạch & testcase (`docs/testing/ke-hoach-kiem-thu.md`, `test-cases.md`)
- Phạm vi, môi trường, dữ liệu, công cụ, tiêu chí đạt/không đạt.
- Bảng testcase **mã `TC-UCx-nn`**: Use case · Mục tiêu · Điều kiện · Các bước · Kết quả mong đợi · Kết quả thực tế · Đạt/Không đạt · Liên kết tới test tự động. Phải **phủ 100%** luồng cơ bản và mọi luồng rẽ nhánh của 5 UC (UC1: 3 rẽ nhánh; UC2: 6; UC3: 4; UC4: 5; UC5: 3) + đăng nhập/khóa 5 lần + phân quyền + tra cứu đơn/bảo hành + quản lý đơn/khách/danh mục + dashboard.

## 2. Kiểm thử tự động
- **Chạy lại toàn bộ** `pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e`, sửa mọi lỗi tìm thấy (nếu lỗi do thiết kế sai khác tài liệu thì sửa code theo tài liệu).
- **E2E liên thông** (Playwright, 1 kịch bản dài, `e2e/tich-hop.spec.ts`) theo đúng thứ tự, kiểm tra DB sau từng bước:
  1. Tìm từ khóa (`tissot`) và tìm bằng ảnh → mở chi tiết.
  2. Thêm vào giỏ; thử vượt tồn (LG-001, tồn 2) → `Số lượng vượt quá tồn kho`.
  3. Đặt hàng 2 đơn: đơn A áp `VNWATCH10` + VietQR (mô phỏng thành công), đơn B COD. Kiểm tra: `SanPham.SoLuongTon` giảm **đúng** số đã mua; `SoLuotDaDung` +1; giỏ sạch; `chitietdonhang.DonGia` đúng.
  4. Admin duyệt đơn A qua các trạng thái, in hóa đơn (có `storage/invoices/<MaDH>.pdf`); **hủy đơn B** → tồn kho **hoàn lại đúng**.
  5. Admin xóa sản phẩm vừa có đơn → bị chặn với `Sản phẩm đã phát sinh giao dịch, không thể xóa`; chuyển `Ngừng kinh doanh` → khách không còn thấy trong tìm kiếm.
  6. Chatbot: gợi ý theo ngân sách · hỏi bảo hành (FAQ) · tra cứu đơn A bằng MaDH + SĐT · chuyển tiếp nhân viên (nhân viên trả lời ở trình duyệt thứ hai).
  7. Hoàn thành đơn A → khách tra cứu bảo hành bằng SĐT + mã phiếu thấy phiếu mới; `TongChiTieu` tăng.
- **Kiểm thử đồng thời:** 20 người dùng ảo (`autocannon` hoặc `k6`) duyệt/tìm kiếm/đặt hàng: ghi thời gian phản hồi (p50/p95); yêu cầu: tìm kiếm < 3 s, đặt hàng COD < 5 s, p95 ≤ 5 s. Hai khách cùng mua mẫu tồn 1: đúng 1 thành công, tồn không âm.
- **Toàn vẹn CSDL (`pnpm db:check`):** không có `SoLuongTon < 0`; tồn kho khớp công thức (tồn ban đầu − SL đơn không hủy); `TongThanhToan = TamTinh − TienGiam`; mọi `chitietdonhang.ThanhTien = SoLuong × DonGia`; không đơn nào thiếu `thanhtoan`; `SoLuotDaDung ≤ SoLuotToiDa`; đúng 14 bảng.
- **Phi chức năng:** kiểm tra đủ các hàng trong `00-tong-quan.md` mục 6 (cách kiểm + kết quả); quét bố cục ở 3 kích thước (390/768/1440) không tràn ngang; kiểm tra nhanh bảo mật (truy cập `/api/admin/*` không quyền, XSS cơ bản ở ô đánh giá/chat, SQL injection ở ô tìm kiếm, mật khẩu băm không lộ).

## 3. Báo cáo kiểm thử (`docs/testing/bao-cao-kiem-thu.md`)
Tóm tắt (số testcase, đạt/không đạt, mức phủ), kết quả từng UC, số đo hiệu năng, lỗi đã sửa, **lỗi/hạn chế còn lại** (trung thực, không che), chụp màn hình bằng chứng lưu `docs/testing/screenshots/`. Văn phong trang trọng, tiếng Việt, đánh số mục theo kiểu "4.1, 4.2…" để nhóm dán vào Chương 4.

## 4. Tài khoản & dữ liệu demo (`docs/testing/tai-khoan-demo.md`) – **in ra cả ở cuối câu trả lời**
Bảng: tài khoản (Admin, NhanVien, KhachHang 1–3) + mật khẩu + mục đích; mã giảm giá (hoạt động / hết hạn / hết lượt / ngừng) + điều kiện; mã đơn mẫu `DHSEED0001…7` + SĐT tra cứu + trạng thái; mã phiếu bảo hành mẫu; sản phẩm đặc biệt (LG-001 tồn 2, GM-001 hết hàng, SK-002 tạm ẩn, CS-002 ngừng KD); danh sách URL chính; **kịch bản demo 10 phút** theo thứ tự đẹp nhất để bảo vệ (mỗi UC 1–2 phút, các nhánh lỗi cần trình diễn). Có lệnh `pnpm demo:reset` đưa dữ liệu về trạng thái sạch trước buổi bảo vệ.

## Tiêu chí hoàn thành
- [ ] Mọi testcase có kết quả thật (không điền khống); số liệu trong báo cáo khớp log chạy.
- [ ] E2E liên thông xanh 3 lần liên tiếp trên DB vừa `db:reset`.
- [ ] `pnpm db:check` không báo lỗi.
- [ ] Câu trả lời cuối: ≤ 20 dòng gồm bảng tài khoản demo, mã giảm giá, mã đơn mẫu và danh sách lỗi còn tồn.
