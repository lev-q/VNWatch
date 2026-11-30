# Prompt 1C – Đăng ký, đăng nhập, OAuth, khóa tài khoản, phân quyền

Đọc: `AGENTS.md`, báo cáo mục 1.2.1 phần **6. Đăng ký và đăng nhập tài khoản** và 1.2.3.2 (Bảo mật), `docs/decisions.md` (QĐ-17), `docs/database/seed-spec.md` (tài khoản). Đã xong 1A, 1B.

## Việc cần làm
1. **Đăng ký `/dang-ky`:** họ tên, email, SĐT, mật khẩu (+ nhập lại). Kiểm tra: bỏ trống, sai định dạng email/SĐT VN, mật khẩu ≥ 8 ký tự có chữ và số, **email đã tồn tại** → lỗi tại từng ô, tiếng Việt nêu nguyên nhân. Băm bcrypt, lưu `taikhoan` (`VaiTro=KhachHang`, `NhomKhachHang=Thường`), báo đăng ký thành công rồi chuyển sang đăng nhập (hoặc tự đăng nhập).
2. **Đăng nhập `/dang-nhap`:** email + mật khẩu.
   - Đúng → phát JWT cookie `httpOnly` (QĐ-17), reset `SoLanSaiLienTiep`, chuyển về trang trước đó (tham số `redirect`, chỉ cho đường dẫn nội bộ) hoặc trang chủ; Admin/NhanVien mặc định về `/admin`.
   - Sai → báo lỗi chung (không nói rõ email hay mật khẩu sai), tăng `SoLanSaiLienTiep`. **Đủ 5 lần liên tiếp → `KhoaDen = now + 15 phút`**, thông báo cho biết còn bao lâu; trong thời gian khóa vẫn từ chối kể cả mật khẩu đúng; hết khóa tự mở và reset bộ đếm.
   - `TrangThai = Đã khóa` (do quản trị viên) → từ chối với `TAI_KHOAN_BI_KHOA`.
3. **OAuth 2.0 Google/Facebook:** nút "Tiếp tục với Google/Facebook". Cài luồng chuẩn (authorization code) với thư viện nhẹ, **kèm chế độ mock sandbox** khi thiếu `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_APP_ID/SECRET`: trang giả lập cho nhập họ tên + email → trả về như nhà cung cấp thật. Sau khi nhận (họ tên, email): chưa có email → tạo tài khoản (`NhaCungCapOAuth`, `OAuthId`, `MatKhauHash = NULL`); đã có → đăng nhập tài khoản đó (cập nhật `NhaCungCapOAuth/OAuthId` nếu trống). Tài khoản đang khóa vẫn bị chặn như trên.
4. **Phiên & phân quyền:** `GET /api/auth/me`, `POST /api/auth/dang-xuat`. Middleware `yeuCauDangNhap`, `yeuCauVaiTro('Admin'|'NhanVien')` **ở máy chủ**: sai quyền → 403, chưa đăng nhập → 401. Frontend có `<RequireAuth>` / `<RequireRole>` (chỉ để điều hướng, không thay thế kiểm tra server). `/admin/*`: `Admin` toàn quyền; `NhanVien` chỉ `/admin/don-hang` và `/admin/hoi-thoai`.
5. **Trang tài khoản `/tai-khoan`:** xem/sửa họ tên, SĐT, **địa chỉ mặc định**; đổi mật khẩu; `/tai-khoan/don-hang` danh sách lịch sử đơn (mã đơn, ngày đặt dd/mm/YYYY, tổng tiền, trạng thái) và xem chi tiết (dùng API `GET /api/don-hang/cua-toi` đã chừa ở 1B). Header hiển thị tên + menu thả (Tài khoản, Đơn hàng, Đăng xuất, và "Quản trị" nếu có quyền).
6. Giới hạn tốc độ cho `/api/auth/*`; không ghi mật khẩu/ token vào log.

## Ràng buộc
- Không đổi bảng/cột. Mật khẩu seed vẫn đăng nhập được.
- Hàm dùng lại sau này: `getNguoiDungHienTai(req)` (trả `maTK`, `vaiTro` hoặc `null`) – UC3/UC4/UC2 sẽ dùng.

## Tiêu chí hoàn thành
- [ ] Test API: đăng ký thành công / email trùng / dữ liệu sai; đăng nhập đúng/sai; **sai 5 lần → khóa**, đúng mật khẩu khi đang khóa vẫn bị từ chối, qua 15 phút (giả lập thời gian) mở lại; tài khoản `khoa@vnwatch.vn` bị chặn với `TAI_KHOAN_BI_KHOA`.
- [ ] Test phân quyền: khách gọi `/api/admin/*` → 401; KhachHang → 403; NhanVien vào mục chỉ dành Admin → 403.
- [ ] OAuth mock: tạo mới + đăng nhập lại cùng email không sinh tài khoản trùng.
- [ ] Playwright: đăng ký → đăng nhập → đổi địa chỉ mặc định → đăng xuất; truy cập `/admin` khi là KhachHang bị chặn.
- [ ] Cookie có cờ `httpOnly`, `SameSite=Lax`; không có mật khẩu băm trong bất kỳ phản hồi API nào.
