# UC1 – Tìm kiếm sản phẩm

> Người phụ trách trong nhóm: Lê Văn Quang
> Nguồn: báo cáo mục 1.2.1, 1.2.2, 2.2.1, 2.3.1. **Tài liệu này là nguồn chân lý cho UC.** Khi mâu thuẫn với prompt, theo tài liệu này và `docs/decisions.md`.

## A. Hoạt động nghiệp vụ (khảo sát – mục 1.2.1)

![BPMN](../diagrams/bpmn-1.10-tim-kiem-san-pham.png)

Tại thanh tìm kiếm, khách hàng chọn một trong hai hình thức tìm kiếm: theo từ khoá hoặc theo hình ảnh.

Nếu tìm kiếm theo từ khoá, khách hàng nhập thông tin của chiếc đồng hồ cần tìm (tên sản phẩm, thương hiệu...); hệ thống truy vấn dữ liệu sản phẩm theo từ khoá và hiển thị danh sách sản phẩm phù hợp. Nếu không có sản phẩm nào khớp với từ khoá, hệ thống hiển thị thông báo không có sản phẩm cần tìm kiếm.

Nếu tìm kiếm theo hình ảnh, khách hàng tải lên hoặc chụp ảnh chiếc đồng hồ mình quan tâm. Mô-đun AI Visual Search trích xuất đặc trưng của hình ảnh rồi so sánh với cơ sở dữ liệu ảnh sản phẩm để xác định các sản phẩm tương đồng. Nếu ảnh có sản phẩm tương đồng, mô-đun AI trả về danh sách để hệ thống hiển thị cho khách hàng; nếu không, hệ thống thông báo hình ảnh lỗi/không phù hợp và yêu cầu khách hàng tải lên ảnh khác để tìm kiếm lại.

 *Hình 1.10. Sơ đồ BPMN – Hoạt động Tìm kiếm sản phẩm*

## B. Phương án nhóm đã chọn (mục 1.2.2)

- **Mô tả:** Cho phép khách hàng tra cứu đồng hồ theo từ khóa (tên sản phẩm, thương hiệu, mã sản phẩm), hoặc tải/chụp ảnh mẫu đồng hồ để hệ thống truy vấn các sản phẩm có kiểu dáng tương đồng thông qua công nghệ AI. 

- **Các phương án đề xuất:**

- Phương án 1: Chỉ sử dụng Tìm kiếm bằng cách gõ thông tin của sản phẩm cần tìm (tên sản phẩm, thương hiệu sản phẩm)

- Phương án 2: Chỉ hỗ trợ tìm kiếm bằng hình ảnh dựa trên Mô-đun AI Visual Search.

- Phương án 3: Kết hợp Tìm kiếm từ khóa và Tìm kiếm bằng hình ảnh AI (Hybrid Search). 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Chi phí phát triển thấp, đáp ứng tốt khi khách hàng đã biết rõ tên hoặc mã chiếc đồng hồ, nhưng thất bại khi khách hàng chỉ có hình ảnh mẫu mà không biết thông tin chi tiết của sản phẩm. 

- Phương án 2: Độc đáo nhưng gây bất tiện và gượng ép nếu khách hàng chỉ muốn tìm kiếm nhanh bằng cách gõ chữ.

- Phương án 3: Giải quyết triệt để mọi tình huống mua sắm. Giúp khách hàng tìm kiếm nhanh khi đã có từ khóa, đồng thời hỗ trợ tìm chính xác khi khách hàng chỉ có ảnh chụp mẫu đồng hồ ưa thích trên mạng. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3. Giải pháp này không chỉ tối ưu hóa hành trình mua sắm của khách hàng mà còn tạo nên điểm nhấn công nghệ đột phá cho hệ thống VNWatch.

## C. Mô tả use case (mục 2.2.1)


**1. Mô tả vắn tắt use case:** Use case này cho phép khách hàng tra cứu và tìm kiếm sản phẩm đồng hồ trên website VNWatch thông qua hai hình thức: nhập từ khóa văn bản (tên sản phẩm, thương hiệu...) hoặc tải lên/chụp ảnh mẫu đồng hồ để hệ thống so khớp và gợi ý bằng công nghệ AI Visual Search. 

**2. Luồng sự kiện:**

**2.1 Luồng cơ bản** (đã đánh số lại theo thứ tự trong báo cáo – các luồng rẽ nhánh tham chiếu theo số này)

1. Khách hàng nhấp vào thanh tìm kiếm trên giao diện website.

2. Hệ thống tự động hiển thị danh sách gợi ý từ khóa/sản phẩm nổi bật.

3. Khách hàng nhập thông tin của chiếc đồng hồ cần tìm (tên sản phẩm, thương hiệu...) và xác nhận.

4. Hệ thống truy vấn dữ liệu sản phẩm trong cơ sở dữ liệu theo từ khóa vừa nhập.

5. Hệ thống xác định tìm thấy dữ liệu và hiển thị danh sách sản phẩm khớp với từ khóa.

6. Khách hàng nhấp chọn một sản phẩm ưng ý trong danh sách.

7. Hệ thống truy xuất thông tin chi tiết và hiển thị trang thông tin sản phẩm.

8. Use case kết thúc thành công.

**2.2 Luồng rẽ nhánh**

- Rẽ nhánh 1: Tìm kiếm sản phẩm bằng hình ảnh

- Tại bước 3 của Luồng cơ bản, thay vì nhập chữ, khách hàng chọn tải lên file ảnh có sẵn hoặc chụp ảnh trực tiếp chiếc đồng hồ quan tâm. 

- Hệ thống chuyển tiếp file ảnh sang Mô-đun AI Visual Search. 

- Mô-đun AI thực hiện trích xuất đặc trưng hình ảnh (mặt số, màu sắc, kiểu dây...). 

- Mô-đun AI so sánh đặc trưng vừa trích xuất với cơ sở dữ liệu ảnh sản phẩm. 

- Mô-đun AI xác định ảnh hợp lệ và trả về danh sách các sản phẩm tương đồng. 

- Hệ thống tiếp nhận và hiển thị danh sách sản phẩm theo hình ảnh cho khách hàng. 

- Khách hàng chọn một sản phẩm từ danh sách hiển thị. 

- Luồng xử lý tiếp tục chuyển sang bước 7 của Luồng cơ bản (Truy xuất và hiển thị thông tin sản phẩm). 

- Rẽ nhánh 2: Không tìm thấy sản phẩm khớp từ khóa

- Tại bước 5 của Luồng cơ bản, nếu hệ thống không tìm thấy sản phẩm nào khớp với từ khóa truy vấn, hệ thống hiển thị thông báo "Không có sản phẩm cần tìm kiếm". 

- Use case kết thúc. 

- Rẽ nhánh 3: Hình ảnh tải lên lỗi hoặc không hợp lệ (Lỗi AI)

- Tại bước so sánh ở Rẽ nhánh 1, nếu Mô-đun AI xác định ảnh không hợp lệ (ảnh mờ, lóa hoặc không chứa đồng hồ), Mô-đun AI thực hiện báo lỗi ảnh không phù hợp. 

- Hệ thống tiếp nhận phản hồi lỗi và hiển thị thông báo "Ảnh mờ hoặc không phù hợp vui lòng chụp/tải ảnh khác" cho khách hàng (nội dung cập nhật theo yêu cầu ngày 23/11/2026).

- Khách hàng chọn tải/chụp ảnh mới để thực hiện lại Rẽ nhánh 1 hoặc quay về bước 3 của Luồng cơ bản. 

**3. Các yêu cầu đặc biệt: **Không có

**4. Tiền điều kiện: **Không có

**5. Hậu điều kiện**: Không có

**6. Điểm mở rộng: **Không có



## Đặc tả từ biểu đồ (chép lại thành chữ, nguồn: Hình 2.5 và 2.6)

![Trình tự](../diagrams/uc1-2.5-trinh-tu-tim-kiem.png)
![VOPC](../diagrams/uc1-2.6-vopc-tim-kiem.png)

### Các lớp (VOPC – Hình 2.6)

| Loại | Lớp | Thuộc tính | Phương thức |
|---|---|---|---|
| boundary | `TimKiemSanPhamForm` | tuKhoa, fileAnh, dsGoiY, dsKetQua | nhapVaoThanhTimKiem(), nhapTuKhoa(), taiAnhLen(), hienThiGoiY(), hienThiDanhSach(), chonMotSanPham() |
| boundary | `ChiTietSanPhamForm` | thongTinSanPham | hienThiTrangChiTiet() |
| control | `TimKiemSanPhamController` | tuKhoaTruyVan, dsKetQua | layGoiY(), timKiem(), timKiemBangAnh(), xemChiTiet() |
| entity | `SanPham` | maSP, tenSP, thuongHieu, maDM, kieuMay, chatLieuDay, giaGoc, giaBan, soLuongTon, hinhAnh, thongSoChiTiet, trangThai | laySanPhamNoiBat(), timSanPham(), layDanhSachTheoMa(), layChiTiet() (+ getter/setter) |
| entity | `HinhAnhSanPham` | maHinhAnh, maSanPham, duongDan, thuTu, dacTrungAnh | soKhopVectorDacTrung() |

Quan hệ: Form 1–1 Controller; Controller 1–* SanPham; Controller 1–* HinhAnhSanPham; SanPham 1–* HinhAnhSanPham.

### Chuỗi thông điệp (Hình 2.5)

| # | Từ → Đến | Thông điệp |
|---|---|---|
| 1 | KhachHang → TimKiemSanPhamForm | nhapVaoThanhTimKiem() |
| 2 | Form → Controller | layGoiY() |
| 3 | Controller → SanPham | laySanPhamNoiBat() |
| 4 | SanPham → Controller | dsGoiY |
| 5 | Controller → Form | hienThiGoiY() |
| 6 | KhachHang → Form | nhapTuKhoa() |
| 7 | Form → Controller | timKiem() |
| 8 | Controller → SanPham | timSanPham() |
| 9 | SanPham → Controller | dsSanPham |
| 10 | Controller → Form | hienThiDanhSach() |
| 11 | KhachHang → Form | taiAnhLen() |
| 12 | Form → Controller | timKiemBangAnh() |
| 13 | Controller → HinhAnhSanPham | soKhopVectorDacTrung() |
| 14 | HinhAnhSanPham → Controller | dsMaSP |
| 15 | Controller → SanPham | layDanhSachTheoMa() |
| 16 | SanPham → Controller | dsSanPham |
| 17 | Controller → Form | hienThiDanhSach() |
| 18 | KhachHang → Form | chonMotSanPham() |
| 19 | Form → Controller | xemChiTiet() |
| 20 | Controller → SanPham | layChiTiet() |
| 21 | SanPham → Controller | thongTinSanPham |
| 22 | Controller → ChiTietSanPhamForm | hienThiTrangChiTiet() |

Lưu ý: biểu đồ chỉ vẽ luồng thành công. Ba nhánh lỗi (rỗng / ảnh lỗi / không phải đồng hồ) lấy từ phần mô tả use case phía trên.

