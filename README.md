# Hướng dẫn chạy VNWatch trên máy khác

Các lệnh dưới đây dùng PowerShell trên Windows. Chạy từng lệnh từ thư mục chứa `package.json` và dừng lại nếu có lỗi.

## 1. Cài phần mềm cần thiết

- Git để tải mã nguồn.
- Node.js từ phiên bản **20.19** trở lên, kèm npm.
- pnpm **10.30.3**, đúng phiên bản của dự án.
- **Docker Desktop** hoặc **MySQL 8** có sẵn. Chỉ cần chọn một cách chạy cơ sở dữ liệu ở bước 5.

Sau khi cài Node.js, mở PowerShell và cài pnpm:

```powershell
npm.cmd install --global pnpm@10.30.3
```

Mở lại terminal rồi kiểm tra:

```powershell
git --version
node --version
pnpm.cmd --version
```

## 2. Tải mã nguồn

Mở PowerShell tại thư mục muốn lưu dự án và chạy:

```powershell
git clone https://github.com/lev-q/VNWatch.git
cd VNWatch
```

Nếu repository riêng tư, tài khoản GitHub của bạn cần được cấp quyền và đã chấp nhận lời mời trước khi tải. Nếu đã nhận mã nguồn bằng tệp ZIP, giải nén rồi mở terminal trong thư mục chứa `package.json`.

## 3. Tạo tệp cấu hình

Chỉ chạy lệnh sau khi chưa có tệp `.env`:

```powershell
Copy-Item .env.example .env
```

Mở `.env` và sửa cấu hình trên máy của bạn.

### Cấu hình cơ sở dữ liệu

Với Docker, có thể giữ cấu hình cục bộ từ `.env.example`:

```dotenv
MYSQL_DATABASE=vnwatch
MYSQL_USER=vnwatch
MYSQL_PASSWORD=vnwatch_local_only
MYSQL_ROOT_PASSWORD=vnwatch_root_local_only
MYSQL_PORT=3306
DATABASE_URL=mysql://vnwatch:vnwatch_local_only@127.0.0.1:3306/vnwatch
```

Nếu đổi tên database, tài khoản, mật khẩu hoặc cổng, cập nhật `DATABASE_URL` cho khớp. Mật khẩu có ký tự đặc biệt cần được mã hóa trong URL kết nối.

Nếu dùng MySQL có sẵn, đặt `DATABASE_URL` theo tài khoản và cổng MySQL thực tế; các biến `MYSQL_*` phía trên chỉ được Docker Compose sử dụng.

### Tạo hai bí mật riêng

Chạy lệnh sau **hai lần** để tạo hai giá trị khác nhau:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Trong `.env`, thay giá trị của `JWT_SECRET` bằng kết quả lần đầu và `PAYMENT_WEBHOOK_SECRET` bằng kết quả lần thứ hai. Mỗi giá trị phải dài ít nhất 32 ký tự. Giữ `.env` riêng trên máy của bạn.

### Chạy thử bằng chế độ mô phỏng

Đặt các giá trị sau trong `.env` để chạy mà không cần khóa dịch vụ ngoài:

```dotenv
PORT=3001
WEB_ORIGIN=http://localhost:5173
LLM_PROVIDER=mock
LLM_API_KEY=
VIETQR_MODE=mock
VNPAY_MODE=mock
```

Giữ các cấu hình còn lại từ `.env.example`, rồi lưu tệp.

## 4. Cài thư viện

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd --filter @vnwatch/api exec prisma generate
```

## 5. Khởi tạo cơ sở dữ liệu

Chọn **một** trong hai cách dưới đây. Dùng database mới dành riêng cho VNWatch.

### Cách A: Docker Desktop

Mở Docker Desktop, chờ Docker sẵn sàng rồi chạy:

```powershell
docker compose version
pnpm.cmd db:up
pnpm.cmd db:init
```

Nếu cổng `3306` đã được sử dụng, sửa hai dòng trong `.env` trước khi chạy `db:up`:

```dotenv
MYSQL_PORT=3307
DATABASE_URL=mysql://vnwatch:vnwatch_local_only@127.0.0.1:3307/vnwatch
```

Nếu đã đổi tài khoản hoặc mật khẩu, dùng các giá trị tương ứng trong URL trên.

### Cách B: MySQL 8 có sẵn hoặc phpMyAdmin

Bật dịch vụ MySQL. Trong phpMyAdmin, mở thẻ **Nhập** và chọn [docs/database/schema.sql](docs/database/schema.sql). Tệp này tạo database `vnwatch` và các bảng; cần chạy trên môi trường chưa có các bảng VNWatch.

Kiểm tra `DATABASE_URL` trong `.env` trỏ tới database vừa tạo bằng tài khoản được phép đọc và ghi, rồi chạy:

```powershell
pnpm.cmd db:verify
```

Với cách này, không chạy `pnpm.cmd db:up` và không cần Docker Desktop.

## 6. Tạo dữ liệu mẫu và chạy ứng dụng

Sau khi hoàn thành một trong hai cách khởi tạo database ở bước 5, chạy:

```powershell
pnpm.cmd seed
pnpm.cmd dev
```

Giữ terminal mở trong lúc sử dụng. Dữ liệu mẫu được tạo trên database của máy bạn; database và tệp tải lên từ máy khác không tự được sao chép khi lấy mã nguồn.

Mở các địa chỉ:

| Nội dung | Địa chỉ |
| --- | --- |
| Website | http://localhost:5173 |
| Trang quản trị | http://localhost:5173/admin |
| Kiểm tra API | http://localhost:3001/api/health |

Tài khoản được tạo sau khi seed:

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị | `admin@vnwatch.vn` | `Admin@123` |
| Nhân viên | `nhanvien@vnwatch.vn` | `NhanVien@123` |
| Khách hàng | `khach1@vnwatch.vn` | `Khach@123` |

## 7. Dừng và chạy lại

Nhấn **Ctrl+C** trong terminal để dừng ứng dụng.

Lần chạy tiếp theo, mở terminal tại thư mục dự án. Nếu dùng Docker, bật Docker Desktop và chạy:

```powershell
pnpm.cmd db:up
pnpm.cmd dev
```

Nếu dùng MySQL có sẵn, bật dịch vụ MySQL rồi chỉ chạy:

```powershell
pnpm.cmd dev
```

Không cần tạo lại `.env`, khởi tạo bảng hoặc seed ở mỗi lần chạy. Sau khi sửa `.env`, dừng và khởi động lại ứng dụng để áp dụng cấu hình.

## 8. Xử lý lỗi khi khởi chạy

| Hiện tượng | Cách xử lý |
| --- | --- |
| Không nhận diện `node`, `git` hoặc `pnpm.cmd` | Kiểm tra phần mềm đã cài và mở lại terminal. |
| PowerShell chặn `pnpm.ps1` | Dùng `pnpm.cmd` như các lệnh trong hướng dẫn. |
| Không kết nối được Docker | Mở Docker Desktop và chờ Docker sẵn sàng. |
| MySQL báo cổng `3306` bị chiếm | Với Docker, đổi `MYSQL_PORT` và cổng trong `DATABASE_URL` sang `3307` trước khi chạy `db:up`. |
| Không kết nối được database hoặc sai mật khẩu | Kiểm tra MySQL đang chạy, database đã tồn tại và `DATABASE_URL` khớp tài khoản, mật khẩu, cổng. Nếu database Docker đã được tạo trước đó, sửa biến môi trường không tự đổi mật khẩu đã lưu trong database. |
| Prisma báo `EPERM` khi thay DLL | Dừng các tiến trình VNWatch đang chạy, rồi chạy lại lệnh `prisma generate` ở bước 4. |
| Website không có dữ liệu mẫu | Kiểm tra kết nối database rồi chạy lại `pnpm.cmd seed`. |

Không dùng `pnpm.cmd db:reset` để khắc phục lỗi khởi chạy thông thường vì lệnh này xóa dữ liệu database.
