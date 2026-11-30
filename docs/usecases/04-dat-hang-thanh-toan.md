# UC4 – Đặt hàng và thanh toán trực tuyến

> Người phụ trách trong nhóm: Đỗ Huy Hoàng
> Nguồn: báo cáo mục 1.2.1, 1.2.2, 2.2.4, 2.3.4. **Tài liệu này là nguồn chân lý cho UC.** Khi mâu thuẫn với prompt, theo tài liệu này và `docs/decisions.md`.

## A. Hoạt động nghiệp vụ (khảo sát – mục 1.2.1)

![BPMN](../diagrams/bpmn-1.13-dat-hang-thanh-toan.png)

Khi có nhu cầu mua hàng, khách hàng truy cập giỏ hàng, kiểm tra lại danh sách sản phẩm rồi chọn “Đặt hàng”. Hệ thống yêu cầu khách hàng chọn/nhập địa chỉ giao hàng, chọn hình thức thanh toán (COD hoặc thanh toán trực tuyến) và có thể áp dụng mã giảm giá.

Sau khi khách hàng xác nhận, hệ thống kiểm tra lại tồn kho. Nếu còn đủ hàng, hệ thống tạo đơn hàng mới, trừ tồn kho ngược lại, hệ thống thông báo hết hàng và dừng quá trình đặt hàng. 

 *Hình 1.13. Sơ đồ BPMN – Hoạt động đặt hàng và thanh toán trực tuyến*

## B. Phương án nhóm đã chọn (mục 1.2.2)

- **Mô tả:** Khi khách hàng chọn "Đặt hàng", hệ thống thu thập thông tin nhận hàng, áp dụng mã giảm giá, chọn hình thức thanh toán (COD hoặc Online), kiểm tra tồn kho, tạo đơn hàng mới, trừ tồn kho.

- **Các phương án đề xuất:**

- Phương án 1: Chỉ hỗ trợ Thanh toán khi nhận hàng (COD). 

- Phương án 2: Bắt buộc khách hàng chuyển khoản thủ công qua số tài khoản ngân hàng và chờ kiểm tra tay. 

- Phương án 3: Tích hợp Đa phương thức: Thanh toán COD kết hợp Thanh toán trực tuyến tạo mã VietQR động / Cổng VNPAY sandbox. 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Đơn giản, tạo niềm tin cho người mua nhưng cửa hàng gặp rủi ro tỷ lệ hủy/bùng hàng cao. 

- Phương án 2: Tốn thời gian đối soát thủ công, dễ nhầm lẫn nội dung chuyển khoản khiến đơn hàng bị chậm xử lý.

- Phương án 3: Mã VietQR động tự động điền chính xác 100% số tiền và nội dung đơn hàng, xác nhận đơn tự động ngay khi thanh toán thành công, xử lý trơn tru cho cả người mua lẫn người bán. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3 để tối ưu quy trình xử lý đơn, giảm sai sót và phù hợp với thói quen thanh toán quét mã QR hiện nay tại Việt Nam.

## C. Mô tả use case (mục 2.2.4)

### VietQR đối soát thủ công (QĐ-21, cập nhật 23/11/2026)

- Khi `VIETQR_MODE=manual`, khách chuyển tiền thật tới tài khoản đã cấu hình. Trang thanh toán hiển thị ngân hàng, chủ tài khoản, số tài khoản, số tiền và nội dung là mã đơn; không có nút mô phỏng, không tự xác nhận tiền về.
- Admin mở chi tiết đơn trong trang quản lý đơn hàng và bấm trực tiếp **Xác nhận đã nhận tiền**; không có bước nhập số tiền/mã giao dịch hoặc đánh dấu đối chiếu. Nhân viên và khách hàng không có quyền gọi thao tác này.
- Máy chủ chỉ chấp nhận đơn VietQR thủ công chưa hủy, còn chờ thanh toán, lấy số tiền từ đơn và bản ghi thanh toán đã lưu. Ghi trạng thái thanh toán, thời điểm, lịch sử/người xử lý trong transaction, giữ mã tham chiếu hệ thống; bấm lặp/đồng thời không ghi thêm lịch sử. Đơn vẫn chờ xác nhận để quản trị xử lý theo thực tế.
- Khách không tự hủy/đổi phương thức vì QR ngân hàng không thể bị thu hồi bởi website. Cửa hàng đối soát trước khi hủy đơn chưa nhận tiền. Hệ thống chặn hủy/hoàn tiền mô phỏng cho đơn đã nhận tiền thật; hoàn tiền thực tế cần xử lý riêng.
- Mở rộng `QuanTriController.xacNhanThanhToan()` phục vụ thao tác quản trị. API `POST /api/admin/don-hang/:maDH/xac-nhan-thanh-toan` không yêu cầu body, kiểm tra vai trò Admin ở máy chủ và không sử dụng số tiền/mã giao dịch do client gửi.

Theo QĐ-03 cập nhật ngày 23/11/2026, nút **Mua ngay** mở trang đặt hàng với riêng sản phẩm và số lượng được chọn, không ghi vào giỏ hàng. Luồng này dùng cùng các bước kiểm tra giá, mã giảm giá, tồn kho và transaction tạo đơn; bỏ bước xóa giỏ khi đặt thành công. Luồng **Đặt hàng** từ giỏ tiếp tục xử lý và xóa giỏ theo mô tả dưới đây.

**1. Mô tả vắn tắt**: Use case này cho phép khách hàng kiểm tra sản phẩm trong giỏ hàng, nhập thông tin giao hàng, áp dụng mã giảm giá, lựa chọn phương thức thanh toán và hoàn tất việc đặt mua sản phẩm trên hệ thống VNWatch.

**2. Luồng sự kiện**

**2.1 Luồng cơ bản** (đã đánh số lại theo thứ tự trong báo cáo – các luồng rẽ nhánh tham chiếu theo số này)

1. Khách hàng truy cập trang Giỏ hàng, kiểm tra lại danh sách sản phẩm và nhấn nút “Đặt hàng”.

2. Hệ thống hiển thị trang Đặt hàng gồm: danh sách sản phẩm (tên, số lượng, đơn giá, thành tiền), tạm tính, thông tin nhận hàng (thành viên được điền sẵn thông tin đã lưu), ô nhập mã giảm giá và lựa chọn hình thức thanh toán (COD hoặc thanh toán trực tuyến).

3. Khách hàng chọn hoặc nhập địa chỉ giao hàng (họ tên, số điện thoại, địa chỉ nhận hàng) và chọn hình thức thanh toán (COD hoặc thanh toán trực tuyến).

4. Nếu có mã giảm giá, khách hàng nhập mã và nhấn “Áp dụng”. Hệ thống kiểm tra mã (tồn tại, còn hạn, còn lượt sử dụng và đạt giá trị tối thiểu), tính số tiền giảm và cập nhật tổng thanh toán.

5. Khách hàng nhấn “Xác nhận đặt hàng”.

6. Hệ thống kiểm tra tính hợp lệ của thông tin nhận hàng.

7. Hệ thống kiểm tra lại số lượng tồn kho của từng sản phẩm trong giỏ hàng.

8. Nếu tất cả sản phẩm đủ số lượng, hệ thống tạo đơn hàng mới với mã đơn hàng và trạng thái “Chờ xác nhận”, lưu chi tiết đơn hàng (đơn giá tại thời điểm đặt), trừ số lượng tồn kho tương ứng, ghi nhận lượt sử dụng mã giảm giá (nếu có), lưu thông tin nhận hàng của khách để dùng cho lần đặt sau và xóa các sản phẩm đã đặt khỏi giỏ hàng.

9. Hệ thống ghi nhận thông tin thanh toán của đơn hàng theo hình thức đã chọn. Nếu khách hàng chọn COD, hệ thống ghi nhận trạng thái thanh toán là “Chưa thanh toán” (thu tiền khi giao hàng) và chuyển sang bước 13. Nếu khách hàng chọn thanh toán trực tuyến, hệ thống chuyển sang bước 10.

10. Hệ thống gửi yêu cầu đến cổng thanh toán, tạo mã VietQR động (tự động điền chính xác số tiền và nội dung là mã đơn hàng) hoặc đường dẫn thanh toán VNPAY Sandbox và hiển thị cho khách hàng.

11. Khách hàng quét mã VietQR hoặc thực hiện thanh toán trên cổng VNPAY Sandbox và xác nhận giao dịch.

12. Cổng thanh toán gửi kết quả giao dịch về hệ thống. Hệ thống xác thực thông tin giao dịch, đối chiếu mã đơn hàng và số tiền. Nếu thanh toán thành công, hệ thống tự động cập nhật trạng thái thanh toán thành “Đã thanh toán”, không cần đối soát thủ công; đơn hàng vẫn ở trạng thái “Chờ xác nhận” để admin kiểm tra và xác nhận theo use case Quản lý đơn hàng.

13. Hệ thống hiển thị trang “Đặt hàng thành công” kèm mã đơn hàng, thông tin đơn hàng, hình thức và trạng thái thanh toán, cùng hướng dẫn tra cứu đơn hàng bằng mã đơn hàng và số điện thoại. Use case kết thúc.

**2.2 Luồng rẽ nhánh**

- Luồng rẽ nhánh 1 – Thông tin nhận hàng không hợp lệ:
Nếu thông tin nhận hàng không hợp lệ (tại bước 6), hệ thống thông báo lỗi và yêu cầu khách hàng chỉnh sửa thông tin, sau đó quay lại bước 5.

- Luồng rẽ nhánh 2 – Mã giảm giá không hợp lệ (tại bước 4), hệ thống thông báo lỗi, không áp dụng giảm giá. Khách hàng có thể nhập mã khác hoặc bỏ qua và tiếp tục đặt hàng.

- Luồng rẽ nhánh 3 – Sản phẩm không đủ tồn kho hoặc không đủ số lượng (tại bước 7), hệ thống thông báo số lượng còn lại, không tạo đơn hàng và đưa khách hàng về Giỏ hàng để điều chỉnh.

- Luồng rẽ nhánh 4 – Khi thanh toán trực tuyến chưa thành công, hệ thống hiển thị “Chờ thanh toán”. Khách có thể chọn “Hủy thanh toán” để kết thúc lần thanh toán và quay lại trang đặt hàng chọn phương thức mới cho cùng đơn. Nếu đã nhận tiền, quản trị xác nhận theo tình trạng thực tế. Hủy đơn và xử lý hoàn tiền theo QĐ-18.

- Luồng rẽ nhánh 5 – Khách hàng hủy đặt hàng (tại bước 2–5), hệ thống giữ nguyên giỏ hàng, không tạo đơn hàng và kết thúc use case.

**3. Điều kiện đặc biệt**: Không có.

**4. Tiền điều kiện:** Khách hàng đã đăng nhập vào trang web và có ít nhất một sản phẩm trong giỏ hàng.

**5. Hậu điều kiện:** Đơn hàng được tạo với trạng thái “Chờ xác nhận”, trạng thái thanh toán được ghi nhận tương ứng với phương thức thanh toán và các sản phẩm đã đặt được xóa khỏi giỏ hàng.

**6. Điểm mở rộng:** Không có.



## Đặc tả từ biểu đồ (chép lại thành chữ, nguồn: Hình 2.11 và 2.12)

![Trình tự](../diagrams/uc4-2.11-trinh-tu-dat-hang.png)
![VOPC](../diagrams/uc4-2.12-vopc-dat-hang.png)

### Các lớp (VOPC – Hình 2.12)

| Loại | Lớp | Thuộc tính | Phương thức |
|---|---|---|---|
| boundary | `DatHangForm` | dsSanPham, tamTinh, thongTinNhanHang, maCode, phuongThucTT, maDH, trangThaiThanhToan | hienThiTrangDatHang(), nhapMaGiamGia(), chonPhuongThucTT(), capNhatTongThanhToan(), xacNhanDatHang(), hienThiMaThanhToan(), hienThiThanhCong() |
| boundary | `CongThanhToanGateway` | merchantId, endpointUrl | guiYeuCauThanhToan(), goiAPI(), nhanKetQuaGiaoDich() |
| control | `DatHangController` | maDH, tienGiam, tongThanhToan | layThongTinDatHang(), apDungMaGiamGia(), xacNhanDatHang(), kiemTraThongTinNhanHang(), taoDonHang(), guiYeuCauThanhToan(), xacThucGiaoDich(), luuKetQuaGiaoDich() |
| entity | `GioHang` | maTK, maSP, soLuong | layDanhSachMatHang(), xoaMatHangDaDat() |
| entity | `TaiKhoan` | maTK, hoTen, soDienThoai, diaChiMacDinh | layThongTinDaLuu(), luuThongTinNhanHang() |
| entity | `MaGiamGia` | maCode, loaiGiam, giaTriGiam, giaTriToiThieu, ngayBatDau, ngayHetHan, soLuotToiDa, soLuotDaDung, trangThai | kiemTraMa(), tangLuotDung() |
| entity | `SanPham` | maSP, tenSP, giaBan, soLuongTon | kiemTraTonKho(), truTonKho() |
| entity | `DonHang` | maDH, maTK, hoTenNhan, soDienThoaiNhan, diaChiNhan, ghiChu, maCode, tamTinh, tienGiam, tongThanhToan, trangThai, ngayDat, maNguoiXuLy | taoDonHang() |
| entity | `ChiTietDonHang` | maDH, maSP, soLuong, donGia, thanhTien | luuChiTiet() |
| entity | `ThanhToan` | maTT, maDH, phuongThuc, soTien, trangThai, maGiaoDich, ketQuaGiaoDich, thoiGianThanhToan, ngayTao | taoThanhToan(), luuKetQuaGiaoDich() |
| actor | `CongThanhToan` | – | (VietQR / VNPAY Sandbox bên ngoài) |

### Chuỗi thông điệp (Hình 2.11)

| # | Từ → Đến | Thông điệp |
|---|---|---|
| 1 | KhachHang → DatHangForm | nhấn "Đặt hàng" |
| 2 | Form → Controller | layThongTinDatHang() |
| 3–4 | Controller → GioHang | layDanhSachMatHang(maTK) → dsSanPham, tamTinh |
| 5–6 | Controller → TaiKhoan | layThongTinDaLuu(maTK) → hoTen, sdt, diaChiMacDinh |
| 7 | Controller → Form | hienThiTrangDatHang() |
| 8 | Form → KhachHang | hiển thị DS SP, tạm tính, TT nhận hàng |
| 9 | KhachHang → Form | chọn/nhập địa chỉ, chọn hình thức TT |
| **opt** | **[Có mã giảm giá]** | |
| 10 | KhachHang → Form | nhập mã giảm giá, nhấn "Áp dụng" |
| 11 | Form → Controller | apDungMaGiamGia(maCode) |
| 12–13 | Controller → MaGiamGia | kiemTraMa(maCode, tamTinh) → tienGiam |
| 14 | Controller → Form | capNhatTongThanhToan(tienGiam, tongTT) |
| 14.1 | Form → KhachHang | hiển thị tổng thanh toán mới |
| 15 | KhachHang → Form | nhấn "Xác nhận đặt hàng" |
| 16 | Form → Controller | xacNhanDatHang(thongTin) |
| 17 | Controller → Controller | kiemTraThongTinNhanHang() |
| 18–19 | Controller → SanPham | kiemTraTonKho(dsSanPham) → conDuTonKho |
| 20 | Controller → DonHang | taoDonHang(thongTin) → 20.1 maDH |
| 21 | Controller → ChiTietDonHang | luuChiTiet(maDH, dsSanPham, donGia) |
| 22 | Controller → SanPham | truTonKho(dsSanPham) |
| 23 | Controller → MaGiamGia | tangLuotDung(maCode) |
| 24 | Controller → TaiKhoan | luuThongTinNhanHang() |
| 25 | Controller → GioHang | xoaMatHangDaDat(maTK) |
| 26 | Controller → ThanhToan | taoThanhToan(maDH, phuongThuc, soTien) |
| **opt** | **[Thanh toán trực tuyến]** | |
| 27 | Controller → CongThanhToanGateway | guiYeuCauThanhToan(maDH, soTien) |
| 28 | Gateway → CongThanhToan | goiAPI(maDH, soTien) |
| 29–30 | CongThanhToan → Gateway → Controller | return maVietQR / urlVNPAY |
| 31 | Controller → Form | hienThiMaThanhToan(maVietQR / urlVNPAY) |
| 32 | Form → KhachHang | hiển thị mã VietQR / VNPAY |
| 33 | KhachHang → CongThanhToan | quét mã / thanh toán, xác nhận |
| 34 | CongThanhToan → Gateway | ketQuaGiaoDich(maDH, soTien, maGiaoDich, ketQua) |
| 35 | Gateway → Controller | nhanKetQuaGiaoDich(maDH, soTien, maGiaoDich, ketQua) |
| 36 | Controller → Controller | xacThucGiaoDich() |
| 37 | Controller → ThanhToan | luuKetQuaGiaoDich(maGiaoDich, ketQuaGiaoDich, "DaThanhToan") |
| 38 | Controller → Form | return ketQuaDatHang(maDH) |
| 39 | Form → Form | hienThiThanhCong(maDH) |

**Thứ tự nghiệp vụ bắt buộc** (bước 17 → 26): kiểm tra thông tin → kiểm tra tồn → tạo đơn → lưu chi tiết (snapshot đơn giá) → trừ tồn → tăng lượt dùng mã → lưu thông tin nhận hàng → xóa mặt hàng đã đặt khỏi giỏ → tạo bản ghi thanh toán. Tất cả bước 17–26 nằm trong **một transaction**.

Biểu đồ không vẽ: nhánh 1–5 (lỗi, hủy). Xem phần mô tả use case.

