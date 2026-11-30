# Prompt 2-UC3 – Quản lý giỏ hàng

**Đọc bắt buộc:** `docs/usecases/03-quan-ly-gio-hang.md` (lớp VOPC, trình tự 1–23, luồng rẽ nhánh), `docs/decisions.md` QĐ-03, QĐ-15, `docs/thong-bao-nguyen-van.md`. Ảnh: `docs/diagrams/uc3-*`, `bpmn-1.12-…`, `docs/reference/ref-1.6-gio-hang.png`. Đã xong 1A–1D và UC1.

## 1. Cấu trúc lớp
- Boundary: `ChiTietSanPhamForm` (`chonSoLuong()`, `nhanThemVaoGio()`), `GioHangForm` (`moGioHang()`, `hienThiGioHang()`, `nhanDatHang()`, `moTrangDatHang()`).
- Control: `GioHangController` — `themVaoGio()`, `kiemTraSoLuong()`, `layGioHang()`, `tinhTamTinh()`, `chuyenDatHang()` (`maTK` lấy từ phiên đăng nhập).
- Entity: `SanPham` (`laySanPham()`, `laySanPhamTheoDanhSach()`), `GioHang` (`layMatHang()`, `themHoacCapNhat()`, `layDanhSachMatHang()`; thêm `capNhatSoLuong()` và `xoaMatHang()` cho thao tác trong giỏ).
- API: `GET /api/gio-hang` · `POST /api/gio-hang` `{maSP, soLuong}` (cộng dồn) · `PATCH /api/gio-hang/:maSP` `{soLuong}` (đặt tuyệt đối) · `DELETE /api/gio-hang/:maSP` · `POST /api/gio-hang/dong-bo` (gộp giỏ tạm). Khách chưa đăng nhập: `POST /api/gio-hang/kiem-tra` kiểm tra tồn (không ghi DB).

## 2. Luồng cơ bản & rẽ nhánh
- **Tại `ChiTietSanPhamForm`:** khách chọn số lượng bằng `−` / ô số / `+` rồi bấm **"Thêm vào giỏ hàng"** → `themVaoGio()`.
- **Kiểm tra tồn (`kiemTraSoLuong()`)** (trình tự 3–7): `layMatHang(maTK, maSP)` lấy `soLuongHienTai` (0 nếu chưa có) → `SanPham.laySanPham()` lấy `soLuongTon`, `trangThai` → so `soLuongHienTai + soLuongMoi` với `soLuongTon`. Sản phẩm phải `Đang kinh doanh`; số lượng là số nguyên ≥ 1.
  - **Rẽ nhánh 1:** tổng vượt tồn (kể cả tồn = 0) → hiện đúng `GIO_VUOT_TON_KHO` ("Số lượng vượt quá tồn kho"), **không thay đổi giỏ**, yêu cầu điều chỉnh; gợi ý "Chỉ còn N sản phẩm (đã có M trong giỏ)".
  - **Luồng cơ bản:** hợp lệ → `themHoacCapNhat()` → thông báo thêm thành công → **tự động chuyển sang `GioHangForm`** (`moGioHang()`).
- **Lưu trữ kết hợp (QĐ-03):**
  - *Chưa đăng nhập:* lưu giỏ tạm trong `localStorage` (khóa `vnwatch_cart_v1`, định dạng có phiên bản), **vẫn đối chiếu tồn kho thực tế qua API** trước khi thêm.
  - *Đã đăng nhập:* lưu trực tiếp bảng `giohang`.
  - *Khi đăng nhập thành công mà `localStorage` còn giỏ:* hiện hộp thoại *"Bạn có muốn đồng bộ giỏ hàng tạm vào tài khoản?"* → **Đồng bộ**: cộng dồn số lượng vào `giohang`, mỗi dòng cắt theo tồn kho và báo dòng nào bị điều chỉnh/bỏ vì hết hàng; **Không đồng bộ**: bỏ giỏ tạm, giữ giỏ trong DB. Cả hai đều xóa `localStorage`. Sau đó mới chuyển hướng `redirect` (nếu có).
- **`GioHangForm`:** hiển thị ảnh, tên (link tới chi tiết), đơn giá, bộ `−/số/+`, thành tiền từng dòng, `tamTinh` toàn giỏ (trình tự 13–19; `tinhTamTinh()` ở Controller, **không** tính ở client làm nguồn chân lý), nút **Xóa**, "Tiếp tục mua sắm", "Đặt hàng". Biểu tượng giỏ ở header → vào thẳng `GioHangForm` và có **badge tổng số lượng** cập nhật tức thì.
  - **Rẽ nhánh 2:** bấm `+`/`−` → cập nhật số lượng, thành tiền dòng và `tamTinh` **ngay lập tức, không tải lại trang** (cập nhật lạc quan + gọi `PATCH`; lỗi thì hoàn tác và báo). `+` vượt tồn vẫn bị chặn bằng `GIO_VUOT_TON_KHO`. Ở số lượng 1 nút `−` vô hiệu (QĐ-15). Debounce khi nhập số trực tiếp.
  - **Rẽ nhánh 3:** bấm **Xóa** → bỏ dòng, tính lại `tamTinh`; giỏ rỗng → hiện đúng `GIO_TRONG` ("Giỏ hàng của bạn đang trống") kèm nút "Tiếp tục mua sắm".
  - **Rẽ nhánh 4:** "Tiếp tục mua sắm"/"Quay lại" → về danh mục (hoặc màn hình trước đó). **"Đặt hàng"** → `chuyenDatHang()`: nếu chưa đăng nhập → `/dang-nhap?redirect=/dat-hang` (sau đăng nhập: hộp thoại đồng bộ → rồi sang màn Đặt hàng); đã đăng nhập → `moTrangDatHang()` (`/dat-hang`; trang này làm ở UC4, tạm thời route trống có `<h1>`). Không cho đặt nếu giỏ rỗng hoặc có dòng hết hàng/ngừng kinh doanh (hiện cảnh báo tại dòng đó).
- **Dữ liệu cũ:** khi mở giỏ, nếu tồn hiện tại < số lượng trong giỏ hoặc sản phẩm không còn `Đang kinh doanh` → đánh dấu cảnh báo dòng đó ("Chỉ còn N" / "Không còn kinh doanh") và vô hiệu "Đặt hàng" cho tới khi sửa.

## 3. Ràng buộc
- Giỏ DB khóa chính `(MaTK, MaSP)`; thao tác "thêm" dùng `INSERT … ON DUPLICATE KEY UPDATE` hoặc transaction để không vượt tồn khi hai thao tác đồng thời.
- Không bao giờ tin `giaBan`/`tamTinh` từ client. Giá hiển thị là giá hiện tại; giá chốt (snapshot) chỉ ở UC4.

## Tiêu chí hoàn thành
- [ ] Test Controller/API: thêm hợp lệ; thêm vượt tồn (cả khi cộng dồn với giỏ hiện có); tồn = 0; sản phẩm `Tạm ẩn`; PATCH vượt tồn; DELETE; giỏ rỗng; đồng bộ giỏ tạm (cộng dồn + cắt theo tồn); quyền (người này không sửa giỏ người kia).
- [ ] Playwright: (a) khách vãng lai thêm sản phẩm → localStorage có dữ liệu → bấm Đặt hàng → đăng nhập → hộp thoại đồng bộ → chọn Đồng bộ → vào `/dat-hang`; (b) khách đăng nhập: thêm LG-001 (tồn 2) số lượng 3 → thấy đúng `Số lượng vượt quá tồn kho`; thêm 2 → tự sang giỏ; `+` lần nữa bị chặn; (c) `−`/`+`/Xóa cập nhật tạm tính không tải lại trang (kiểm tra không có điều hướng); xóa hết → `Giỏ hàng của bạn đang trống`.
- [ ] Badge giỏ đúng sau mọi thao tác và sau khi tải lại trang.
