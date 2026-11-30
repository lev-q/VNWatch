# Tổng quan hệ thống VNWatch (dành cho AI agent)

**VNWatch** – website bán đồng hồ chính hãng của cửa hàng tại 298 Cầu Diễn, Phúc Diễn, Bắc Từ Liêm, Hà Nội. Giao diện & trải nghiệm tham khảo https://donghoduyanh.com/ (bán lẻ đồng hồ chính hãng); nghiệp vụ tham khảo donghohaitrieu.com và xwatch.vn. Toàn bộ nội dung: **tiếng Việt có dấu**, tiền `2.919.000 đ`, ngày `dd/mm/YYYY`.

## 1. Tác nhân & vai trò
| Tác nhân | Vai trò hệ thống | Quyền |
|---|---|---|
| Khách vãng lai | (không đăng nhập) | xem/tìm sản phẩm, chatbot, tra cứu đơn & bảo hành |
| Khách hàng | `KhachHang` | + giỏ DB, đặt hàng, thanh toán, lịch sử đơn, đánh giá |
| Nhân viên | `NhanVien` | `/admin`: quản lý đơn hàng, nhận hội thoại chatbot |
| Quản trị viên | `Admin` | toàn bộ `/admin` |
| Hệ thống AI | tác nhân ngoài | Visual Search, LLM của chatbot |
| Cổng thanh toán | tác nhân ngoài | VietQR / VNPAY Sandbox |

## 2. Danh sách use case (Hình 2.1)
Khách hàng: Đăng ký & đăng nhập · Xem thông tin sản phẩm · **UC1 Tìm kiếm sản phẩm** · **UC2 Chatbot AI** · **UC3 Quản lý giỏ hàng** · **UC4 Đặt hàng & thanh toán** · Tra cứu đơn hàng · Tra cứu bảo hành.
Admin: Quản lý danh mục · Quản lý đơn hàng · **UC5 Quản lý sản phẩm** · Quản lý khách hàng · Thống kê & báo cáo.
**Năm UC in đậm được phân tích sâu (VOPC + trình tự) → phải cài đặt đúng từng lớp/hàm/bước**, xem `docs/usecases/`. Các UC còn lại cài theo mô tả mục 1.2.1 trong `docs/bao-cao-toan-van.md`.

## 3. Kiến trúc Boundary – Control – Entity
```
vnwatch/
├─ apps/
│  ├─ api/src/
│  │  ├─ boundary/        # routes + DTO (Zod) + gateway ngoài (AIServiceGateway, CongThanhToanGateway)
│  │  ├─ control/         # <Ten>Controller.ts  (tên lớp/hàm = VOPC)
│  │  ├─ entity/          # SanPham.ts, GioHang.ts, ... lớp bọc Prisma, hàm = VOPC
│  │  ├─ services/        # LLMProvider, FeatureExtractor, Mailer, EventLogger, AuditLogger, VietQR, VnpayMock
│  │  ├─ constants/ utils/ knowledge/(faq.vi.json)
│  │  └─ prisma/ (schema.prisma, migrations, seed.ts)
│  └─ web/src/
│     ├─ boundary/        # *Form.tsx / *UI.tsx đúng tên VOPC (TimKiemSanPhamForm, GioHangForm, DatHangForm, ChatbotUI, QuanLySanPhamUI…)
│     ├─ pages/ components/ hooks/ api/ store/ styles/
├─ packages/shared/       # constants, messages, kiểu dùng chung, validator dùng chung
├─ seed-assets/  storage/ (logs, outbox, invoices, uploads)  docs/  prompts/
```
Quy tắc: Boundary không chứa nghiệp vụ; Control điều phối và áp dụng nghiệp vụ; Entity truy cập dữ liệu. Tên lớp & hàm tiếng Việt không dấu giữ đúng như VOPC.

## 4. Sơ đồ trang (route)
Khách: `/` · `/danh-muc/:maDM` · `/thuong-hieu/:ten` · `/san-pham/:maSP` · `/tim-kiem?q=` · `/gio-hang` · `/dat-hang` · `/dat-hang/thanh-toan/:maDH` · `/dat-hang/thanh-cong/:maDH` · `/dang-nhap` · `/dang-ky` · `/tai-khoan` · `/tai-khoan/don-hang` · `/tra-cuu-don-hang` · `/tra-cuu-bao-hanh` · `/chinh-sach-doi-tra` · `/chinh-sach-bao-hanh` · `/bao-mat-thong-tin` · `/lien-he` · `/mock-vnpay`.
Admin: `/admin` (dashboard) · `/admin/danh-muc` · `/admin/san-pham` · `/admin/don-hang` · `/admin/khach-hang` · `/admin/hoi-thoai`.
API: tiền tố `/api`, JSON, lỗi theo dạng `{ "code": "MA_LOI", "message": "Tiếng Việt", "errors": { "tenTruong": "Thông báo" } }`.

## 5. Phong cách giao diện (kiểu donghoduyanh.com)
- Nền trắng ngà `#FAFAF7`, chữ đen than/xanh navy `#14213D`, nhấn vàng đồng champagne `#B08D57`, nhãn giảm giá đỏ đô `#9B1C31`, đường kẻ `#E7E3DA`.
- Chữ: tiêu đề serif (Playfair Display), nội dung sans (Inter/Be Vietnam Pro) – có fallback; ảnh sản phẩm nền sạch, lưới 4 cột desktop / 2 cột mobile.
- Header: logo, thanh tìm kiếm trung tâm (+ nút ảnh/chụp), Tài khoản, Giỏ hàng (badge), menu phân cấp: Thương hiệu · Đồng hồ Nam · Đồng hồ Nữ · Đồng hồ Cặp đôi · Đồng hồ Thông minh · Tra cứu đơn hàng · Tra cứu bảo hành.
- Trang chủ: hero bộ sưu tập, dải thương hiệu (Casio, Seiko, Orient, Citizen, Tissot, Longines), khối Bán chạy / Mới về, cam kết chính hãng & hậu mãi.
- Chi tiết sản phẩm: album ≥ 5 ảnh + phóng to (zoom), giá gốc gạch ngang/giá bán/nhãn %, tồn kho, bảng thông số, chính sách bảo hành, đánh giá sao.
- Mobile-first, không vỡ layout; ảnh lazy-load.

## 6. Yêu cầu phi chức năng (mục 1.2.3) – dùng làm tiêu chí nghiệm thu
| Nhóm | Yêu cầu |
|---|---|
| Hiệu năng | Trang chủ < 5 s; tìm kiếm < 3 s với 100 sản phẩm; từ "Đặt hàng" đến thông báo thành công < 5 s; 20 người dùng đồng thời, phản hồi ≤ 5 s; ảnh < 500 KB, lazy-load |
| Bảo mật | HTTPS (localhost dùng chứng chỉ tự ký); mật khẩu băm; chặn sai quyền ở máy chủ; khóa tạm sau 5 lần sai; ghi nhật ký sửa giá/tồn/đổi trạng thái đơn kèm người + thời gian |
| Dùng được | Không vỡ giao diện đa thiết bị; từ trang sản phẩm đến xong đơn ≤ 7 bước; người mới đặt xong đơn trong 5 phút; mỗi ô nhập có thông báo lỗi tiếng Việt nêu nguyên nhân; lưu thông tin khách cho lần sau |
| Tin cậy | Không cho đặt quá tồn; tồn giảm đúng sau mỗi đơn; hủy đơn hoàn đúng tiền & tồn; chạy 30 phút không trắng trang; có tệp sao lưu hóa đơn đã thanh toán (`storage/invoices/`) |
| Bảo trì | Tách tầng; đặt tên thống nhất; hàm nghiệp vụ chính có chú thích; có hướng dẫn cài đặt, sơ đồ CSDL, mô tả màn hình |
| Tương thích | Chrome/Edge/Firefox; Android/iOS qua mạng nội bộ; một cổng thanh toán ở chế độ sandbox |
| Ngành đồng hồ | > 4 ảnh/sản phẩm có zoom; thông số đầy đủ công khai; trang chính sách đổi trả, bảo hành, bảo mật, liên hệ |
