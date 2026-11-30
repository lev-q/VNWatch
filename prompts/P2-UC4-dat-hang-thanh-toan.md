# Prompt 2-UC4 – Đặt hàng và thanh toán trực tuyến

**Đọc bắt buộc:** `docs/usecases/04-dat-hang-thanh-toan.md` (13 bước cơ bản, **5 luồng rẽ nhánh**, VOPC, trình tự 1–39), `docs/decisions.md` QĐ-08, QĐ-09, QĐ-10, QĐ-14, `docs/database/enums.md`, `docs/database/seed-spec.md` (mã giảm giá). Ảnh: `docs/diagrams/uc4-*`, `bpmn-1.13-…`, `docs/reference/ref-1.7…`. Đã xong 1A–1D, UC1, UC3.

## 1. Cấu trúc lớp (tên nguyên văn)
- Boundary web: `DatHangForm` (`hienThiTrangDatHang`, `nhapMaGiamGia`, `chonPhuongThucTT`, `capNhatTongThanhToan`, `xacNhanDatHang`, `hienThiMaThanhToan`, `hienThiThanhCong`).
- Boundary api: `CongThanhToanGateway` — `guiYeuCauThanhToan(maDH, soTien)`, `goiAPI(maDH, soTien)`, `nhanKetQuaGiaoDich(maDH, soTien, maGiaoDich, ketQua)`.
- Control: `DatHangController` — `layThongTinDatHang()`, `apDungMaGiamGia(maCode)`, `xacNhanDatHang(thongTin)`, `kiemTraThongTinNhanHang()`, `taoDonHang()`, `guiYeuCauThanhToan()`, `xacThucGiaoDich()`, `luuKetQuaGiaoDich()`.
- Entity: `GioHang.layDanhSachMatHang/xoaMatHangDaDat`, `TaiKhoan.layThongTinDaLuu/luuThongTinNhanHang`, `MaGiamGia.kiemTraMa(maCode, tamTinh)/tangLuotDung`, `SanPham.kiemTraTonKho/truTonKho`, `DonHang.taoDonHang`, `ChiTietDonHang.luuChiTiet`, `ThanhToan.taoThanhToan/luuKetQuaGiaoDich`.
- API: `GET /api/dat-hang/thong-tin` · `POST /api/dat-hang/ma-giam-gia` · `POST /api/dat-hang` (xác nhận) · `GET /api/dat-hang/:maDH/thanh-toan` · `POST /api/thanh-toan/:maDH/thanh-toan-lai` · `POST /api/thanh-toan/vietqr/webhook` · cổng giả lập `/mock-vnpay/*` và `/mock-vietqr/*`.

## 2. Luồng & rẽ nhánh (số bước theo `04-dat-hang-thanh-toan.md`)
**Tiền điều kiện:** đã đăng nhập và giỏ có ≥ 1 sản phẩm (route `/dat-hang` yêu cầu đăng nhập; giỏ rỗng → về `/gio-hang`).

- **Bước 1–2 (hiển thị `DatHangForm`):** `layThongTinDatHang()` gom giỏ + tài khoản. Hiển thị sản phẩm (tên, SL, đơn giá, thành tiền), `tamTinh`, **tự điền sẵn** Họ tên / SĐT / `DiaChiMacDinh` của tài khoản (cho sửa), ô ghi chú, ô mã giảm giá + "Áp dụng", chọn phương thức: **COD** hoặc **Thanh toán trực tuyến** (VietQR động / VNPAY Sandbox).
- **Bước 4 & Rẽ nhánh 2 (mã giảm giá):** "Áp dụng" → `apDungMaGiamGia()` → `MaGiamGia.kiemTraMa(maCode, tamTinh)` kiểm tra: tồn tại · `TrangThai='Hoạt động'` · trong `NgayBatDau`–`NgayHetHan` · `SoLuotDaDung < SoLuotToiDa` · `tamTinh ≥ GiaTriToiThieu`. Hợp lệ → `TienGiam` (QĐ-10) và `capNhatTongThanhToan()`. Không hợp lệ → báo **lý do cụ thể** (không tồn tại / ngừng / chưa đến hạn / hết hạn / hết lượt / chưa đạt giá trị tối thiểu X đ), `TienGiam=0`, cho nhập mã khác hoặc tiếp tục đặt hàng. Bỏ mã được. (Đây chỉ là xem trước; kiểm tra lại ở bước xác nhận.)
- **Bước 5–8 (xác nhận) – toàn bộ bước 17–26 của trình tự nằm trong MỘT transaction:**
  1. `kiemTraThongTinNhanHang()`. **Rẽ nhánh 1:** Họ tên trống, SĐT sai định dạng VN, địa chỉ trống → lỗi **tại từng ô**, không tạo đơn, quay lại bước 3.
  2. `SanPham.kiemTraTonKho(ds)` (khóa dòng `SELECT … FOR UPDATE` hoặc trừ có điều kiện). **Rẽ nhánh 3:** có món không đủ → trả danh sách món + số lượng còn lại, **không tạo đơn**, **không trừ gì**, đưa khách về `/gio-hang` kèm cảnh báo.
  3. Nếu có mã: kiểm tra lại và `tangLuotDung()` bằng `UPDATE … WHERE SoLuotDaDung < SoLuotToiDa`; thất bại → coi như Rẽ nhánh 2 (rollback, báo mã không còn hợp lệ, đơn **chưa** tạo).
  4. `DonHang.taoDonHang()` (`MaDH` theo `enums.md`, `TrangThai='Chờ xác nhận'`, tính lại `TamTinh/TienGiam/TongThanhToan` **ở server**) → `luuChiTiet()` (snapshot `DonGia`, `ThanhTien`) → `truTonKho()` → `luuThongTinNhanHang()` (cập nhật `DiaChiMacDinh`, SĐT) → `GioHang.xoaMatHangDaDat()` → `ThanhToan.taoThanhToan()` (`TrangThai='Chưa thanh toán'`) → ghi `lichsudonhang` (null → `Chờ xác nhận`).
- **Bước 9–13 – thanh toán:**
  - **COD:** giữ `ThanhToan` = `Chưa thanh toán`; `Mailer` ghi email xác nhận đơn (QĐ-14); chuyển thẳng `/dat-hang/thanh-cong/:maDH` ("Đặt hàng thành công").
  - **Trực tuyến:** `guiYeuCauThanhToan()` → `CongThanhToanGateway.goiAPI()`:
    - **VietQR động:** trang `/dat-hang/thanh-toan/:maDH` hiển thị **mã QR** (payload VietQR đúng chuẩn + CRC16, số tiền = `TongThanhToan`, nội dung = `MaDH`), số tiền/nội dung/ngân hàng giả định, đồng hồ đếm ngược 15 phút, và nút sandbox **"Mô phỏng đã chuyển khoản"** / **"Hủy giao dịch"**.
    - **VNPAY Sandbox:** chuyển hướng tới `/mock-vnpay` với bộ tham số `vnp_*` + chữ ký HMAC-SHA512 như VNPAY; trang có nút **thành công / hủy**; quay về `vnp_ReturnUrl` có chữ ký; IPN tương đương gọi `nhanKetQuaGiaoDich()`.
    - Kết quả về `nhanKetQuaGiaoDich()` → `xacThucGiaoDich()`: kiểm tra **chữ ký**, **khớp `MaDH` và `SoTien`**, **idempotent** (cùng `MaGiaoDich` xử lý một lần). Thành công → `luuKetQuaGiaoDich(maGiaoDich, ketQua, 'Đã thanh toán')` (`ThoiGianThanhToan`), **`DonHang.TrangThai` vẫn `Chờ xác nhận`** để admin duyệt; UI tự chuyển (polling/SSE) sang "Đặt hàng thành công" kèm mã đơn, hình thức/trạng thái thanh toán, hướng dẫn tra cứu bằng `MaDH` + SĐT. Sai số tiền/sai chữ ký → không đổi trạng thái, ghi log.
  - **Rẽ nhánh 4 (thất bại / khách hủy thanh toán / cổng không kết nối được):** thông báo thanh toán thất bại; giữ `ThanhToan = Chưa thanh toán` và `DonHang = Chờ xác nhận`; hiện nút **"Thanh toán lại ngay"** (QĐ-09: tái dùng bản ghi, có thể đổi VietQR↔VNPAY) hoặc cho kết thúc để tra cứu sau. Hết 15 phút không thanh toán: đơn **không bị hủy tự động**, vẫn tra cứu và thanh toán lại được. Cổng không phản hồi (mô phỏng bằng `PAYMENT_FORCE_ERROR=true`) → cùng xử lý.
- **Rẽ nhánh 5 (khách hủy đặt hàng):** ở bước 2–5 khách bấm **"Quay lại giỏ hàng"/Hủy** → rời trang, **giỏ hàng giữ nguyên, không tạo đơn, không trừ tồn, không tăng lượt dùng mã**; về `/gio-hang`.

## 3. Ràng buộc
- Chống đặt trùng: nút khóa khi đang gửi + khóa idempotency (`Idempotency-Key`) trên `POST /api/dat-hang`.
- Hai người cùng mua mẫu tồn 1: đúng một người thành công (test đồng thời).
- Webhook VietQR có `X-Signature` HMAC bằng `PAYMENT_WEBHOOK_SECRET`.
- Biến môi trường: `PAYMENT_MODE=sandbox`, `VNPAY_MODE=mock|real`, `PAYMENT_FORCE_ERROR`, `BANK_BIN`, `BANK_ACCOUNT`, `BANK_ACCOUNT_NAME` (giả định, đặt trong `.env.example`).
- Từ "Đặt hàng" đến thông báo thành công (COD) < 5 s; từ trang sản phẩm đến xong đơn ≤ 7 bước thao tác (ghi vào PROGRESS cách đếm).

## Tiêu chí hoàn thành
- [ ] Test API/Controller cho mọi nhánh: cơ bản COD · cơ bản VietQR thành công · VNPAY thành công · **R1** dữ liệu nhận hàng sai · **R2** từng lý do mã sai (hết hạn `HETHAN`, hết lượt `HETLUOT`, ngừng `NGUNGDUNG`, dưới tối thiểu `GIAM500K` với giỏ 2 triệu, không tồn tại) · **R3** thiếu tồn (không tạo đơn, tồn nguyên vẹn) · **R4** thanh toán hủy/thất bại/sai số tiền · **R5** hủy đặt hàng giữ giỏ · giao dịch lặp (idempotent) · đua tồn kho.
- [ ] Sau đơn thành công: `SoLuongTon` giảm đúng; `SoLuotDaDung` +1; giỏ không còn mặt hàng đã đặt; `DiaChiMacDinh` cập nhật; `chitietdonhang.DonGia` = giá lúc đặt (đổi giá SP sau đó không ảnh hưởng đơn).
- [ ] Playwright: đăng nhập `khach2` (chưa có địa chỉ) → giỏ → đặt hàng áp `VNWATCH10` → VietQR → "Mô phỏng đã chuyển khoản" → thành công → tra cứu đơn bằng MaDH + SĐT thấy "Đã thanh toán / Chờ xác nhận"; kịch bản VNPAY hủy → "Thanh toán lại ngay" → thành công.
- [ ] Giá trị `ThanhToan.TrangThai` và `DonHang.TrangThai` đúng tại mỗi nhánh (bảng đối chiếu trong test).
