# Báo cáo kiểm thử VNWatch

Môi trường kiểm thử dùng Node.js 24, Chromium và MariaDB 11.4 tương thích MySQL. Cấu hình triển khai đi kèm dùng MySQL 8.4. Kiểm thử ghi dữ liệu chạy trên database riêng `vnwatch_test`.

| Kiểm tra | Kết quả |
| --- | --- |
| TypeScript | Đạt. API, web và shared kiểm tra kiểu thành công |
| ESLint | Đạt |
| Build Vite | Đạt |
| Vitest và Supertest | 9/9, gồm 8 nhóm tích hợp trên cơ sở dữ liệu |
| Playwright | 5/5 mỗi lượt. Luồng tìm ảnh → giỏ tạm → đăng nhập → VietQR → tra cứu. Luồng chatbot và modal quản trị. Kiểm tra 390, 768 và 1440 px |
| Lược đồ và toàn vẹn | Đúng 14 bảng, kiểm tra giá, tồn kho, thanh toán và hạn mức mã giảm giá |
| Album seed | 12 mẫu × 5 ảnh. Tệp lớn nhất 25.026 byte |
| Đồng thời | Hai khách mua một chiếc còn lại. Một đơn thành công, một yêu cầu bị từ chối, tồn kho bằng 0 |
| Cổng thử nghiệm | COD, VietQR mô phỏng với chữ ký, VNPAY mock thành công/hủy, sai số tiền, cổng lỗi, gửi lại và xử lý idempotent |

## Đo tải

100 sản phẩm trong database kiểm thử, trong đó 88 bản ghi tổng hợp để đo tải. Mỗi nhóm gửi 20 yêu cầu đồng thời tới API qua HTTP loopback.

| Luồng | p50 | p95 | Lớn nhất |
| --- | ---: | ---: | ---: |
| Danh mục | 62 ms | 70 ms | 71 ms |
| Tìm theo từ khóa | 22 ms | 24 ms | 29 ms |
| Tạo đơn COD | 209 ms | 302 ms | 407 ms |

Số đo chỉ phản ánh môi trường cục bộ. Với tài khoản đã đăng nhập và có địa chỉ, luồng COD thông thường có các bước chọn sản phẩm, thêm vào giỏ, mở đặt hàng và xác nhận. VietQR bổ sung nút mô phỏng thanh toán.

## Phạm vi chưa xác nhận

Các lần chạy đã dùng dịch vụ LLM, OAuth và thanh toán giả lập. VNPAY Sandbox thật, LLM thật, OAuth thật, SMTP và mô hình CLIP cần cấu hình và chạy lại bằng tài khoản dịch vụ. Kết quả responsive trên Chromium dựa trên viewport mô phỏng. Chưa có số đo riêng trên Android/iOS, Firefox hoặc kiểm tra trình duyệt liên tục 30 phút.
