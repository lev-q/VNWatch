# Thông báo nguyên văn

**Các câu `TIM_KIEM_KHONG_THAY`, `GIO_VUOT_TON_KHO`, `GIO_TRONG`, `SP_CO_GIAO_DICH` trích nguyên văn từ báo cáo → phải khớp từng ký tự.** `ANH_LOI` được đổi theo yêu cầu ngày 23/11/2026. Các câu còn lại báo cáo chỉ mô tả ý, nội dung ở đây là do nhóm đặt: sửa được, nhưng phải sửa tại một chỗ duy nhất.

Đặt trong `packages/shared/src/messages.ts` và import ở cả API lẫn Web. Test E2E so sánh bằng chuỗi này.

| Khóa | Nội dung | Use case |
|---|---|---|
| `TIM_KIEM_KHONG_THAY` | Không có sản phẩm cần tìm kiếm | UC1 – rẽ nhánh 2 |
| `ANH_LOI` | Ảnh mờ hoặc không phù hợp vui lòng chụp/tải ảnh khác | UC1 – rẽ nhánh 3 |
| `THANH_TOAN_VIETQR` | Thanh toán qua mã VietQR | Nhãn phương thức và ảnh mã thanh toán UC4 |
| `VIETQR_HUONG_DAN` | Chuyển đúng số tiền và nội dung chuyển khoản được hiển thị. Đơn hàng được cập nhật sau khi cửa hàng kiểm tra tiền về. | UC4 – VietQR thủ công |
| `VIETQR_XAC_NHAN` | Xác nhận đã nhận tiền | Quản trị đối soát VietQR |
| `VIETQR_XAC_NHAN_THANH_CONG` | Đã xác nhận nhận tiền chuyển khoản. | Lịch sử và thông báo đối soát |
| `VIETQR_SO_TIEN_SAI` | Số tiền thanh toán của đơn hàng không hợp lệ. | Kiểm tra số tiền máy chủ đã lưu |
| `GIO_VUOT_TON_KHO` | Số lượng vượt quá tồn kho | UC3 – rẽ nhánh 1 |
| `GIO_TRONG` | Giỏ hàng của bạn đang trống | UC3 – rẽ nhánh 3 |
| `SP_CO_GIAO_DICH` | Sản phẩm đã phát sinh giao dịch, không thể xóa | UC5 – rẽ nhánh 2 |
| `CHATBOT_DANG_XU_LY` | Đang phân tích câu hỏi và tra cứu dữ liệu... | UC2 (trạng thái xử lý) |
| `CHATBOT_AI_LOI` | Trợ lý chưa thể xử lý yêu cầu. Hãy thử lại hoặc liên hệ nhân viên. | UC2 – lỗi Gemini/đầu ra/timeout |
| `CHATBOT_CONG_CU_SAI` | Tham số tra cứu không hợp lệ. | Công cụ đọc dữ liệu Gemini |
| `CHATBOT_NUT_CHUYEN_TIEP` | Chuyển tiếp cho nhân viên tư vấn | UC2 – rẽ nhánh 5 (nhãn nút) |
| `CHATBOT_NUT_THU_LAI` | Thử lại | UC2 – rẽ nhánh 6 (nhãn nút) |
| `CHATBOT_NUT_LIEN_HE` | Liên hệ nhân viên | UC2 – rẽ nhánh 6 (nhãn nút) |
| `DON_KHONG_TIM_THAY` | Không tìm thấy đơn hàng, vui lòng kiểm tra lại thông tin | Tra cứu đơn hàng |
| `BAO_HANH_KHONG_TIM_THAY` | Không tìm thấy phiếu bảo hành | Tra cứu bảo hành |
| `LOC_KHONG_CO_KET_QUA` | Không tìm thấy sản phẩm phù hợp | Lọc danh mục |
| `TAI_KHOAN_BI_KHOA` | Tài khoản không thể sử dụng | Đăng nhập (admin khóa) |
| `DAT_HANG_THANH_CONG` | Đặt hàng thành công | UC4 – bước 13 |
| `THONG_KE_KHONG_DU_LIEU` | Không có dữ liệu thống kê | Dashboard |
| `SP_KHONG_CON_KINH_DOANH` | Sản phẩm không còn tồn tại hoặc đã ngừng kinh doanh | Xem chi tiết |

Các nút/nhãn khác trong báo cáo cần dùng đúng chữ: "Thêm vào giỏ hàng", "Tiếp tục mua sắm", "Quay lại", "Đặt hàng", "Áp dụng", "Xác nhận đặt hàng", "Thanh toán lại ngay", "Thêm sản phẩm", "Sửa", "Xóa", "Lưu", "Hủy", "Xác nhận", "In hóa đơn", "Xuất báo cáo", "Khóa tài khoản", "Mở khóa".
