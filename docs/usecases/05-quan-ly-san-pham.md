# UC5 – Quản lý sản phẩm (Admin)

> Người phụ trách trong nhóm: Nguyễn Thái Hảo
> Nguồn: báo cáo mục 1.2.1, 1.2.2, 2.2.5, 2.3.5. **Tài liệu này là nguồn chân lý cho UC.** Khi mâu thuẫn với prompt, theo tài liệu này và `docs/decisions.md`.

## A. Hoạt động nghiệp vụ (khảo sát – mục 1.2.1)

![BPMN](../diagrams/bpmn-1.14-quan-ly-san-pham.png)

Khi có nhu cầu cập nhật dữ liệu hàng hóa, quản trị viên chọn chức năng "Quản lý sản phẩm". Hệ thống sẽ trích xuất và hiển thị danh sách toàn bộ sản phẩm hiện có kèm theo trạng thái tồn kho. 

Quản trị viên lựa chọn thao tác thêm mới, chỉnh sửa thông tin, hoặc xóa các sản phẩm không còn kinh doanh. Quản trị viên nhập các dữ liệu cần thiết vào biểu mẫu, sau đó nhấn xác nhận. 

Khi quản trị viên xác nhận thao tác, hệ thống tự động kiểm tra tính hợp lệ của các dữ liệu vừa nhập. Nếu phát hiện trường thông tin bị trống hoặc sai định dạng, hệ thống sẽ báo lỗi trên màn hình để quản trị viên chỉnh sửa lại. 

Khi dữ liệu đã hoàn toàn hợp lệ, hệ thống lập tức cập nhật vào cơ sở dữ liệu và hiển thị danh sách sản phẩm mới nhất ra màn hình kết quả.

 *Hình 1.14 . Sơ đồ BPMN – Hoạt động Quản lý sản phẩm*

## B. Phương án nhóm đã chọn (mục 1.2.2)

- **Mô tả:** Hệ thống cung cấp giao diện để Quản trị viên xem danh sách, thêm mới, cập nhật thông tin (hình ảnh, giá bán, thông số kỹ thuật, số lượng tồn kho) và xóa các mặt hàng đồng hồ không còn kinh doanh. 

- **Các phương án đề xuất:**

- Phương án 1: Chuyển hướng trang: Khi thêm hoặc sửa, hệ thống chuyển sang một trang mới để nhập liệu, lưu xong quay lại trang danh sách. 

- Phương án 2: Chỉnh sửa trực tiếp trên bảng: Quản trị viên nhấp đúp vào ô dữ liệu như tên, giá, số lượng… trên danh sách để sửa nhanh như trên Excel. 

- Phương án 3: Hộp thoại nổi kèm cập nhật ngầm: Form thêm/sửa hiện dưới dạng hộp thoại đè trên trang hiện tại, dữ liệu gửi ngầm và danh sách tự làm mới, không cần tải lại trang. 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Dễ triển khai, ít lỗi xung đột giao diện, nhưng phải chờ tải lại toàn trang mỗi lần thao tác, trải nghiệm rời rạc. 

- Phương án 2: Nhanh, tiện với thao tác đơn giản như sửa giá, số lượng tồn, nhưng không khả thi với tác vụ phức tạp như tải nhiều ảnh hay chọn danh mục. 

- Phương án 3: Trải nghiệm mượt, không mất ngữ cảnh trang danh sách, đáp ứng tốt các trường phức tạp, nhưng đòi hỏi kỹ thuật xử lý giao diện cao hơn. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3, vì mang lại trải nghiệm vận hành chuyên nghiệp, tối ưu thời gian thao tác cho Quản trị viên, đồng thời đáp ứng tốt việc nhập liệu các trường phức tạp như nhiều ảnh, mô tả chi tiết mà không làm gián đoạn luồng công việc.

## C. Mô tả use case (mục 2.2.5)


**1. Mô tả vắn tắt:** Use case này cho phép Quản trị viên xem danh sách, thêm mới, chỉnh sửa và xóa thông tin sản phẩm đồng hồ trong hệ thống VNWatch.

**2. Luồng sự kiện** 

**2.1 Luồng cơ bản** (đã đánh số lại; các luồng rẽ nhánh tham chiếu theo số/chữ này)

1. Quản trị viên kích vào nút "Quản lý sản phẩm" trên menu quản trị. Hệ thống lấy thông tin chi tiết các sản phẩm hiện có và hiển thị danh sách lên màn hình.
2. **Thêm sản phẩm mới:**
   - 2a. Quản trị viên kích nút "Thêm sản phẩm". Hệ thống hiển thị giao diện nhập thông tin trống.
   - 2b. Quản trị viên nhập thông tin chi tiết (tên, thương hiệu, danh mục, giá, số lượng, hình ảnh, …) và kích nút "Lưu".
   - 2c. Hệ thống kiểm tra hợp lệ, ghi nhận sản phẩm mới, đóng giao diện nhập liệu và cập nhật lại danh sách.
3. **Sửa thông tin sản phẩm:**
   - 3a. Quản trị viên kích nút "Sửa" trên một dòng. Hệ thống lấy thông tin hiện tại của sản phẩm và hiển thị lên màn hình.
   - 3b. Quản trị viên chỉnh sửa và kích nút "Lưu".
   - 3c. Hệ thống kiểm tra hợp lệ, cập nhật thông tin, đóng giao diện chỉnh sửa và cập nhật lại danh sách.
4. **Xóa sản phẩm:**
   - 4a. Quản trị viên kích nút "Xóa" trên một dòng. Hệ thống hiển thị thông báo xác nhận xóa.
   - 4b. Quản trị viên kích nút "Xác nhận". Hệ thống kiểm tra ràng buộc dữ liệu, xóa sản phẩm khỏi hệ thống và làm mới danh sách.

Use case kết thúc.

**2.2 Luồng rẽ nhánh**

- Luồng rẽ nhánh 1: Tại bước 2b hoặc 3b, nếu thông tin nhập vào có trường bắt buộc bị bỏ trống hoặc sai định, hệ thống hiển thị thông báo lỗi ngay tại trường tương ứng trên ô nhập liệu, giữ nguyên dữ liệu đã nhập và yêu cầu nhập lại. Use case quay lại bước 2b hoặc 3b.

- Luồng rẽ nhánh 2: Tại bước 4b, nếu sản phẩm được chọn đã phát sinh giao dịch trong đơn hàng, hệ thống từ chối xóa, hiển thị thông báo lỗi "Sản phẩm đã phát sinh giao dịch, không thể xóa" và đề nghị chuyển Trạng thái sang "Ngừng kinh doanh". 

- Luồng rẽ nhánh 3: Tại bước 2b, 3b hoặc 4a, nếu Quản trị viên bấm nút "Hủy" hoặc nút đóng (dấu X), hệ thống đóng màn hình nhập liệu/thông báo xác nhận, không lưu lại thay đổi nào và quay lại bước 1.

**3. Điều kiện đặc biệt:** Không có

**4. Tiền điều kiện:** Quản trị viên đã đăng nhập thành công vào hệ thống.

**5. Hậu điều kiện:** Thông tin sản phẩm được cập nhật chính xác và hiển thị đồng bộ lên danh sách.

**6. Điểm mở rộng:** Không có.



## Đặc tả từ biểu đồ (chép lại thành chữ, nguồn: Hình 2.13 và 2.14)

![Trình tự](../diagrams/uc5-2.13-trinh-tu-quan-ly-san-pham.png)
![VOPC](../diagrams/uc5-2.14-vopc-quan-ly-san-pham.png)

### Các lớp (VOPC – Hình 2.14)

| Loại | Lớp | Thuộc tính | Phương thức |
|---|---|---|---|
| boundary | `QuanLySanPhamUI` | – | hienThiDanhSachSanPham(), hienThiFormThem(), hienThiFormSua(), hienThiXacNhanXoa(), dongFormVaLamMoiDanhSach(), lamMoiDanhSach() |
| control | `QuanLySanPhamController` | – | layDanhSachSanPham(), layThongTinSanPham(), themSanPham(), capNhatSanPham(), xoaSanPham(), kiemTraHopLe() |
| entity | `SanPham` | MaSP, TenSP, ThuongHieu, MaDM, KieuMay, ChatLieuDay, GiaGoc, GiaBan, SoLuongTon, HinhAnh, ThongSoChiTiet, TrangThai | layDanhSach(), timTheoMa(), taoMoi(), capNhat(), xoa() |
| entity | `ChiTietDonHang` | MaDH, MaSP, SoLuong, DonGia, ThanhTien | coPhatSinhGiaoDich() |

Quan hệ: SanPham 1 — * ChiTietDonHang.

### Chuỗi thông điệp (Hình 2.13)

| # | Từ → Đến | Thông điệp |
|---|---|---|
| 1 | QuanTriVien → UI | chonQuanLySanPham() |
| 2 | UI → Controller | layDanhSachSanPham() |
| 3–4 | Controller → SanPham | layDanhSach() → dsSanPham |
| 5–6 | Controller → UI | dsSanPham → hienThiDanhSachSanPham() |
| 7–8 | QuanTriVien → UI | chonThemSanPham() → hienThiFormThem() |
| 9–10 | QuanTriVien → UI | nhapThongTinSanPham() → nhanLuu() |
| 11 | UI → Controller | themSanPham() |
| 12 | Controller → Controller | kiemTraHopLe() |
| 13–14 | Controller → SanPham | taoMoi() → daTaoMoi |
| 15–16 | Controller → SanPham | layDanhSach() → dsSanPhamMoi |
| 17–18 | Controller → UI | dsSanPhamMoi → dongFormVaLamMoiDanhSach() |
| 19 | QuanTriVien → UI | chonSuaSanPham() |
| 20 | UI → Controller | layThongTinSanPham() |
| 21–23 | Controller → SanPham | **timTheoMaSP()** (VOPC ghi `timTheoMa()`) → sanPham → trả về UI |
| 24 | UI → UI | hienThiFormSua() |
| 25–26 | QuanTriVien → UI | chinhSuaThongTin() → nhanLuu() |
| 27 | UI → Controller | capNhatSanPham() |
| 28 | Controller → Controller | kiemTraHopLe() |
| 29–30 | Controller → SanPham | capNhat() → daCapNhat |
| 31–33 | UI → Controller → SanPham | layDanhSachSanPham() → dsSanPhamMoi |
| 34 | UI → UI | dongFormVaLamMoiDanhSach() |
| 35–36 | QuanTriVien → UI | chonXoaSanPham() → hienThiXacNhanXoa() |
| 37–38 | QuanTriVien → UI → Controller | chonXacNhanXoa() → xoaSanPham() |
| 39–40 | Controller → ChiTietDonHang | coPhatSinhGiaoDich() → khongCoGiaoDich |
| 41–42 | Controller → SanPham | xoa() → daXoa |
| 43–46 | Controller → SanPham → UI | layDanhSach() → dsSanPhamMoi → lamMoiDanhSach() |

