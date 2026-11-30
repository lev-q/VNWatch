# Prompt 1D – Khu quản trị `/admin`: đơn hàng, khách hàng, danh mục, dashboard (trừ Quản lý sản phẩm)

Đọc: `AGENTS.md`, báo cáo mục 1.2.1 phần **9. Quản lý danh mục, 10. Quản lý đơn hàng, 11. Quản lý khách hàng, 12. Thống kê và báo cáo**; `docs/decisions.md` (QĐ-09, 11, 12); `docs/database/enums.md`. Đã xong 1A–1C. **Không làm** UC5 Quản lý sản phẩm (Prompt 2-UC5) và màn hội thoại chatbot (Prompt 2-UC2): chỉ để mục menu trỏ tới trang "Sắp có".

## Việc cần làm
1. **Layout `/admin`:** sidebar (Dashboard, Quản lý danh mục, Quản lý sản phẩm*, Quản lý đơn hàng, Quản lý khách hàng, Hội thoại*), header hiện người dùng, responsive. Bảng dùng chung có tìm kiếm, phân trang, trạng thái rỗng/lỗi. (*Chừa chỗ.)
2. **Quản lý đơn hàng `/admin/don-hang`** (Admin + NhanVien):
   - Danh sách theo thời gian đặt mới nhất, lọc theo trạng thái, tìm theo mã đơn hoặc SĐT.
   - Chi tiết đơn: khách, địa chỉ, sản phẩm, hình thức & trạng thái thanh toán, lịch sử chuyển trạng thái.
   - **Luồng trạng thái chỉ đi tiến:** `Chờ xác nhận → Đã xác nhận → Đang đóng gói → Đang vận chuyển → Hoàn thành`; `Hủy` được từ mọi trạng thái trước `Hoàn thành`. Chặn bước nhảy/đi lùi ở **server**. Đơn thanh toán trực tuyến: hiển thị trạng thái thanh toán để người xử lý kiểm tra trước khi xác nhận.
   - Mỗi lần đổi: ghi `lichsudonhang` (trạng thái cũ/mới, `MaTKXuLy`, thời gian, ghi chú), cập nhật `donhang.MaNguoiXuLy/NgayCapNhat`.
   - **Hủy đơn** (trong transaction): hoàn lại `SoLuongTon` cho từng dòng; nếu `thanhtoan.TrangThai='Đã thanh toán'` → `Đã hoàn tiền` (QĐ-09) và ghi chú trong lịch sử; không giảm lượt dùng mã. Hủy chỉ một lần (idempotent).
   - **Hoàn thành**: cộng `TongChiTieu` cho khách và tính lại `NhomKhachHang` (QĐ-12); với đơn COD đặt `thanhtoan` = `Đã thanh toán`; **tạo phiếu bảo hành** cho từng sản phẩm (mỗi chiếc một dòng `baohanh` với `SoThuTu`, `NgayBatDau` = hôm nay, `NgayHetHan` theo `ThongSoChiTiet.thoiHanBaoHanh`, `MaPhieu` đúng định dạng).
   - **In hóa đơn** (đơn từ `Đã xác nhận` trở đi): sinh PDF khổ A5/A4 (tên cửa hàng, MaDH, khách, bảng sản phẩm, tạm tính, giảm giá, tổng) và với đơn đã thanh toán lưu bản sao vào `storage/invoices/<MaDH>.pdf` (yêu cầu sao lưu hóa đơn).
3. **Quản lý khách hàng `/admin/khach-hang`** (Admin): danh sách (họ tên, email, SĐT, ngày đăng ký, tổng chi tiêu, nhóm, trạng thái), tìm theo tên/email/SĐT; chi tiết + lịch sử giao dịch; **Khóa tài khoản / Mở khóa** (hộp thoại xác nhận, đổi `TrangThai`, tài khoản khóa không đăng nhập được, lịch sử giữ nguyên). Không cho khóa chính mình hay Admin khác.
4. **Quản lý danh mục `/admin/danh-muc`** (Admin): cây phân cấp (danh mục – danh mục con), số sản phẩm mỗi danh mục; thêm/sửa/xóa/sắp xếp lại `ThuTuHienThi` (kéo thả hoặc nút lên/xuống). Kiểm tra: không trống, **không trùng tên trong cùng cấp**, không chọn chính nó/con của nó làm cha. **Xóa**: nếu còn danh mục con hoặc sản phẩm → từ chối và yêu cầu chuyển sang danh mục khác; nếu không → hộp thoại xác nhận rồi xóa. Thay đổi hiện ngay trên menu và bộ lọc của web.
5. **Dashboard `/admin` + báo cáo:**
   - Bộ chọn khoảng thời gian: Hôm nay / 7 ngày / Tháng này / Tùy chọn.
   - Thẻ số liệu & biểu đồ: doanh thu (chỉ đơn `Hoàn thành` hoặc đã thanh toán – ghi rõ định nghĩa trên UI), **số đơn theo trạng thái**, **sản phẩm bán chạy** (top 5), **hiệu quả AI**: số lượt tương tác chatbot (đếm từ `tinnhan` do `KhachHang` gửi) và số lượt tìm kiếm bằng hình ảnh (đếm sự kiện `visual_search` từ `EventLogger`; hiện =0 cho tới khi làm UC1).
   - Không có dữ liệu trong khoảng đã chọn → `THONG_KE_KHONG_DU_LIEU`.
   - **Xuất báo cáo** Excel (`.xlsx`, `exceljs`) và PDF theo đúng dữ liệu đang hiển thị.
6. **Nhật ký thao tác:** `AuditLogger` ghi (ai, khi nào, hành động, giá trị cũ/mới) cho đổi trạng thái đơn (bổ sung ngoài `lichsudonhang`), khóa/mở khóa tài khoản, thay đổi danh mục.

## Tiêu chí hoàn thành
- [ ] Test API: luồng trạng thái hợp lệ/không hợp lệ; hủy đơn hoàn tồn kho **và** hoàn tiền với `DHSEED0002`; hủy hai lần không hoàn tồn kho hai lần; hoàn thành đơn sinh đúng số phiếu bảo hành và cộng `TongChiTieu`.
- [ ] Test quyền: NhanVien không vào được khách hàng/danh mục/dashboard (403); Admin vào được tất cả.
- [ ] Xóa danh mục còn sản phẩm bị chặn; tạo trùng tên cùng cấp bị chặn.
- [ ] Dashboard hiển thị đúng số liệu seed; xuất Excel/PDF mở được và khớp số trên màn hình; khoảng không có dữ liệu hiện thông báo.
- [ ] Playwright: Admin đăng nhập → duyệt `DHSEED0001` qua các trạng thái → In hóa đơn → khách tra cứu đơn thấy tiến độ mới.
