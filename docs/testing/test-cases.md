# Testcase theo use case

Các dòng **Đạt** đã được kiểm tra bằng Vitest/Supertest hoặc Playwright trên MariaDB 11.4. Một bài test tự động có thể kiểm nhiều testcase. [API](../../apps/api/test/flows.test.ts) · [Trình duyệt](../../e2e/tich-hop.spec.ts)

| Mã | Điều kiện và thao tác | Kết quả mong đợi | Kết quả thực tế |
| --- | --- | --- | --- |
| TC-UC1-01 | Mở gợi ý và tìm Seiko | Danh mục trả sản phẩm đang kinh doanh | Đạt. SK-001 có đường dẫn đến chi tiết |
| TC-UC1-02 | Tải ảnh mẫu SK-001 | Mẫu khớp đứng đầu | Đạt. Ảnh mẫu trả SK-001 đầu tiên |
| TC-UC1-03 | Tìm từ khóa không tồn tại | Hiện thông báo nguyên văn | Đạt. Hiện ở API và trình duyệt |
| TC-UC1-04 | Tải tệp hỏng | Từ chối và yêu cầu ảnh khác | Đạt. HTTP 422 |
| TC-UC2-01 | Hỏi đồng hồ nam automatic dưới 7 triệu | Tư vấn kèm mẫu còn hàng | Đạt. Hiện thẻ sản phẩm |
| TC-UC2-02 | Hỏi bảo hành | Trả FAQ và liên kết chính sách | Đạt. Liên kết đúng |
| TC-UC2-03 | Hỏi chung về đồng hồ | Hỏi thêm ngân sách | Đạt. Trợ lý yêu cầu thêm tiêu chí |
| TC-UC2-04 | Tìm đồng hồ nữ dưới 500 nghìn | Báo không có mẫu khớp | Đạt. Gợi ý điều chỉnh |
| TC-UC2-05 | Tra cứu DHSEED0001, nhập sai rồi nhập đúng SĐT | Phản hồi chung khi sai, đúng chỉ có trạng thái | Đạt. Hai trường hợp đúng |
| TC-UC2-06 | Xin gặp nhân viên, để lại liên hệ và phản hồi | Hội thoại chuyển chờ, sau đó nhận tin nhân viên | Đạt. Tin của nhân viên được lưu và đọc được |
| TC-UC2-07 | Bật AI_FORCE_ERROR và gửi lại cùng mã | Báo lỗi rồi trả lời, không trùng tin | Đạt. Có đúng một tin khách mang mã gửi |
| TC-UC3-01 | Khách vãng lai thêm ảnh mẫu vào giỏ | Giỏ tạm và số lượng hiển thị, mở màn hình giỏ | Đạt. Playwright đi đến /gio-hang |
| TC-UC3-02 | Thêm 3 chiếc mẫu LG-001 còn 2 | Báo vượt tồn và giữ giỏ | Đạt. HTTP 409 |
| TC-UC3-03 | Tăng vượt tồn, chỉnh về 1 | Tăng bị chặn, số lượng hợp lệ cập nhật giá | Đạt. Tổng 37.710.000 đ sau điều chỉnh |
| TC-UC3-04 | Xóa dòng cuối | Giỏ rỗng | Đạt. API trả mảng rỗng |
| TC-UC3-05 | Bấm Đặt hàng khi chưa đăng nhập rồi đồng bộ | Chuyển đăng nhập, hỏi đồng bộ, tiếp tục đặt hàng | Đạt. Luồng E2E đi tới /dat-hang |
| TC-UC4-01 | Tạo đơn COD có đủ tồn | Tạo đơn, ghi snapshot và thanh toán chưa trả | Đạt. Gửi cùng khóa trả cùng đơn |
| TC-UC4-02 | Tạo đơn VietQR và bấm mô phỏng chuyển khoản | Đơn được đánh dấu đã thanh toán | Đạt. Tra cứu thấy VietQR và đã thanh toán |
| TC-UC4-03 | Tạo đơn với địa chỉ không hợp lệ | Báo lỗi, giỏ còn nguyên | Đạt. HTTP 422, còn một sản phẩm |
| TC-UC4-04 | Thử mã hết hạn, hết lượt, ngừng, không có hoặc dưới tối thiểu | Từng mã bị từ chối | Đạt. Tất cả nhận HTTP 422 |
| TC-UC4-05 | Hai người mua mẫu còn 1 | Đúng một đơn thành công, tồn không âm | Đạt. HTTP 201 và 409, tồn 0 |
| TC-UC4-06 | Hủy VNPAY mock, ký sai, gửi sai tiền, thử lại | Giữ trạng thái chưa trả, cổng duyệt mã mới hợp lệ | Đạt. Thanh toán lại dùng một bản ghi |
| TC-UC4-07 | Thoát trước xác nhận | Giỏ tiếp tục hiện, đơn chưa được tạo | Đã thêm kiểm tra E2E. Đối chiếu số lượng sản phẩm và số đơn trước, sau khi quay lại |
| TC-UC5-01 | Admin tải album, thêm, sửa giá, xóa sản phẩm chưa bán | Storefront phản ánh dữ liệu mới | Đạt. Giá mới hiển thị, xóa trả 404 ở storefront |
| TC-UC5-02 | Nhập sai giá, tồn hoặc thiếu ảnh | Lỗi theo từng trường, giữ modal | Đạt. API trả lỗi theo trường. Modal báo lỗi mã khi gửi trống |
| TC-UC5-03 | Xóa SK-001 đã có giao dịch | Bị từ chối với thông báo nguyên văn | Đạt. HTTP 409 và có lựa chọn chuyển ngừng bán |
| TC-UC5-04 | Đóng modal bằng Escape hoặc Hủy | Modal đóng, không điều hướng | Đạt. Playwright kiểm tra |
| TC-AUTH-01 | Sai 5 lần, thử mật khẩu đúng trong lúc khóa | Bị khóa tạm, mở lại sau mốc | Đạt. HTTP 423 và đăng nhập được sau khi giả lập hết khóa |
| TC-AUTH-02 | Khách / nhân viên mở chức năng sai quyền | API trả 401/403 | Đạt. Quyền được kiểm tra trên máy chủ |
| TC-OTHER-01 | Tra cứu đơn sai/đúng SĐT và bảo hành đúng SĐT | Chỉ thông tin khớp mới trả kết quả | Đạt. HTTP 404 hoặc 200 tương ứng |
| TC-OTHER-02 | Hủy đơn đã trả và gọi lại | Hoàn tồn một lần, trạng thái đã hoàn tiền | Đạt. Tồn tăng đúng 1 |
| TC-OTHER-03 | Tạo danh mục trùng và xóa danh mục có con hoặc sản phẩm | Từ chối giao dịch | Đạt. HTTP 422 và 409 |
| TC-OTHER-04 | Khóa tài khoản đã đăng nhập | Phiên cũ mất hiệu lực | Đạt. API hồ sơ trả null |
| TC-OTHER-05 | In hóa đơn, xuất báo cáo Excel/PDF | Trả đúng loại tệp | Đạt. API trả MIME PDF và XLSX |
