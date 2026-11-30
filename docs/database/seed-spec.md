# Đặc tả dữ liệu mẫu (seed)

`pnpm db:reset` = xóa → migrate → seed. Seed **idempotent**, mọi mốc thời gian tính **tương đối** so với lúc chạy (không để mã hết hạn sai).

> ⚠️ Thông số, giá và tên dòng sản phẩm trong `seed-assets/products.sample.csv` là **dữ liệu minh họa**. Nhóm phải đối chiếu với trang chính thức của hãng/đại lý trước khi nộp báo cáo. Ảnh thật của hãng có bản quyền: đặt ảnh tự chụp/được phép dùng vào `seed-assets/products/<MaSP>/1.jpg … 5.jpg`; thiếu ảnh thì seed tự sinh ảnh minh họa.

## 1. Tài khoản
| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Admin | `admin@vnwatch.vn` | `Admin@123` | |
| NhanVien | `nhanvien@vnwatch.vn` | `NhanVien@123` | |
| KhachHang 1 | `khach1@vnwatch.vn` | `Khach@123` | SĐT `0912345678`, địa chỉ mặc định có sẵn, TongChiTieu ≈ 12.000.000 (nhóm Bạc) |
| KhachHang 2 | `khach2@vnwatch.vn` | `Khach@123` | SĐT `0987654321`, **chưa có** địa chỉ mặc định, TongChiTieu = 0 |
| KhachHang 3 (kiểm thử) | `khoa@vnwatch.vn` | `Khach@123` | `TrangThai = Đã khóa` |

## 2. Danh mục (6)
`Đồng hồ Nam` (gốc) · `Đồng hồ Nữ` · `Đồng hồ Cặp đôi` · `Đồng hồ Thông minh` · `Nam › Automatic` (con của Nam) · `Nam › Quartz` (con của Nam). Cột `DanhMuc` trong CSV dùng dạng `Đồng hồ Nam > Quartz`.

## 3. Sản phẩm (12) – từ CSV
Phải có đủ các tình huống: 10 `Đang kinh doanh`, 1 `Tạm ẩn` (SK-002), 1 `Ngừng kinh doanh` (CS-002); 1 mẫu **hết hàng** (GM-001, tồn 0); 1 mẫu **tồn thấp** (LG-001, tồn 2) để thử chặn vượt tồn kho; mỗi mẫu **≥ 5 ảnh** (`hinhanhsanpham`, có `DacTrungAnh`), ảnh đại diện = ảnh 1. Trường `ThongSoChiTiet` đúng khóa ở `enums.md`.

## 4. Mã giảm giá
| MaCode | Loại | Giá trị | Tối thiểu | Hiệu lực | Lượt | Mục đích |
|---|---|---|---|---|---|---|
| `VNWATCH10` | PHANTRAM | 10 | 1.000.000 | hôm nay−30 → +180 ngày | 0/100 | hợp lệ |
| `GIAM500K` | TIEN | 500.000 | 5.000.000 | hôm nay−30 → +180 ngày | 0/50 | hợp lệ, có điều kiện tối thiểu |
| `HETHAN` | PHANTRAM | 15 | 0 | hết hạn hôm qua | 0/100 | thử "hết hạn" |
| `HETLUOT` (thêm) | TIEN | 100.000 | 0 | còn hạn | 5/5 | thử "hết lượt" |
| `NGUNGDUNG` (thêm) | PHANTRAM | 5 | 0 | còn hạn | 0/100, `TrangThai=Ngừng` | thử "không hoạt động" |

## 5. Đơn hàng mẫu (đồng bộ tồn kho: tồn sau seed = tồn ban đầu − tổng SL của đơn không `Hủy`)
| MaDH | Khách | Trạng thái đơn | Thanh toán | Ghi chú |
|---|---|---|---|---|
| `DHSEED0001` | khach1 | Chờ xác nhận | COD – Chưa thanh toán | |
| `DHSEED0002` | khach1 | Chờ xác nhận | VIETQR – Đã thanh toán | dùng mã VNWATCH10 |
| `DHSEED0003` | khach2 | Đã xác nhận | VNPAY – Đã thanh toán | |
| `DHSEED0004` | khach1 | Đang vận chuyển | COD – Chưa thanh toán | |
| `DHSEED0005` | khach1 | Hoàn thành | COD – Đã thanh toán | có `baohanh` còn hạn + đánh giá |
| `DHSEED0006` | khach2 | Hủy | VIETQR – Đã hoàn tiền | tồn đã hoàn |
| `DHSEED0007` | khach1 | Hoàn thành (cách đây ~2 năm) | Đã thanh toán | `baohanh` **Hết hạn** |
Mỗi đơn có `chitietdonhang` (snapshot giá), `lichsudonhang` đầy đủ chuỗi chuyển trạng thái (người xử lý = nhân viên/admin). Thêm 1 phiếu bảo hành `Đang sửa chữa` (GhiChu có tiến độ). Mã phiếu dạng `BH…`, SĐT tra cứu = SĐT trên đơn.

## 6. Khác
- `danhgiasanpham`: 8–10 đánh giá rải trên 4–5 sản phẩm (từ khách đã mua).
- Kho tri thức chatbot `apps/api/src/knowledge/faq.vi.json`: giao hàng, thanh toán, đổi trả, bảo hành, chính hãng, chọn size cổ tay, bảo dưỡng/thay pin, xuất hóa đơn, liên hệ. **Cùng nguồn** sinh ra các trang tĩnh. Nội dung chính sách là giả định, nhóm xác nhận lại với cửa hàng.
- Hội thoại mẫu: 1 `hoithoai` đã có vài `tinnhan` để xem được trong `/admin/hoi-thoai`.
