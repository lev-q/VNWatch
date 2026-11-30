# VNWatch

Website bán đồng hồ dùng React 18, Express, Prisma và MySQL. Lược đồ có đúng 14 bảng của gói `vnwatch-pack.zip`. Giao diện tiếng Việt, lấy cảm hứng từ bố cục danh mục và cách trưng bày đồng hồ của Đồng Hồ Duy Anh. Banner và ảnh minh họa được tạo cho dự án.

## Đưa dự án lên GitHub và chia sẻ cho nhóm

Ví dụ dưới đây dùng repository `lev-q/VNWatch-MySQL`. Nếu chọn tên khác, thay tên trong các URL và lệnh `cd`. Các lệnh dùng PowerShell trên Windows, chạy từng lệnh và dừng lại nếu có lỗi.

### Chủ dự án: tạo repository và đẩy mã nguồn lần đầu

1. Đăng nhập tài khoản `lev-q`, mở [tạo repository](https://github.com/new), đặt **Owner** là `lev-q`, **Repository name** là `VNWatch-MySQL`. Chọn **Private** nếu chỉ chia sẻ trong nhóm. Để trống các tùy chọn tạo README, `.gitignore` và license, rồi bấm **Create repository**. Nếu tên đã tồn tại, dùng tên khác cho repository mới và thay URL tương ứng bên dưới.
2. Mở PowerShell tại thư mục dự án. Thư mục được kiểm tra ngày 30/11/2026 chưa có Git; chỉ chạy `git init` ở lần thiết lập đầu:

```powershell
cd D:\DACN\VNWatch-MySQL
git init -b main
git config user.name "lev-q"
git config user.email "THAY_BANG_EMAIL_GIT_CUA_BAN"
git check-ignore .env .env.local node_modules storage
git add --dry-run .
```

Thay email bằng email đã xác minh trên GitHub hoặc email `noreply` của bạn tại **Settings → Emails**. Hai lệnh `git config` chỉ cấu hình tác giả commit trong dự án, không đăng nhập GitHub.

3. Kiểm tra danh sách trước khi thêm: giữ `.env.example`, `pnpm-lock.yaml`, `seed-assets/` và mã nguồn; không thêm `.env`, `node_modules/`, `storage/`, bản sao lưu database hay khóa riêng. `.gitignore` hiện đã loại các thư mục sinh ra và `.env`/`.env.local`; các tệp cấu hình bí mật có tên khác cần được thêm vào `.gitignore` trước. Sau đó chạy:

```powershell
git add .
git diff --cached --name-only
```

Nếu đã thêm nhầm tệp, dùng `git rm --cached -- ten-tep` để bỏ khỏi vùng chờ và bổ sung `.gitignore` trước khi tiếp tục. Sau khi danh sách đúng:

```powershell
git commit -m "Khoi tao du an VNWatch"
git remote add origin https://github.com/lev-q/VNWatch-MySQL.git
git remote -v
git push -u origin main
```

Git for Windows có Git Credential Manager: nếu được yêu cầu, đăng nhập qua trình duyệt bằng tài khoản `lev-q`. Không dùng mật khẩu tài khoản GitHub làm mật khẩu Git qua HTTPS. Nếu gặp `remote origin already exists`, kiểm tra `git remote -v`; chỉ sửa bằng `git remote set-url origin https://github.com/lev-q/VNWatch-MySQL.git` khi URL cũ không đúng. Không dùng force push để xử lý lỗi lần đầu.

4. Tải lại trang repository để xác nhận có mã nguồn và README. Với repository riêng tư, mở **Settings → Collaborators → Add people**, mời từng thành viên bằng tên GitHub; thành viên cần chấp nhận lời mời trước khi clone. Collaborator cũng có quyền đẩy mã lên repository.

Tham khảo GitHub: [đẩy mã nguồn có sẵn](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github), [đăng nhập Git trên Windows](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git?platform=windows), [mời cộng tác viên](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository).

### Thành viên: lấy dự án và chạy lần đầu

Cài Git, Node.js từ 20.19 trở lên và Docker Desktop nếu dùng cách MySQL qua Docker dưới đây. Cài đúng pnpm trong `package.json` bằng `npm.cmd install --global pnpm@10.30.3`, mở lại terminal rồi kiểm tra `git --version`, `node --version`, `pnpm.cmd --version` và `docker compose version`. Bật Docker Desktop trước khi chạy database. Nếu đã dùng MySQL/phpMyAdmin cục bộ thì làm theo mục tương ứng bên dưới, không cần Docker.

```powershell
git clone https://github.com/lev-q/VNWatch-MySQL.git
cd VNWatch-MySQL
Copy-Item .env.example .env
```

Mở `.env` và cấu hình riêng trên từng máy:

- Đổi `JWT_SECRET` và `PAYMENT_WEBHOOK_SECRET` thành hai bí mật khác nhau, mỗi giá trị ít nhất 32 ký tự. Có thể tạo từng giá trị bằng `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- Đặt `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` cho database cục bộ mới; sửa `DATABASE_URL` để khớp `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` và cổng. Nếu mật khẩu có ký tự đặc biệt, mã hóa phần mật khẩu trong URL.
- Nếu cổng 3306 đã có MySQL khác, đặt `MYSQL_PORT=3307` và đổi cổng trong `DATABASE_URL` thành `3307`.
- Chạy thử không cần khóa dịch vụ: đặt `LLM_PROVIDER=mock`, để trống `LLM_API_KEY`, giữ `VIETQR_MODE=mock` và `VNPAY_MODE=mock`.

Sau khi lưu `.env`, chạy lần lượt từ thư mục gốc:

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd db:up
pnpm.cmd db:init
pnpm.cmd --filter @vnwatch/api exec prisma generate
pnpm.cmd seed
pnpm.cmd dev
```

Mở http://localhost:5173; trang quản trị tại http://localhost:5173/admin, tài khoản mẫu `admin@vnwatch.vn` / `Admin@123`. Kiểm tra API tại http://localhost:3001/api/health. Dừng máy chủ bằng Ctrl+C; lần chạy tiếp theo chỉ cần bật database (`pnpm.cmd db:up`) rồi `pnpm.cmd dev`.

GitHub chia sẻ mã nguồn, lược đồ và dữ liệu seed, không tự chia sẻ database MySQL hay ảnh tải lên trong `storage/`. Máy thành viên sẽ tạo dữ liệu thử của riêng mình bằng seed; dữ liệu hiện có của chủ dự án không được sao chép. Không dùng `db:reset` để cập nhật mã nguồn vì lệnh này xóa dữ liệu.

### Làm việc và nhận thay đổi sau này

Trước khi bắt đầu, lưu công việc hiện tại, chuyển về `main` và cập nhật bằng `git pull --ff-only`. Chạy `pnpm.cmd install --frozen-lockfile` nếu dependency thay đổi; nếu có thay đổi CSDL, đọc hướng dẫn đi kèm commit trước khi chạy lệnh database.

Mỗi việc dùng một nhánh riêng, ví dụ `git switch -c tinh-nang/ten-cong-viec`. Sau khi sửa, chạy `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd test`, xem `git diff`, rồi `git add` các tệp liên quan, `git commit -m "Mo ta thay doi"` và `git push -u origin tinh-nang/ten-cong-viec`. Tạo Pull Request vào `main` để nhóm xem trước khi gộp. Các bài kiểm thử tích hợp cần database thử riêng theo [kế hoạch kiểm thử](docs/testing/ke-hoach-kiem-thu.md).

## Chạy trên máy đã có MySQL và phpMyAdmin

1. Cài Node.js từ 20.19 và pnpm 10.26 trở lên.
2. Tạo file `.env` từ `.env.example`. Đặt hai bí mật dài ít nhất 32 ký tự và sửa `DATABASE_URL` theo tài khoản MySQL. Cơ sở dữ liệu mới của gói chuẩn có tên `vnwatch`. Nếu sử dụng database khác, lược đồ của nó phải khớp chính xác 14 bảng trong gói chuẩn.
3. Trong phpMyAdmin, mở thẻ **Nhập** và chọn [docs/database/schema.sql](docs/database/schema.sql) trên một database mới. Với database hiện có, sao lưu rồi chạy `pnpm db:verify` để đối chiếu. Dùng một database mới nếu lược đồ cũ khác với gói chuẩn.
4. Từ thư mục gốc, chạy:

```sh
pnpm install
pnpm --filter @vnwatch/api exec prisma generate
pnpm seed
pnpm dev
```

Mở [VNWatch](http://localhost:5173) và [trang quản trị](http://localhost:5173/admin). Kiểm tra kết nối ở [API health](http://localhost:3001/api/health). `pnpm seed` giữ giá, tồn và đơn cũ khi chạy lại.

## Chạy bằng Docker MySQL 8.4

Sau khi tạo `.env`, đổi `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` và `DATABASE_URL` sao cho khớp. Tránh dùng cổng 3306 nếu máy đã có dịch vụ MySQL đang chạy.

```sh
pnpm install
pnpm db:up
pnpm db:init
pnpm --filter @vnwatch/api exec prisma generate
pnpm seed
pnpm dev
```

`pnpm db:reset` xóa dữ liệu 14 bảng rồi dựng và seed lại. Chỉ dùng trên database VNWatch thử nghiệm cục bộ. Migrations SQL được chạy bằng công cụ `db:init` để giữ đúng 14 bảng nghiệp vụ.

## Dữ liệu thử

Bản đầy đủ có 142 dòng sản phẩm, gồm 130 mẫu mở rộng đối chiếu theo mã model và 12 mẫu nghiệp vụ. Giá là giá tham khảo. Ảnh và tồn kho được chuẩn bị để demo. Có thể xem nguồn từng nhóm ở cuối mục này.

Để bổ sung danh mục cho VNWatch đã cài trên Windows, chép gói cập nhật vào thư mục dự án, bật MySQL và chạy trong PowerShell tại thư mục chứa `package.json`.

```powershell
pnpm.cmd db:verify
pnpm.cmd seed:catalog
pnpm.cmd dev
```

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị | `admin@vnwatch.vn` | `Admin@123` |
| Nhân viên | `nhanvien@vnwatch.vn` | `NhanVien@123` |
| Khách 1 | `khach1@vnwatch.vn` | `Khach@123` |
| Khách 2 | `khach2@vnwatch.vn` | `Khach@123` |

Đơn mẫu `DHSEED0001`, SĐT `0912345678`. Tra cứu bảo hành bằng `DHSEED0005` với cùng SĐT. Mã giảm giá `VNWATCH10` áp dụng cho đơn từ 1.000.000 đ. `LG-001` còn 2 chiếc, `GM-001` hết hàng, `SK-002` tạm ẩn.

Danh mục tham khảo cho 130 mẫu được chụp thời điểm 22/11/2026. [Nam](https://donghoduyanh.com/dong-ho-nam-c594) · [Nữ](https://donghoduyanh.com/dong-ho-nu-c595) · [Đôi](https://donghoduyanh.com/dong-ho-doi-c596) · [Treo tường](https://donghoduyanh.com/dong-ho-treo-tuong-c537) · [Nhóm phụ kiện](https://donghoduyanh.com/san-pham-khac.html).

## Chế độ và cấu hình

- **Tìm bằng ảnh** chạy trên máy chủ bằng Sharp. Tệp JPG, PNG, WebP tối đa 5 MB. Mỗi sản phẩm mẫu có 5 ảnh. Chế độ CLIP là tùy chọn, cài `@xenova/transformers` vào gói API, đặt `VISUAL_SEARCH_MODE=clip` rồi chạy `pnpm seed:images`.
- **Chatbot** ưu tiên Gemini khi có khóa trong `.env`, tra cứu danh mục/giá/tồn kho/thông số và chính sách theo ngữ cảnh. Chưa có khóa thì dùng luật cục bộ. `AI_FORCE_ERROR=true` tái hiện lỗi dịch vụ; nhân viên mở `/admin/hoi-thoai` để nhận yêu cầu. OpenAI/Anthropic tiếp tục hỗ trợ phân loại như trước.
- **Thanh toán** mặc định COD, VietQR mô phỏng và VNPAY mô phỏng. Dùng nút mô phỏng trong website, với dữ liệu ngân hàng thử nghiệm. VNPAY Sandbox thật dùng `VNPAY_MODE=real`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_RETURN_URL`. Đưa `/api/thanh-toan/vnpay/ipn` lên URL HTTPS mà VNPAY truy cập được. Return URL trỏ về `/dat-hang/vnpay-tro-ve` trên tên miền cửa hàng. `PAYMENT_FORCE_ERROR=true` tái hiện cổng không phản hồi.
- **OAuth** mặc định có Google/Facebook mô phỏng cho tài khoản thử mới. Nhập cấu hình nhà cung cấp trong `.env` để dùng luồng authorization code. Callback là `/api/auth/oauth/google/callback` hoặc `/api/auth/oauth/facebook/callback` tại `WEB_ORIGIN`. OAuth mô phỏng bị tắt trong môi trường production.
- **Email** được ghi vào `storage/outbox`. `SMTP_URL` bật gửi qua máy chủ SMTP. Nhật ký và hóa đơn bản sao nằm trong `storage/logs` và `storage/invoices`.
- **HTTPS cục bộ** dùng `pnpm dev:https` với OpenSSL. Chứng chỉ thử nghiệm được tạo trong `storage/certs`. Máy chủ triển khai thực tế cần chứng chỉ hợp lệ và `WEB_ORIGIN` bắt đầu bằng HTTPS.

## Gemini và dữ liệu cửa hàng

Tạo khóa trong [Google AI Studio](https://aistudio.google.com/apikey) rồi điền trực tiếp vào `.env`, không đưa khóa vào mã web hoặc gửi qua chat:

```dotenv
LLM_PROVIDER=gemini
LLM_MODEL=gemini-3.5-flash-lite
LLM_API_KEY=
LLM_TIMEOUT_MS=30000
```

Khởi động lại `pnpm.cmd dev` sau khi đổi `.env`. Model đổi được theo quyền truy cập của dự án Google. Bản tích hợp dùng [Gemini API](https://ai.google.dev/api/generate-content) và [function calling](https://ai.google.dev/gemini-api/docs/function-calling); tham khảo [model được hỗ trợ](https://ai.google.dev/gemini-api/docs/models). Khóa chỉ nằm ở API máy chủ; thiếu khóa thì không gọi Google.

Gemini có thể tự tìm/đọc sản phẩm và chính sách để trả lời các câu hỏi đa dạng, giữ ngữ cảnh những mẫu đã gợi ý. Có thể bổ sung kho tri thức tại `apps/api/src/knowledge/faq.vi.json` và thông số đã xác minh trong `sanpham.ThongSoChiTiet` (ví dụ `namSanXuat`, `namRaMat`). Không cần thêm bảng. Dữ liệu chưa có thì chatbot cần nói rõ và đề nghị nhân viên kiểm tra; kết nối AI không tự bổ sung sự thật về sản phẩm hoặc chính sách. Mỗi lượt đọc lại giá/tồn kho; chatbot không đặt/hủy đơn, giữ hàng, nhận tiền hoặc tự chốt điều kiện đặt trước/số lượng lớn.

Tra đơn vẫn kiểm tra quyền ở máy chủ; lịch sử tra đơn/liên hệ không gửi cho Gemini, email/điện thoại trong ngữ cảnh được che. Dịch vụ trả lỗi, hết quota, quá hạn hoặc đầu ra không hợp lệ thì dùng **Thử lại** hoặc **Liên hệ nhân viên**. Việc gọi API Google phụ thuộc hạn mức/gói dịch vụ của khóa.

## VietQR nhận tiền thật và Admin xác nhận

Đặt `VIETQR_MODE=manual` trong `.env`, cấu hình `BANK_BIN` (MB Bank là `970422`), `BANK_NAME`, `BANK_ACCOUNT`, `BANK_ACCOUNT_NAME` theo tài khoản nhận tiền của cửa hàng rồi khởi động lại `pnpm.cmd dev`. Có thể đối chiếu BIN với [danh sách ngân hàng VietQR](https://api.vietqr.io/v2/banks). `.env.example` vẫn để chế độ `mock` với tài khoản mẫu; không dùng tài khoản mẫu để nhận tiền.

QR được sinh cục bộ theo từng đơn, điền đúng số tiền và nội dung là mã đơn. Khách chuyển tiền bằng ứng dụng ngân hàng; website chờ cửa hàng kiểm tra thực tế. Không cần payOS, SePay hoặc khóa API ngân hàng cho luồng này.

Trong tài khoản **Admin**, mở **Đơn hàng → chọn mã đơn → Xác nhận đã nhận tiền** và bấm trực tiếp nút này. Không cần nhập số tiền, mã giao dịch ngân hàng hoặc đánh dấu đối chiếu. Website lấy số tiền đã lưu của đơn, cập nhật **Đã thanh toán**, lưu người xác nhận và lịch sử; không tự xác nhận/đóng gói/giao hàng. Nhân viên và khách không có quyền xác nhận. Bấm lặp không ghi nhận thanh toán hay lịch sử lần hai.

Ở chế độ thủ công, khách liên hệ cửa hàng để hủy hoặc đổi phương thức, vì mã chuyển khoản đã đưa ra không thể được website thu hồi tại ngân hàng. Admin chỉ hủy đơn chưa nhận tiền sau đối soát. Hệ thống không giả lập hoàn tiền cho đơn đã nhận tiền thật; cần xử lý hoàn thực tế riêng trước khi có thể hỗ trợ hủy loại đơn này. `VIETQR_MODE=mock` giữ các luồng mô phỏng phục vụ kiểm thử, đồng thời không mở lại mô phỏng cho giao dịch thủ công đã lưu.

## Kiểm thử và kiến trúc

`pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm test:e2e` · `pnpm db:check` · `pnpm build`

Xem [kế hoạch kiểm thử](docs/testing/ke-hoach-kiem-thu.md), [testcase](docs/testing/test-cases.md), [báo cáo kiểm thử](docs/testing/bao-cao-kiem-thu.md) và [tiến độ](docs/PROGRESS.md). Backend phân tầng Boundary → Control → Entity. Các điểm vào nghiệp vụ nằm tại `apps/api/src/control` và giao diện tại `apps/web/src/boundary`.
