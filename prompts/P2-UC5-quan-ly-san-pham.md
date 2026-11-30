# Prompt 2-UC5 – Quản lý sản phẩm (Admin) – Phương án 3: Modal + cập nhật ngầm

**Đọc bắt buộc:** `docs/usecases/05-quan-ly-san-pham.md` (mô tả, **Phương án 3**, VOPC Hình 2.14, trình tự 1–46), `docs/decisions.md` QĐ-04, QĐ-05, QĐ-06, QĐ-11, `docs/database/enums.md` (ThongSoChiTiet, KieuMay…). Ảnh: `docs/diagrams/uc5-*`, `bpmn-1.14-…`. Đã xong 1A–1D, UC1, UC3, UC4.

## 1. Cấu trúc lớp
- Boundary: `QuanLySanPhamUI` — `hienThiDanhSachSanPham()`, `hienThiFormThem()`, `hienThiFormSua()`, `hienThiXacNhanXoa()`, `dongFormVaLamMoiDanhSach()`, `lamMoiDanhSach()`.
- Control: `QuanLySanPhamController` — `layDanhSachSanPham()`, `layThongTinSanPham(maSP)`, `themSanPham(dto)`, `capNhatSanPham(maSP, dto)`, `xoaSanPham(maSP)`, `kiemTraHopLe(dto, cheDo)`.
- Entity: `SanPham` — `layDanhSach()`, `timTheoMa()` (+ alias `timTheoMaSP`, QĐ-04), `taoMoi()`, `capNhat()`, `xoa()`; `ChiTietDonHang.coPhatSinhGiaoDich(maSP)`.
- API (Admin): `GET /api/admin/san-pham?tuKhoa&trangThai&maDM&trang` · `GET /api/admin/san-pham/:maSP` · `POST` · `PUT /:maSP` · `PATCH /:maSP/trang-thai` · `DELETE /:maSP` · tải ảnh `POST /api/admin/san-pham/:maSP/anh` (multipart).
- Quyền: **chỉ `Admin`** (NhanVien → 403).

## 2. Luồng & rẽ nhánh (theo bước 1–4 trong tài liệu UC)
- **Bước 1 – danh sách:** chọn "Quản lý sản phẩm" → bảng: ảnh nhỏ, Mã SP, Tên, Thương hiệu, Danh mục, Giá bán, `SoLuongTon`, `TrangThai` (`Đang kinh doanh` / `Tạm ẩn` / `Ngừng kinh doanh`) + tìm kiếm, lọc theo trạng thái/danh mục, phân trang, cảnh báo tồn ≤ 3.
- **Bước 2 – Thêm (Modal):** "Thêm sản phẩm" → Modal form **trống** phủ trên trang danh sách (không đổi route). Trường: Mã SP, Tên SP, Thương hiệu, Danh mục (cây), Kiểu máy, Chất liệu dây, Giá gốc, Giá bán, Số lượng tồn, **Ảnh đại diện + album nhiều ảnh** (chọn nhiều, kéo thả, sắp xếp thứ tự, xóa ảnh, xem trước; lưu vào `hinhanhsanpham`), **Thông số chi tiết** (Đường kính mặt, Chất liệu vỏ, Mặt kính, Mức chống nước, Thời hạn bảo hành, Bộ máy, Xuất xứ, Giới tính), Trạng thái.
- **Bước 3 – Sửa (Modal):** "Sửa" → `layThongTinSanPham()` → `SanPham.timTheoMa()` điền sẵn **toàn bộ** dữ liệu hiện tại (kể cả ảnh/thông số); Mã SP **không sửa được**.
- **Rẽ nhánh 1 – validation (`kiemTraHopLe()`, chạy ở server, tái dùng validator của `packages/shared` ở client):** bấm "Lưu" mà sai → trả `422 {errors:{truong: "…"}}`; UI hiện **thông báo đỏ ngay dưới ô tương ứng**, **giữ nguyên dữ liệu đã nhập, không đóng Modal**, focus ô lỗi đầu tiên. Quy tắc: Mã SP bắt buộc, `^[A-Za-z0-9-]{3,20}$`, **không trùng** (khi thêm) · Tên bắt buộc ≤ 200 · Thương hiệu, Danh mục bắt buộc (danh mục phải tồn tại) · Giá gốc, Giá bán là số nguyên > 0 · **Giá bán ≤ Giá gốc** · Tồn là số nguyên ≥ 0 · Trạng thái thuộc 3 giá trị · ≥ 1 ảnh đại diện; **nếu `Đang kinh doanh` thì album ≥ 5 ảnh** (QĐ-05, lỗi hiện dưới khu vực ảnh) · mỗi ảnh jpg/png/webp ≤ 5 MB (server tự nén < 500 KB, tạo bản xem trước) · thông số bắt buộc: Đường kính mặt, Chất liệu vỏ, Mặt kính, Mức chống nước, Thời hạn bảo hành.
- **Lưu hợp lệ (bước 2c/3c):** ghi DB trong transaction (`sanpham` + `hinhanhsanpham`), **tính `DacTrungAnh` cho từng ảnh mới bằng `tinhDacTrungAnh()` của UC1** (để Visual Search thấy ngay), ghi `AuditLogger` khi đổi `GiaBan/GiaGoc/SoLuongTon` (ai, khi nào, cũ→mới), **đóng Modal, hiện thông báo thành công, tự làm mới danh sách không tải lại trang** (`dongFormVaLamMoiDanhSach()`), giữ nguyên bộ lọc/trang hiện tại.
- **Bước 4 – Xóa:**
  - "Xóa" → `hienThiXacNhanXoa()` (hộp thoại nêu tên + mã SP).
  - **Rẽ nhánh 3:** bấm "Hủy" hoặc dấu X (cũng áp dụng khi hủy/đóng ở form thêm/sửa, bước 2b/3b) → đóng, **không lưu/không xóa gì**, về danh sách.
  - "Xác nhận" → `xoaSanPham()` → `ChiTietDonHang.coPhatSinhGiaoDich(maSP)` (đếm theo `chitietdonhang`).
  - **Rẽ nhánh 2:** đã phát sinh giao dịch → từ chối, hiện đúng `SP_CO_GIAO_DICH` ("Sản phẩm đã phát sinh giao dịch, không thể xóa") + nút gợi ý **"Chuyển sang Ngừng kinh doanh"** (gọi `PATCH …/trang-thai`, rồi làm mới danh sách).
  - Chưa phát sinh → trong transaction xóa `hinhanhsanpham`, các dòng `giohang`, `danhgiasanpham` của SP rồi `sanpham`; xóa tệp ảnh; làm mới danh sách.
- Danh sách và cập nhật **đồng bộ với storefront**: đổi trạng thái/giá/tồn thể hiện ngay ở web khách (kiểm bằng test).

## 3. Ràng buộc
- Không dùng điều hướng trang cho thêm/sửa (Phương án 3). Modal truy cập được bằng bàn phím (Esc = Hủy, focus trap).
- Tránh ghi đè mù khi hai admin cùng sửa: so sánh `updatedAt` dạng hash nội dung (`etag`) và báo xung đột nếu đã đổi; nếu quá phức tạp, ghi vào PROGRESS là giả định chưa làm.

## Tiêu chí hoàn thành
- [ ] Test API: thêm hợp lệ · từng lỗi validation (mã trùng, giá ≤ 0, giá bán > giá gốc, tồn < 0, thiếu thông số, album < 5 khi Đang kinh doanh) trả đúng `errors` theo trường · sửa · đổi trạng thái · xóa chưa có giao dịch · **xóa SP đã có đơn (`SK-001`) bị chặn đúng thông báo** · NhanVien bị 403.
- [ ] Playwright: Modal mở/đóng; lỗi hiện **dưới đúng ô** và dữ liệu còn nguyên; thêm mới xong danh sách tự cập nhật (không `page.reload`); sửa giá → trang khách `/san-pham/<MaSP>` hiện giá mới; xóa → Hủy/X không đổi gì; xóa SP có đơn → thông báo đúng + nút "Chuyển sang Ngừng kinh doanh" hoạt động.
- [ ] Sau khi thêm SP với ảnh mới, tìm bằng ảnh (UC1) trả về SP đó.
