# Prompt 2-UC1 – Tìm kiếm sản phẩm (từ khóa + gợi ý + AI Visual Search)

**Đọc bắt buộc trước khi viết code:** `docs/usecases/01-tim-kiem-san-pham.md` (mô tả use case, bảng lớp VOPC, chuỗi thông điệp 1–22), `docs/decisions.md` QĐ-05, QĐ-06, QĐ-11, `docs/thong-bao-nguyen-van.md`. Ảnh: `docs/diagrams/uc1-2.5-…png`, `uc1-2.6-…png`, `bpmn-1.10-…png`. Đã xong 1A–1D.

## Phạm vi
Hoàn thiện UC1 theo đúng VOPC (Hình 2.6) và trình tự (Hình 2.5). Đây là chức năng được chấm kỹ: **từng hàm, từng bước, từng nhánh phải có thật trong code và có test.**

## 1. Cấu trúc lớp (tên nguyên văn)
- Boundary (web): `TimKiemSanPhamForm` (`nhapVaoThanhTimKiem`, `nhapTuKhoa`, `taiAnhLen`, `hienThiGoiY`, `hienThiDanhSach`, `chonMotSanPham`), `ChiTietSanPhamForm.hienThiTrangChiTiet` (dùng lại trang 1B).
- Control (api): `TimKiemSanPhamController` — `layGoiY()`, `timKiem(tuKhoa)`, `timKiemBangAnh(file)`, `xemChiTiet(maSP)`.
- Entity: `SanPham` — `laySanPhamNoiBat()`, `timSanPham(tuKhoa)`, `layDanhSachTheoMa(dsMaSP)`, `layChiTiet(maSP)`; `HinhAnhSanPham` — `soKhopVectorDacTrung(vectorTruyVan)` trả `dsMaSP` xếp theo độ tương đồng.
- Dịch vụ: `FeatureExtractor` (giao diện) với `MauHashExtractor` (mặc định) và `ClipExtractor` (tùy chọn) – QĐ-06; `ImageQualityChecker`.
- API: `GET /api/tim-kiem/goi-y` · `GET /api/tim-kiem?q=` · `POST /api/tim-kiem/hinh-anh` (multipart, trường `anh`, ≤ 5 MB, jpeg/png/webp) · `GET /api/san-pham/:maSP`.

## 2. Luồng cơ bản và rẽ nhánh (đánh số theo tài liệu UC)
- **Bước 1–2 – gợi ý tức thì:** khi khách **focus/nhấp** vào ô tìm kiếm (chưa gõ gì) → `layGoiY()` → `SanPham.laySanPhamNoiBat()`; hiển thị dưới ô tìm kiếm: các từ khóa phổ biến (thương hiệu/dòng bán chạy) + 4–6 mẫu nổi bật (thẻ nhỏ: ảnh, tên, giá). Chọn một gợi ý = tìm theo từ khóa đó hoặc mở chi tiết nếu là sản phẩm.
- **Bước 3–5 – tìm từ khóa:** khách gõ tên đồng hồ, **mã SP** hoặc thương hiệu rồi Enter/nút Tìm → `timKiem()` → `SanPham.timSanPham()`. Tìm **không phân biệt hoa thường và dấu tiếng Việt** (`dong ho nam seiko` khớp `Đồng hồ Nam Seiko`), nhiều từ khóa = AND, chỉ trả sản phẩm `Đang kinh doanh`, sắp xếp theo độ khớp. Có kết quả → trang `/tim-kiem?q=` hiển thị danh sách. (Có thể thêm gợi ý khi gõ, debounce 250 ms, nhưng bước 2 là bắt buộc.)
- **Bước 6–7:** chọn một mẫu → `xemChiTiet()` → `SanPham.layChiTiet()` → mở `ChiTietSanPhamForm` (trang chi tiết).
- **Rẽ nhánh 2 – không có kết quả từ khóa:** `timSanPham()` trả rỗng → hiển thị đúng `TIM_KIEM_KHONG_THAY` ("Không có sản phẩm cần tìm kiếm"); use case kết thúc (cho phép tìm lại).
- **Rẽ nhánh 1 – tìm bằng hình ảnh:** cạnh ô tìm kiếm có nút ảnh: `<input type="file" accept="image/*" capture="environment">` (chọn file **hoặc chụp** trên điện thoại; trên desktop có kéo thả). Tải lên → `timKiemBangAnh()`:
  1. Kiểm tra chất lượng (`ImageQualityChecker`): đọc được ảnh, định dạng hợp lệ, ≤ 5 MB, **không quá mờ** (phương sai Laplacian dưới ngưỡng `VS_BLUR_MIN`), **không cháy sáng/quá tối** (tỉ lệ pixel bão hòa/ tối vượt `VS_EXPOSURE_MAX`).
  2. Trích đặc trưng (mặt số, màu sắc, kiểu dây) → vector.
  3. `HinhAnhSanPham.soKhopVectorDacTrung()` so với `DacTrungAnh` của **mọi ảnh** sản phẩm (kể cả sản phẩm `Tạm ẩn` bị loại khỏi kết quả), gộp theo `MaSP` lấy điểm cao nhất, lấy top 8 có điểm ≥ `VS_MIN_SCORE`.
  4. `SanPham.layDanhSachTheoMa(dsMaSP)` → hiển thị danh sách "Đồng hồ tương đồng" kèm % giống; chọn một mẫu → quay lại bước 7.
- **Rẽ nhánh 3 – ảnh lỗi/không hợp lệ:** nếu ở bất kỳ bước kiểm tra nào ở (1) thất bại, **hoặc** điểm cao nhất < `VS_MIN_SCORE` (ảnh không chứa đồng hồ/không phù hợp) → API trả `422 {code:"ANH_LOI", message:"Thông báo hình ảnh lỗi và tải ảnh khác"}`; UI hiện đúng thông báo `ANH_LOI` và **mở lại ngay** bộ chọn/chụp ảnh mới (hoặc cho gõ từ khóa – "quay về bước 3").
- Ghi `EventLogger` sự kiện `visual_search` (kết quả: `ok|anh_loi`, thời gian xử lý) và `tim_kiem_tu_khoa` – Dashboard 1D đã đọc.

## 3. Tính `DacTrungAnh`
- Viết `pnpm seed:features`: tính vector cho **mọi** dòng `hinhanhsanpham` (JSON đúng dạng ở `enums.md`), và gọi tự động cuối `db:reset`. Khi UC5 thêm/sửa ảnh sản phẩm, phải gọi cùng `FeatureExtractor` (xuất hàm `tinhDacTrungAnh(buffer)` dùng chung).
- `MauHashExtractor`: resize 128×128 nền trắng, histogram HSV (vd 8×4×4) chuẩn hóa + dHash 64 bit + 3 đặc trưng màu vùng mặt số (tâm) / vùng dây (trên-dưới) → vector chuẩn hóa L2; điểm = cosine (có trọng số màu mặt số/dây). Ngưỡng đặt trong `.env` (`VS_BLUR_MIN`, `VS_EXPOSURE_MAX`, `VS_MIN_SCORE`) với giá trị mặc định **được hiệu chỉnh bằng bộ ảnh test** (xem dưới), ghi giá trị chọn và cách chọn vào `docs/PROGRESS.md`.

## 4. Bộ ảnh kiểm thử (tạo trong `apps/api/test/fixtures/images/`)
`dong-ho-hop-le-*.jpg` (biến thể của ảnh sản phẩm seed: xoay nhẹ, đổi sáng, cắt bớt) · `anh-mo.jpg` · `anh-chay-sang.jpg` · `khong-phai-dong-ho.jpg` (phong cảnh/gradient) · `tep-gia.jpg` (file văn bản đổi đuôi) · `qua-lon.jpg` (> 5 MB).

## 5. Ràng buộc
- Không gọi dịch vụ ngoài ở chế độ mặc định. Giới hạn tốc độ `POST /api/tim-kiem/hinh-anh` (10 lần/phút/IP). File tải lên xử lý trong bộ nhớ hoặc xóa ngay sau xử lý, không lưu vĩnh viễn.
- Tìm từ khóa phải < 3 s với 100 sản phẩm (tạo thêm script sinh 100 sản phẩm demo để đo, **không** để lại trong seed chính).

## Tiêu chí hoàn thành (chạy được cả 5 kịch bản, có test tự động)
- [ ] K1 gợi ý: focus ô tìm kiếm hiện gợi ý (từ khóa + mẫu nổi bật) trước khi gõ.
- [ ] K2 từ khóa có kết quả (`seiko`, `SK-001`, `dong ho nu`) → danh sách đúng → mở chi tiết.
- [ ] K3 từ khóa không có (`xyzabc`) → hiện đúng `Không có sản phẩm cần tìm kiếm`.
- [ ] K4 ảnh hợp lệ (biến thể ảnh của SK-001) → SK-001 nằm trong top 3, mở được chi tiết.
- [ ] K5 ảnh lỗi (mờ / cháy sáng / không phải đồng hồ / file giả / quá lớn) → hiện đúng `Thông báo hình ảnh lỗi và tải ảnh khác` và có thể chọn ảnh khác ngay.
- [ ] Test đơn vị cho 4 hàm Entity và 4 hàm Controller; Supertest cho 3 endpoint; Playwright cho K1–K5 (ảnh qua `setInputFiles`).
- [ ] Sản phẩm `Tạm ẩn`/`Ngừng kinh doanh` không bao giờ xuất hiện trong kết quả. Thời gian trả kết quả đo và ghi vào PROGRESS.
