# Kế hoạch kiểm thử VNWatch

Kiểm tra danh mục, tìm kiếm, chatbot, giỏ, checkout, quản trị và quyền truy cập. Dùng dữ liệu mẫu trong gói. Cơ sở dữ liệu thử tích hợp là `vnwatch_test` riêng để các thao tác thanh toán, xóa và thay đổi trạng thái có thể lặp lại an toàn.

## Chuẩn bị môi trường thử

Tạo database `vnwatch_test` bằng công cụ quản trị MySQL. Cấp quyền cho tài khoản thử. Đặt `DATABASE_URL` và `VNWATCH_TEST_DATABASE_URL` trỏ tới database thử trong terminal chạy kiểm thử. Đặt `STORAGE_DIR` riêng và dùng đường dẫn đó làm `VNWATCH_E2E_STORAGE`. Sau đó chạy:

```sh
pnpm db:reset
pnpm db:check
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
```

Cài Chromium cho Playwright bằng `pnpm exec playwright install chromium` hoặc đặt `VNWATCH_CHROMIUM` trỏ đến Chromium đã cài. E2E tự khởi động web và API nếu chưa có. Đo tải trên database thử vừa seed bằng `pnpm --filter @vnwatch/api exec tsx scripts/benchmark.ts`. Bài đo tạo 20 đơn COD, vì vậy seed sạch trước mỗi lần chạy.

## Tiêu chí

- Dữ liệu có đúng 14 bảng, không âm tồn kho, tiền đơn bằng tạm tính trừ giảm giá, mỗi đơn có bản ghi thanh toán.
- Luồng cơ bản phản hồi đúng trạng thái. Một giao dịch lặp không tạo thêm đơn hoặc thanh toán.
- Tài khoản sai quyền bị chặn tại API. Tra cứu đơn yêu cầu thông tin khớp. Dữ liệu tài khoản trả về không có mật khẩu băm.
- 20 yêu cầu đồng thời có p95 ≤ 5 giây. Tra cứu từ khóa dưới 3 giây trên tập mẫu. COD dưới 5 giây.
- Giao diện ở 390, 768 và 1440 px không tràn ngang. Các ảnh mẫu dưới 500 KB. Kiểm tra bàn phím đóng modal ảnh và modal quản trị.
