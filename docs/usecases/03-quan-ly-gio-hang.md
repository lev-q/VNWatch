# UC3 – Quản lý giỏ hàng

> Người phụ trách trong nhóm: Trương Thị Mỹ Duyên
> Nguồn: báo cáo mục 1.2.1, 1.2.2, 2.2.3, 2.3.3. **Tài liệu này là nguồn chân lý cho UC.** Khi mâu thuẫn với prompt, theo tài liệu này và `docs/decisions.md`.

## A. Hoạt động nghiệp vụ (khảo sát – mục 1.2.1)

![BPMN](../diagrams/bpmn-1.12-quan-ly-gio-hang.png)

Khi khách hàng chọn một sản phẩm từ danh sách, hệ thống hiển thị trang chi tiết sản phẩm gồm hình ảnh, mô tả, thông số kỹ thuật, giá bán và tình trạng còn hàng. 

Khách hàng lựa chọn số lượng mong muốn và nhấn nút “Thêm vào giỏ”. Hệ thống kiểm tra số lượng tồn kho thực tế; nếu vượt quá tồn kho, hệ thống thông báo và yêu cầu điều chỉnh lại số lượng. Nếu hợp lệ, hệ thống cập nhật giỏ hàng và hiển thị thông báo thêm vào giỏ hàng thành công.

*Hình 1.12. Sơ đồ BPMN – Hoạt động Quản lý giỏ hàng*

## B. Phương án nhóm đã chọn (mục 1.2.2)

- **Mô tả:** Cho phép khách hàng xem trang chi tiết sản phẩm, chọn số lượng, bấm "Thêm vào giỏ", kiểm tra số lượng tồn kho thực tế, tùy chỉnh số lượng, xóa sản phẩm và xem tạm tính tổng tiền đơn hàng. 

- **Các phương án đề xuất:**

- Phương án 1: Lưu trữ giỏ hàng trong Session của máy chủ (mất dữ liệu khi tắt trình duyệt hoặc hết phiên làm việc). 

- Phương án 2: Lưu trữ giỏ hàng hoàn toàn ở LocalStorage phía Trình duyệt client (không đồng bộ khi đổi thiết bị).

- Phương án 3: Lưu giỏ hàng trong Cơ sở dữ liệu liên kết với Tài khoản người dùng (đã đăng nhập) kết hợp LocalStorage (dành cho khách vãng lai). 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Dễ bị rỗng giỏ hàng khiến khách hàng khó chịu khi vô tình tắt tab hoặc ngắt kết nối.

- Phương án 2: Tốc độ nhanh nhưng khách hàng không thể giữ nguyên giỏ hàng khi chuyển từ điện thoại sang máy tính.

- Phương án 3: Giữ trọn vẹn danh sách sản phẩm khách hàng đã chọn trên mọi thiết bị, kiểm tra tức thời số lượng tồn kho để tránh tình trạng đặt quá số lượng sẵn có trong kho. 

- **Lựa chọn trong báo cáo:** Phương án 3. Phiên bản hiện tại áp dụng QĐ-03 và lưu giỏ mua sắm theo tài khoản đã đăng nhập.

## C. Mô tả use case (mục 2.2.3)


**1. Mô tả vắn tắt**: Use case này cho phép khách hàng thêm sản phẩm vào giỏ, xem danh sách các món đồ đã chọn, tùy chỉnh số lượng, xóa sản phẩm và xem tạm tính tổng tiền trước khi tiến hành đặt hàng.

**2. Luồng sự kiện**

**2.1 Luồng cơ bản** (đã đánh số lại theo thứ tự trong báo cáo – các luồng rẽ nhánh tham chiếu theo số này)

1. Khách hàng tại trang chi tiết sản phẩm, lựa chọn số lượng mong muốn và nhấn nút "Thêm vào giỏ hàng".

2. Hệ thống kiểm tra thao tác của khách hàng: Nếu nhấn "Thêm vào giỏ hàng", hệ thống kiểm tra tồn kho, cập nhật sản phẩm vào giỏ và điều hướng sang trang "Giỏ hàng". Nếu nhấn vào biểu tượng "Giỏ hàng", hệ thống truy cập thẳng vào màn hình "Giỏ hàng".

3. Hệ thống hiển thị danh sách các sản phẩm trong giỏ hàng kèm hình ảnh, đơn giá, số lượng đang chọn và tổng số tiền tạm tính của tất cả sản phẩm.

4. Khách hàng kiểm tra lại các sản phẩm và số lượng, sau đó nhấn nút "Đặt hàng" để tiếp tục.

5. Hệ thống chuyển sang use case "Đặt hàng và thanh toán trực tuyến". Use case kết thúc.

**2.2 Luồng rẽ nhánh**

- Luồng rẽ nhánh 1: Nếu khách hàng thêm mới hoặc tăng số lượng lớn hơn số lượng tồn kho thực tế (tại bước 2), hệ thống hiển thị cảnh báo "Số lượng vượt quá tồn kho" và yêu cầu điều chỉnh.

- Luồng rẽ nhánh 2: Nếu khách hàng nhấn nút + hoặc - để tăng/giảm số lượng của một sản phẩm (tại bước 3), hệ thống cập nhật lại số lượng, thành tiền của sản phẩm đó và tổng tiền của giỏ hàng ngay lập tức. Luồng quay lại bước 3.

- Luồng rẽ nhánh 3: Nếu khách hàng nhấn vào nút Xóa bên cạnh một sản phẩm (tại bước 3), hệ thống xóa sản phẩm khỏi giỏ hàng và cập nhật lại tổng tiền. Nếu giỏ hàng không còn sản phẩm nào, hiển thị thông báo "Giỏ hàng của bạn đang trống".

- Luồng rẽ nhánh 4: Nếu khách hàng nhấn nút "Quay lại" hoặc nút "Tiếp tục mua sắm", hệ thống đưa khách hàng trở về màn hình danh mục sản phẩm hoặc màn hình trước đó. Use case kết thúc.  

**3. Điều kiện đặc biệt**: Khi số lượng sản phẩm thay đổi, tổng tiền phải được cập nhật tự động và ngay lập tức mà không cần tải lại trang. Theo QĐ-03, khách phải đăng nhập trước khi thêm sản phẩm. Giỏ tạm từ phiên bản trước có thể được đồng bộ sau khi đăng nhập.

**4. Tiền điều kiện:** Khách hàng đang truy cập website VNWatch (bắt buộc đăng nhập để tiếp tục mua sắm).

**5. Hậu điều kiện:** Giỏ hàng của khách hàng được cập nhật chính xác theo những thay đổi đã thực hiện.

**6. Điểm mở rộng:** Không có.



## Đặc tả từ biểu đồ (chép lại thành chữ, nguồn: Hình 2.9 và 2.10)

![Trình tự](../diagrams/uc3-2.9-trinh-tu-gio-hang.png)
![VOPC](../diagrams/uc3-2.10-vopc-gio-hang.png)

### Các lớp (VOPC – Hình 2.10)

| Loại | Lớp | Thuộc tính | Phương thức |
|---|---|---|---|
| boundary | `ChiTietSanPhamForm` | sanPham, soLuongChon | chonSoLuong(), nhanThemVaoGio() |
| boundary | `GioHangForm` | dsMatHang, tamTinh | moGioHang(), hienThiGioHang(), nhanDatHang(), moTrangDatHang() |
| control | `GioHangController` | maTK {từ phiên đăng nhập}, soLuongMoi {tạm thời}, tamTinh {tạm thời} | themVaoGio(), kiemTraSoLuong(), layGioHang(), tinhTamTinh(), chuyenDatHang() |
| entity | `SanPham` | maSP {PK}, tenSP, giaBan, soLuongTon, hinhAnh, trangThai | laySanPham(), laySanPhamTheoDanhSach() |
| entity | `GioHang` | maTK {PK,FK}, maSP {PK,FK}, soLuong, ngayCapNhat | layMatHang(), themHoacCapNhat(), layDanhSachMatHang() |

Quan hệ: SanPham 1 — "có trong giỏ" — 0..* GioHang.

### Chuỗi thông điệp (Hình 2.9)

| # | Từ → Đến | Thông điệp |
|---|---|---|
| 1 | KhachHang → ChiTietSanPhamForm | chọn số lượng, nhấn "Thêm vào giỏ" |
| 2 | Form → GioHangController | themVaoGio() |
| 3 | Controller → GioHang | layMatHang(maTK, maSP) |
| 4 | GioHang → Controller | soLuongHienTai (0 nếu chưa có) |
| 5 | Controller → SanPham | laySanPham(maSP) |
| 6 | SanPham → Controller | soLuongTon, trangThai |
| 7 | Controller → Controller | kiemTraSoLuong() |
| 8 | Controller → GioHang | themHoacCapNhat(maTK, maSP, soLuongMoi) |
| 9 | GioHang → Controller | ketQuaThanhCong |
| 10 | Controller → Form | thêm thành công, mở giỏ hàng |
| 11 | ChiTietSanPhamForm → GioHangForm | moGioHang() |
| 12 | KhachHang → GioHangForm | nhấn biểu tượng Giỏ hàng |
| 13 | GioHangForm → Controller | layGioHang() |
| 14 | Controller → GioHang | layDanhSachMatHang(maTK) |
| 15 | GioHang → Controller | dsMatHang (maSP, soLuong) |
| 16 | Controller → SanPham | laySanPhamTheoDanhSach(dsMaSP) |
| 17 | SanPham → Controller | return SanPham |
| 18 | Controller → Controller | tinhTamTinh() |
| 19 | Controller → GioHangForm | hienThiGioHang(dsMatHang, tamTinh) |
| 20 | GioHangForm → KhachHang | sản phẩm, giá, số lượng và tạm tính |
| 21 | KhachHang → GioHangForm | kiểm tra giỏ, nhấn "Đặt hàng" |
| 22 | GioHangForm → Controller | chuyenDatHang() |
| 23 | Controller → GioHangForm | moTrangDatHang() |

