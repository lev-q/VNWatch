# Tiến độ VNWatch

## 23/11/2026 – Gemini hỏi đáp theo dữ liệu cửa hàng

- Chọn Gemini theo yêu cầu, cấu hình `.env` dùng `gemini-3.5-flash-lite`, timeout 30 giây; khóa chỉ lưu trong `.env`, không đưa vào mã nguồn, `.env.example` hoặc báo cáo. Đã gọi máy chủ Google chính thức và nhận HTTP 200. Chưa có khóa thì giữ luật cục bộ; OpenAI/Anthropic giữ luồng phân loại hiện có.
- Thêm `GeminiConversation` và `AIServiceGateway.tuVanDuLieu()` để trả lời hội thoại linh hoạt qua ba công cụ chỉ đọc: `timSanPham`, `xemSanPham`, `traCuuChinhSach`; kết thúc bằng hàm `traLoiKhach` có cấu trúc. Control xác thực đầu vào, Entity `SanPham.traCuuTuVan()` bọc Prisma, không cung cấp SQL hay công cụ ghi dữ liệu. Không thêm bảng/cột.
- Đọc lại giá/tồn kho/thông số cho sản phẩm đang được thảo luận mỗi lượt; cả mẫu hết hàng được tra cứu, mẫu ẩn bị loại. Mã sản phẩm trong câu trả lời phải có trong dữ liệu đã đọc. Dùng FAQ hiện có và hướng dẫn liên hệ nhân viên cho số lượng lớn/đặt trước; không tự hứa giữ hàng, chiết khấu, tiền cọc hoặc lịch nhập. Thiếu năm sản xuất/ra mắt thì nói chưa có dữ liệu. Có thể bổ sung thông số xác minh trong `ThongSoChiTiet`, kiến thức/chính sách trong `faq.vi.json`.
- Tra cứu đơn và chủ hội thoại vẫn kiểm tra ở máy chủ trước Gemini. Ngữ cảnh không gửi lịch sử tra đơn/liên hệ, che email/điện thoại; chỉ đề nghị gặp nhân viên, chờ khách đồng ý mới chuyển. Cập nhật lời tư vấn thanh toán theo chế độ VietQR thủ công hiện tại. Giới hạn 4 vòng, 8 lần tra cứu, thử lại một lần khi Google trả 502/503/504 trong cùng timeout; lỗi/quota/đầu ra sai giữ luồng thử lại, log chỉ metadata lỗi không chứa khóa hoặc dữ liệu phản hồi thô.
- Kiểm tra: `pnpm.cmd typecheck`, `pnpm.cmd lint` đạt. `pnpm.cmd test --testTimeout=20000` với database riêng `vnwatch_test_gemini_1795451134199` và thư mục `storage/qa-gemini` đạt **44/44**, dùng khóa giả và mock fetch cho kiểm thử tự động. Bao gồm gọi công cụ/chữ ký nhiều lượt, timeout/lỗi HTTP/JSON, giới hạn vòng, công cụ ghi bị từ chối, idempotency các nghiệp vụ cũ, tồn kho mới, thiếu dữ liệu, sản phẩm ẩn, quyền và ngữ cảnh riêng tư.
- Kiểm tra Gemini thật trên database QA trước đó `vnwatch_test_gemini_1795450288274`: ba lượt hỏi thông tin CS-001; hỏi nối tiếp tồn kho/năm sản xuất/đặt số lượng lớn; tư vấn Quartz so với máy cơ khi ít đeo, đều HTTP 200. Đã xác minh model gọi công cụ đọc sản phẩm/chính sách rồi trả lời, không tự điền năm sản xuất thiếu. Kết quả công khai lưu tại `storage/qa-gemini/live-results.json`. Đã khởi động lại API và web chính; chưa chạy toàn bộ Playwright vì lần này không đổi giao diện. Không tạo commit vì thư mục không có `.git`.

## 23/11/2026 – Admin xác nhận tiền về trực tiếp

- Theo yêu cầu mới, bỏ bước nhập số tiền, mã giao dịch ngân hàng và đánh dấu đối chiếu. Admin mở chi tiết đơn rồi bấm **Xác nhận đã nhận tiền** một lần; không mở biểu mẫu hoặc hộp xác nhận thêm.
- `POST /api/admin/don-hang/:maDH/xac-nhan-thanh-toan` không còn yêu cầu body. Controller lấy số tiền từ đơn/bản ghi thanh toán đã lưu, không sử dụng số tiền hoặc mã giao dịch client gửi. Giữ mã tham chiếu hệ thống; chỉ hiển thị mã giao dịch ngân hàng đối với dữ liệu cũ có mã `BANK:...`, không gán nhãn ngân hàng cho tham chiếu hệ thống.
- Giữ kiểm tra quyền Admin, phương thức/trạng thái đơn, transaction khóa theo đơn, chống bấm lặp/đồng thời, lịch sử người xử lý/thời điểm và audit. Không tự đổi bước xử lý đơn hoặc trừ tồn lần nữa. Không còn thu thập biên nhận ngân hàng để kiểm tra dùng lại giữa các đơn. Đồng bộ QĐ-21, UC4, README và bảng thông báo.
- Đã chạy `pnpm.cmd typecheck`, `pnpm.cmd lint`: đạt. `pnpm.cmd test --testTimeout=20000` trên database riêng `vnwatch_test_manual_1795427503467` đạt **27/27**. Kiểm thử xác nhận không có body, bỏ qua dữ liệu client, từ chối khách/nhân viên, bấm lặp và chặn đơn hủy/phương thức khác.
- `pnpm.cmd test:e2e e2e/vietqr-thu-cong.spec.ts` đạt **1/1** trên Chrome (web 5174/API 3002), xác nhận không có ô nhập tiền/mã giao dịch/checkbox, chỉ một lần bấm, trang khách tự cập nhật đã thanh toán và bước xác nhận đơn vẫn độc lập. Không thực hiện chuyển tiền thật; không tạo commit vì thư mục không có `.git`.

## 23/11/2026 – VietQR nhận chuyển khoản thật, Admin đối soát thủ công

- Thêm `VIETQR_MODE=manual`, giữ `mock` cho kiểm thử. Đã cấu hình riêng `.env` theo tài khoản MB Bank/chủ tài khoản người dùng cung cấp; không đưa thông tin tài khoản nhận tiền vào mã nguồn hoặc `.env.example`. QR sinh cục bộ chứa BIN, tài khoản, số tiền máy chủ tính và mã đơn; hiển thị đầy đủ thông tin chuyển khoản, bỏ nút mô phỏng và hạn thanh toán giả trong chế độ thủ công.
- Thêm thao tác **Xác nhận đã nhận tiền** trong chi tiết đơn ở trang quản trị: chỉ Admin được gọi `POST /api/admin/don-hang/:maDH/xac-nhan-thanh-toan`, nhập số tiền thực nhận, mã giao dịch và xác nhận đã kiểm tra ngân hàng. Máy chủ kiểm tra trạng thái/phương thức/số tiền; cập nhật thanh toán, thời điểm, lịch sử và người xử lý trong transaction, ghi audit. Không đổi bước xử lý đơn, không trừ tồn lần nữa.
- Khóa API mô phỏng/webhook giả; lưu dấu thủ công trong `KetQuaGiaoDich` để không mở lại mô phỏng khi đổi cấu hình. Khóa xác nhận trùng và dùng một biên nhận cho hai đơn đồng thời bằng khóa transaction trên hàng Admin đầu tiên và hàng đơn, không thêm bảng/cột/index. Gửi lại cùng yêu cầu trả kết quả cũ, không ghi lịch sử lần hai.
- Khách liên hệ cửa hàng trước khi hủy/đổi phương thức; Admin có thể hủy đơn chưa nhận tiền sau đối soát. Đơn đã nhận tiền bị chặn hủy/hoàn tiền mô phỏng; chưa có chức năng xác nhận hoàn tiền thật. Cập nhật QĐ-21, UC4, bảng thông báo và README để phản ánh thay đổi này.
- Kiểm tra: `pnpm.cmd typecheck`, `pnpm.cmd lint` đạt. `pnpm.cmd test --testTimeout=20000` với `VNWATCH_TEST_DATABASE_URL` trỏ database riêng `vnwatch_test_manual_1795426898837`, `STORAGE_DIR=storage/qa-manual-payment` đạt **27/27** (18 bài API và 9 bài đơn vị). Bao gồm kiểm tra payload/CRC, tài khoản mẫu, tham chiếu cũ, quyền Admin, sai số tiền, đơn hủy/COD/VNPAY, idempotency và biên nhận trùng đồng thời.
- Playwright `pnpm.cmd test:e2e e2e/vietqr-thu-cong.spec.ts` đạt **1/1** trên Chrome (web 5174/API 3002). Xác minh mua ngay → QR thủ công → Nhân viên không có nút → Admin bị chặn sai số tiền → xác nhận đúng → khách tự chuyển sang trang thành công → quản trị xác nhận đơn riêng. Ảnh kiểm tra giao diện nằm trong `storage/qa-manual-payment/customer-qr.png` và `admin-confirmed.png`.
- Chưa thực hiện chuyển tiền ngân hàng thật; Admin phải kiểm tra ngân hàng thực tế trước khi xác nhận. Không tạo commit vì thư mục không có `.git`.
- Typecheck/lint lần cuối đều đạt; đã dừng web/API QA, khởi động lại API chính. Web `http://localhost:5173` và API health cổng 3001 trả HTTP 200, MySQL kết nối thành công; kiểm tra `.env` xác nhận chế độ thủ công và tài khoản MB Bank khớp thông tin được cung cấp.

## 23/11/2026 – Nội dung giao diện và mua ngay không thêm giỏ

- Đổi `M.ANH_LOI` thành “Ảnh mờ hoặc không phù hợp vui lòng chụp/tải ảnh khác”, bỏ dòng dữ liệu phục vụ đồ án ở chân trang và đổi nhãn/alt VietQR thành `M.THANH_TOAN_VIETQR` (“Thanh toán qua mã VietQR”). Đồng bộ quyết định và tài liệu UC1, UC4.
- “Mua ngay” trên thẻ và chi tiết sản phẩm kiểm tra tồn rồi mở đặt hàng với riêng mã/số lượng được chọn; tiếp tục đúng luồng sau đăng nhập thường hoặc OAuth. Không gọi API thêm giỏ, không tăng số lượng đã có trong giỏ, không xóa giỏ sau khi đặt thành công. Nút “Thêm vào giỏ hàng” tiếp tục dùng luồng UC3 hiện có.
- Bổ sung tùy chọn `muaNgay: { maSP, soLuong }` cho `POST /api/dat-hang`, `POST /api/dat-hang/ma-giam-gia`; `GET /api/dat-hang/thong-tin` nhận query `maSP`, `soLuong`. Các lệnh gọi cũ không truyền tùy chọn tiếp tục xử lý giỏ. Máy chủ xác thực đầu vào, tính lại giá, mã giảm giá, kiểm tra tồn và tạo đơn trong transaction hiện có; giữ kiểm tra tồn có điều kiện và chống đặt trùng.
- Bổ sung hai bài API (mua ngay giữ giỏ/chống trùng và xác thực/dữ liệu sai/thiếu tồn/giỏ trống), hai bài Playwright mua ngay; cập nhật bài cũ cho số lượng và nhãn mới. Cho phép bộ API chạy trên database cục bộ mang tên `vnwatch_test_*` để cô lập dữ liệu thử.
- Kiểm tra: `pnpm.cmd typecheck` đạt sau khi tạm dừng API để giải phóng DLL Prisma; `pnpm.cmd lint` đạt. `pnpm.cmd test --testTimeout=20000` với database mới `vnwatch_test_buy_1795424846574` và `STORAGE_DIR=storage/qa-buy-20261123` đạt 21/21. Playwright `e2e/mua-ngay.spec.ts` và `e2e/danh-muc-mo-rong.spec.ts` đạt 7/7 trên Chrome với web 5174/API 3002.
- Playwright `e2e/tich-hop.spec.ts --grep "Khách tìm đồng hồ"` đạt thêm 1/1, xác nhận thông báo ảnh lỗi và nhãn VietQR mới với API thật, số lượng mua ngay không cộng vào giỏ cũ, thanh toán/tra cứu/hủy đơn vẫn hoạt động. Typecheck và lint lần cuối đều đạt; dừng các máy chủ QA và khởi động lại API chính. Chưa chạy toàn bộ các bài E2E ngoài phạm vi trên; thư mục không có `.git` nên không tạo commit.

- Dựng monorepo React, Express và Prisma. SQL gốc giữ 14 bảng. Seed 5 tài khoản, 6 danh mục, 12 sản phẩm có album, 5 mã giảm giá, 7 đơn và hội thoại mẫu.
- Hoàn thiện giao diện cửa hàng và quản trị với tìm kiếm văn bản/ảnh, giỏ tạm và DB, checkout COD/VietQR/VNPAY thử nghiệm, chatbot và bàn giao nhân viên.
- API phân quyền theo vai trò, sử dụng giao dịch MySQL và điều kiện tồn kho để tạo/huỷ đơn. Kiểm tra chữ ký cho webhook thanh toán.
- Lệnh chạy và tài khoản đặt trong README. Kết quả thực tế đặt trong `docs/testing/`.
- Trang chủ có ba banner tự chuyển, hỗ trợ điều khiển bằng nút và vuốt trên điện thoại. Hiệu ứng tuân theo tùy chọn giảm chuyển động. Nhóm Bán chạy và Mới về được tải song song và giữ nội dung đang hiển thị trong khi chờ. Thử bằng `pnpm dev` và `pnpm test:e2e`.
- Thêm menu theo danh mục dùng được với chuột, bàn phím và cảm ứng, trang Thương hiệu, bộ lọc kết hợp, so sánh tối đa ba mẫu và trang cẩm nang. Trang chi tiết có nút Mua ngay và gợi ý cùng thương hiệu.
- Lệnh `pnpm seed:catalog` nhập 130 mẫu mở rộng theo mã ổn định, tìm danh mục theo tên và thêm ảnh WebP cho các sản phẩm mới. Thử nâng cấp trên MySQL bằng `pnpm db:verify`, `pnpm seed:catalog`, rồi `pnpm dev`.

## Giả định

- Theo lựa chọn Gemini ngày 23/11/2026, kiến thức tổng quát về sử dụng đồng hồ có thể do mô hình diễn giải; dữ kiện riêng của sản phẩm, tồn kho, giá, xuất xứ, năm sản xuất và cam kết của cửa hàng phải dựa vào dữ liệu đã lưu. Chưa có chính sách đặt trước/sỉ thì đề nghị nhân viên kiểm tra, không tự chốt điều kiện kinh doanh.
- Yêu cầu mới nhất ngày 23/11/2026 thay bước nhập liệu đối soát bằng quyết định trực tiếp của Admin. Máy chủ ghi nhận toàn bộ số tiền phải thanh toán đã lưu trong đơn khi Admin bấm nút; không tự lấy dữ liệu từ ngân hàng và không tạo mã giao dịch ngân hàng giả.
- Theo lựa chọn ngày 23/11/2026, VietQR thủ công nhận vào MB Bank theo thông tin người dùng cung cấp; không cần payOS/SePay hoặc kết nối tài khoản ngân hàng. Vì QR chuyển khoản thông thường không thể bị website thu hồi tại ngân hàng, khách cần liên hệ đối soát trước khi hủy/đổi; giao dịch đã nhận tiền không tự chuyển thành hoàn tiền mô phỏng.
- Theo yêu cầu ngày 23/11/2026, “mua hàng không tự động thêm vào giỏ” áp dụng cho nút “Mua ngay”: chỉ mua sản phẩm/số lượng đang chọn, giữ nguyên các dòng giỏ cũ ngay cả khi mua thành công. Tùy chọn mua ngay nằm trong URL khi mở trang đặt hàng, số lượng chỉnh tiếp trên form được gửi riêng khi xác nhận.
- Giỏ tạm tồn tại trong trình duyệt và người mua đăng nhập trước khi đặt hàng, theo QĐ-03.
- Lượt chạy mẫu dùng MariaDB 11.4 tương thích, trong khi cấu hình Docker mặc định chọn MySQL 8.4. Mô hình Prisma khai báo hai cột dữ liệu JSON đúng theo lược đồ MySQL.
- Trường ghi chú lịch sử lưu dấu đối chiếu của khóa đặt hàng. Mã thử lại hội thoại được lưu tại metadata của tin nhắn khách. Hai cơ chế giữ nguyên cấu trúc 14 bảng.
- OAuth mock không gắn vào tài khoản mật khẩu hoặc tài khoản quản trị đã tồn tại. Khả năng gắn lại tài khoản chỉ áp dụng với hồ sơ nhà cung cấp thật đã xác minh.
- Mục Mới về dùng thứ tự mã sản phẩm cho dữ liệu mẫu. Lược đồ sản phẩm không có ngày tạo.
- Hình đồng hồ được sinh phục vụ demo khi chưa có ảnh được cấp phép. Chính sách trong kho FAQ là nội dung giả định của đồ án.
- Ảnh banner là ảnh minh họa riêng cho VNWatch. Hai banner phụ dẫn đến danh mục thương hiệu Seiko và Longines của cửa hàng mẫu.
- Mã, giá tham khảo và thông số hiển thị được đối chiếu từ các trang danh mục nam, nữ, đôi, treo tường và phụ kiện công khai của Đồng Hồ Duy Anh. Kích thước và loại máy chỉ ghi khi có dữ liệu đối chiếu. Hình minh họa do dự án sinh và lượng tồn kho phục vụ bản demo.

## Cần cấu hình để thử dịch vụ ngoài

Khóa LLM, OAuth, SMTP và VNPAY Sandbox thật thuộc tài khoản dịch vụ của nhóm. Kịch bản mặc định chạy cục bộ với chế độ mock và outbox. CLIP tải mô hình khi được bật và được kiểm thử riêng nếu dùng.

## 22/11/2026 – Ảnh sản phẩm Đồng Hồ Duy Anh

- Nhóm xác nhận có quyền sử dụng ảnh. Đã nhập 235 ảnh WebP cho 47/142 sản phẩm trong MySQL hiện tại, gồm ảnh đại diện, thư viện 5 ảnh và đặc trưng tìm kiếm. Kiểm tra đủ 235 tệp dưới 500 KB; API trả HTTP 200 cho ảnh mẫu.
- Chạy lại khi có ảnh nguồn mới: `pnpm --filter @vnwatch/api exec tsx scripts/import-duy-anh-images.ts`. Nhật ký của lần chạy lại nằm ở `storage/logs/import-duy-anh-retry.log`.
- Giả định: chỉ ghép theo mã mẫu khớp trên trang nguồn và chỉ thay thư viện khi đủ 5 ảnh khác nhau theo QĐ-05. Còn 83 sản phẩm có trang khớp nhưng thiếu ảnh và 12 sản phẩm không tìm thấy trang có mã khớp.
- Kiểm tra: `pnpm lint` đạt. `pnpm test` có 1 bài đạt và 9 bài tích hợp bỏ qua do thiếu cấu hình DB kiểm thử. TypeScript API và web đạt khi chạy `tsc --noEmit` trực tiếp. `pnpm typecheck` dừng tại `prisma generate` do Windows trả EPERM khi thay tệp DLL của Prisma.

## 22/11/2026 – Ảnh thật ở bộ sưu tập trang chủ

- Hai tab “Bán chạy” và “Mới về” dùng `GET /api/san-pham?anhThat=1` với thứ tự hiện có và giới hạn 8 sản phẩm mỗi tab. Bộ lọc tùy chọn áp dụng trước khi phân trang. Danh mục và tìm kiếm hiện có tiếp tục hoạt động với truy vấn cũ.
- Giả định: mục trang chủ chỉ lấy các sản phẩm đang kinh doanh có ảnh đại diện thuộc bộ ảnh đã nhập từ Duy Anh. Nhận diện theo tiền tố tệp `duy-anh-`. Nếu không có kết quả, dùng thông báo lọc hiện có.
- Đã kiểm tra bằng Chrome tại `http://localhost:5173`: cả hai tab đều tải 8/8 ảnh thật từ 47 mẫu đủ điều kiện. `pnpm lint` đạt và `pnpm test` đạt 11/11 trên CSDL thử cục bộ `vnwatch_test` với tệp mẫu riêng trong `storage/qa-home-real-photos`.
- `pnpm typecheck` đã chạy nhưng Prisma không thay được DLL đang mở trên Windows (EPERM). `tsc --noEmit` cho API và web đều đạt với Prisma Client hiện có.

## 22/11/2026 – Nút mua hàng trên thẻ sản phẩm

- Thay “So sánh” bằng “Mua ngay” và “Thêm vào giỏ hàng” trên thẻ ở trang chủ, danh mục, kết quả tìm kiếm và sản phẩm liên quan. Nút so sánh vẫn có ở trang chi tiết.
- Giả định: mỗi lần bấm thêm 1 sản phẩm. “Thêm vào giỏ hàng” giữ nguyên trang và hiện xác nhận. “Mua ngay” tiếp tục đến trang đặt hàng theo luồng hiện có, yêu cầu đăng nhập nếu là khách vãng lai. Khóa nút khi hết hàng và hiện lỗi máy chủ ngay trên thẻ.
- `pnpm lint` và `pnpm test:e2e e2e/danh-muc-mo-rong.spec.ts` đạt (5/5). Kiểm tra TypeScript API và web trực tiếp đều đạt. `pnpm typecheck` bị chặn ở bước Prisma cập nhật DLL trên Windows (EPERM).
- `pnpm test --testTimeout=20000` đạt 11/11 sau khi sao lưu và nạp lại dữ liệu mẫu vào CSDL riêng vnwatch_test.

## 22/11/2026 – Đăng nhập trước khi thêm vào giỏ

- Cập nhật QĐ-03. “Thêm vào giỏ hàng” và “Mua ngay” yêu cầu đăng nhập trên thẻ và trang chi tiết. Giả định: đăng nhập thành công sẽ quay lại URL đang xem và khách bấm lại thao tác. Các yêu cầu giỏ hàng hết phiên cũng quay về đăng nhập.
- Ngừng tạo giỏ tạm trên trình duyệt. Giữ luồng đồng bộ giỏ cũ sau khi đăng nhập. API kiểm tra tồn và xem giỏ tạm yêu cầu xác thực như các API giỏ hàng khác. Đã kiểm tra máy chủ cục bộ trả 401 cho thao tác thêm, kiểm tra tồn, xem giỏ tạm và đồng bộ khi chưa đăng nhập.
- `pnpm lint` đạt. `pnpm test --testTimeout=20000` đạt 11/11 trên CSDL thử. TypeScript API và web đạt khi chạy trực tiếp. `pnpm typecheck` bị chặn tại bước Prisma cập nhật DLL trên Windows (EPERM).
- Playwright đạt 5/5 bài danh mục và 1/1 bài đăng nhập, thêm giỏ và thanh toán VietQR trên máy chủ thử dùng vnwatch_test.

## 22/11/2026 – Tiếp tục mua hàng sau đăng nhập

- Theo QĐ-03, ghi nhớ sản phẩm và số lượng từ thao tác của khách. Sau khi đăng nhập, gửi yêu cầu thêm qua API giỏ và chuyển thẳng đến giỏ hoặc đặt hàng. Lỗi thêm giỏ được hiển thị trước khi khách tiếp tục mua.
- Dùng “Quay lại” ở trang giỏ, đặt hàng, thanh toán và đơn hàng. Khi mở thẳng trang mà chưa có lịch sử, nút dẫn tới danh mục hoặc giỏ hàng tùy bước.
- Giả định: “Mua ngay” dùng luồng đơn hàng hiện có và tiếp tục với các dòng trong giỏ. Trang đặt hàng cho chỉnh số lượng từng dòng khi rời ô hoặc nhấn Enter. API kiểm tra tồn kho và trả lại tiền tạm tính. Sau khi đổi số lượng, mã giảm giá đã áp dụng cần được áp dụng lại.
- Kiểm tra: `pnpm lint`, 11/11 bài API và 6/6 bài Playwright đạt trên CSDL thử. Bài VietQR kiểm tra luồng đăng nhập rồi thêm giỏ, nút quay lại, mua ngay, từ chối vượt tồn kho và cập nhật số lượng/tạm tính. TypeScript API và web đạt khi kiểm tra trực tiếp. `pnpm typecheck` bị chặn ở bước Prisma thay DLL trên Windows (EPERM).

## 22/11/2026 – Quản lý trạng thái, thanh toán và hủy đơn

- Đăng nhập thành công với vai trò Admin chuyển đến `/admin`. Ngày đặt hiện cả giờ và phút theo giờ Việt Nam. Danh sách và tổng quan quản trị hiển thị, lọc và tự cập nhật đơn trực tuyến **Chờ thanh toán** dựa trên bản ghi thanh toán hiện có.
- Giả định theo QĐ-18: chỉ tự chuyển từ **Chờ xác nhận** sang **Đã xác nhận** sau 150 giây kể từ khi nhận tiền trực tuyến. Các bước đóng gói, giao và hoàn thành do quản trị cập nhật. Tiến trình quét lại mỗi 5 giây và ghi lịch sử trong giao dịch.
- Khách có thể xác nhận hủy đơn của mình khi còn chờ xác nhận. Nút **Hủy thanh toán** hủy đơn trực tuyến chưa trả tiền. Hủy hoàn tồn kho đúng một lần. Đơn thử nghiệm đã trả tiền đổi sang **Đã hoàn tiền**. VNPAY chế độ thật yêu cầu đối soát và xử lý hoàn tiền qua VNWatch.
- Kiểm tra: `pnpm test --testTimeout=20000` 12/12, `pnpm lint` đạt và 2 bài Playwright VietQR/đăng nhập quản trị đạt trên máy chủ thử cục bộ. API và web đạt kiểm tra TypeScript trực tiếp. `pnpm typecheck` bị chặn tại bước Prisma cập nhật DLL Windows (EPERM).

## 22/11/2026 – Xử lý đơn thủ công, đổi thanh toán, mã giảm giá và tìm ảnh

- Bỏ tiến trình tự xác nhận đơn. Admin cập nhật theo các bước hiện có dựa trên tình trạng thực tế, còn kết quả thanh toán chỉ cập nhật bản ghi thanh toán.
- “Hủy thanh toán” vô hiệu hóa lần thanh toán thử nghiệm và quay về `/dat-hang?don=...`. Chọn lại COD, VietQR hoặc VNPAY dùng cùng mã đơn và bản ghi thanh toán. Giữ số lượng đã giữ kho, giá và lịch sử. VNPAY chế độ thật cần đối soát khi giao dịch cũ còn hiệu lực.
- Thêm quản trị tạo, sửa, bật và ngừng mã. Seed thêm `CHAO5` (5% từ 1.500.000 đ), `DONGHO200` (200.000 đ từ 3.000.000 đ), `VNWATCH15` (15% từ 6.000.000 đ). Chạy `pnpm --filter @vnwatch/api exec tsx prisma/seed-coupons.ts` để bổ sung vào cơ sở dữ liệu đang dùng.
- Bổ sung chụp ảnh bằng camera, đối chiếu cấu trúc ngoài màu với đặc trưng hiện có, và xóa kết quả ảnh cũ khi ảnh mới lỗi. Bộ màu-hash offline ước lượng độ tương đồng, nên ảnh đồng hồ khác góc hoặc bố cục nhiều có thể bị từ chối. Giữ các thông báo nguyên văn ở rẽ nhánh 2 và 3.
- Kiểm tra: `pnpm test --testTimeout=20000` đạt 13/13, lint đạt, 2 bài Playwright VietQR/quản trị đạt. Chrome dùng camera mô phỏng đã chụp ảnh, tìm và mở đúng mẫu. API xác nhận một ảnh đồng hồ thật hợp lệ, từ chối ảnh hỏng, ảnh trắng, ảnh nhiễu và 8 ảnh nền không liên quan. TypeScript API/web đạt khi chạy trực tiếp. `pnpm typecheck` bị chặn tại bước Prisma thay DLL trên Windows (EPERM).

## 22/11/2026 – Tư vấn chatbot theo UC2

- Sửa bộ phân tích tiếng Việt để phân biệt giá tối thiểu, tối đa và khoảng giá, nhận tên thương hiệu từ danh mục, loại máy, kích thước mặt và mục đích sử dụng. Một yêu cầu tìm mới như “cho tôi các mẫu đồng hồ trên 30 triệu” bắt đầu bộ tiêu chí mới. Các câu nối tiếp ngắn giữ ngữ cảnh, ví dụ “Casio”, “thử hãng khác” và “mẫu đầu tiên dùng dây gì?”.
- Gợi ý lấy từ sản phẩm đang kinh doanh, còn hàng và đúng tiêu chí trong MySQL. Thẻ sản phẩm hiển thị giá hiện tại, thông số có căn cứ và liên kết chi tiết. Thiếu thông tin thì hỏi bổ sung. Nếu không có mẫu, gợi ý đổi tiêu chí và chờ khách chọn.
- Tra FAQ theo chủ đề, tra cứu đơn bằng quyền chủ đơn hoặc mã đơn và số điện thoại nhận hàng. Khách xác nhận chuyển tiếp bằng nút trong chat, có thể từ chối hoặc để lại liên hệ nếu nhân viên chưa trực tuyến. Luồng lỗi giữ yêu cầu để thử lại và không sửa giỏ hàng, đơn hàng hoặc tài khoản.
- Giả định: chế độ mặc định vẫn là `mock` theo QĐ-07. Giá “tầm X” là mức tối đa. Mặt “X mm” cho phép sai lệch ±2 mm, khoảng mặt ghi rõ được xét theo giới hạn đó. Mục đích bơi/lặn dùng mức chống nước khai báo trong danh mục để lọc.
- Đã chạy 17/17 bài Vitest/Supertest (`pnpm test --testTimeout=20000`), Playwright luồng chatbot và kiểm tra Chrome ở viewport 390 px với đúng câu “trên 30 triệu”. Lint và TypeScript trực tiếp đạt. `pnpm typecheck` bị chặn ở bước cập nhật DLL Prisma trên Windows (EPERM).

## 22/11/2026 – Chuyển chủ đề tư vấn dây đeo và tạo đoạn chat mới

- Phân biệt mua dây rời với hỏi về dây của một mẫu đồng hồ. Khi chuyển từ đồng hồ sang dây rời, bỏ giá và thông số từ yêu cầu cũ, rồi đối chiếu với danh mục Dây đeo đồng hồ. So khớp chất liệu và bề rộng nếu dữ liệu có thông số. Hỏi mã mẫu và bề rộng chân dây hoặc đề nghị nhân viên kiểm tra khi chưa xác định được độ vừa.
- Bổ sung đồng ý chuyển tiếp bằng câu trả lời trực tiếp, cùng cơ chế xác nhận hiện có bằng nút. Hệ thống đưa hội thoại và ngữ cảnh đã lưu vào hàng chờ.
- Giả định: nút “Đoạn chat mới” mở một hội thoại rỗng và lưu mã hội thoại hiện tại cho lần mở sau. Hội thoại cũ vẫn lưu trên máy chủ để giữ lịch sử hỗ trợ. Đối với khách vãng lai, quyền truy cập từ trình duyệt gắn với đoạn chat hiện tại qua cookie.
- Kiểm tra: 18/18 bài Vitest/Supertest, Playwright UC2 ở chiều rộng 390 px, lint và TypeScript trực tiếp đều đạt. Trên VNWatch cục bộ đã xác minh lần hỏi mua dây sau câu trên 30 triệu chỉ trả sản phẩm dây đeo và đoạn chat mới mở với lịch sử trống. `pnpm typecheck` bị chặn tại Prisma cập nhật DLL Windows (EPERM).

## 22/11/2026 – Thao tác trạng thái trên danh sách và hủy đơn khi chọn lại thanh toán

- Thêm nút “Cập nhật trạng thái” ngay dưới nhãn của từng đơn còn xử lý được trong trang quản trị. Nút mở hộp thoại chọn bước tiếp theo và ghi chú, dùng API chuyển trạng thái thủ công hiện có. Đơn trực tuyến chưa thanh toán hiển thị lý do chưa thể xác nhận.
- Thêm “Hủy đơn hàng” cạnh nút xác nhận phương thức ở `/dat-hang?don=...`. Hộp thoại yêu cầu xác nhận, dùng nghiệp vụ hủy hiện có và mở chi tiết đơn sau khi thành công.
- Kiểm tra: 18/18 bài Vitest/Supertest và 2 bài Playwright đạt. Playwright kiểm tra chuyển từ chờ xác nhận đến vận chuyển bằng nút trên danh sách, hủy thanh toán giữ tồn đã đặt, rồi hủy đơn và hoàn tồn. Lint và TypeScript trực tiếp đạt. `pnpm typecheck` bị chặn tại Prisma cập nhật DLL Windows (EPERM).

## 23/11/2026 – Lịch sử trò chuyện theo tài khoản khách hàng

- Thêm “Lịch sử chat” trong khung tư vấn. Danh sách lấy từ MySQL và chỉ trả dữ liệu của tài khoản khách hàng đã xác thực. Khi mở đoạn cũ, dùng API kiểm tra quyền chủ hội thoại hiện có và tiếp tục với ngữ cảnh của đoạn đó. “Đoạn chat mới” vẫn lưu lại các đoạn đã có tin nhắn.
- Giả định: danh sách chỉ hiện đoạn có tin nhắn, theo lần cập nhật gần nhất, 20 đoạn mỗi trang. Khi mở, hiển thị 60 tin gần nhất và có nút tải tin cũ hơn. Đoạn đã đóng chỉ xem. Khách vãng lai tiếp tục dùng đoạn chat hiện tại qua cookie.
- Kiểm tra: 19/19 bài Vitest/Supertest và hai bài Playwright chatbot đạt trên CSDL thử. Đã xác minh hai tài khoản chỉ thấy hội thoại của mình, có thể mở lại sau khi xóa dấu nhớ trên trình duyệt và đọc tin nhắn ngoài 60 tin gần nhất. Lint và TypeScript API/web trực tiếp đạt. `pnpm typecheck` bị chặn tại bước cập nhật DLL Prisma trên Windows (EPERM).

## 30/11/2026 – Hướng dẫn chia sẻ dự án qua GitHub

- Bổ sung README: tạo repository trống trong tài khoản `lev-q`, khởi tạo Git, cấu hình tác giả commit, kiểm tra tệp bị bỏ qua và vùng chờ, commit/push qua HTTPS, mời cộng tác viên, clone và dựng môi trường trên máy thành viên. Bổ sung cách làm việc theo nhánh và Pull Request.
- Hướng dẫn cài pnpm đúng bản `10.30.3`, tạo `.env` với bí mật riêng, chọn Docker/MySQL cục bộ, xử lý xung đột cổng, khởi tạo 14 bảng và seed. Giải thích database và tệp `storage/` không được GitHub tự đồng bộ.
- Giả định: dùng tên repository `VNWatch-MySQL`, ưu tiên riêng tư cho nhóm; người dùng có thể đổi tên và thay URL trong lệnh. Yêu cầu là hướng dẫn nên chưa khởi tạo Git, tạo repository hay đẩy mã. Thư mục hiện chưa phải Git repository, vì vậy chưa tạo commit tài liệu.
- Kiểm tra: `pnpm lint` đạt; `pnpm test` đạt 22 bài, bỏ qua 22 bài tích hợp vì chưa có `VNWATCH_TEST_DATABASE_URL` trong môi trường chạy. `pnpm typecheck` đã chạy: shared và web đạt, API bị EPERM khi Prisma thay `query_engine-windows.dll.node`; chạy thêm `pnpm --filter @vnwatch/api exec tsc --noEmit` đạt. Không thay đổi mã ứng dụng và không chạy E2E cho thay đổi tài liệu.
- Môi trường công cụ chưa có pnpm trong PATH: dùng Corepack tải pnpm vào thư mục tạm và tạo shim tạm để chạy các lệnh trên, không đổi cấu hình máy hay dependency dự án.
- Còn lại: chủ dự án thực hiện các bước tạo/push GitHub, mời thành viên; xác minh cài mới trên máy thành viên. Cần giải phóng DLL Prisma trước khi chạy lại đầy đủ `pnpm typecheck` và cấu hình database thử riêng để chạy các bài tích hợp.

## 30/11/2026 – README chỉ hướng dẫn chạy trên máy khác

- Theo yêu cầu mới, rút gọn README thành hướng dẫn cài phần mềm, lấy mã nguồn, tạo `.env`, cài thư viện, khởi tạo database qua Docker hoặc MySQL/phpMyAdmin, seed, truy cập website và chạy lại. Giữ tài khoản mẫu và cách xử lý lỗi phục vụ khởi chạy; bỏ hướng dẫn tạo/push repository, cộng tác, giới thiệu nghiệp vụ, kiến trúc và cấu hình dịch vụ nâng cao.
- Dùng URL clone `https://github.com/lev-q/VNWatch.git` theo remote hiện tại; giữ pnpm `10.30.3` và yêu cầu Node.js từ `20.19` theo `package.json`.
- Giả định: hướng dẫn PowerShell trên Windows theo môi trường nhóm đang sử dụng; chạy thử với chatbot và thanh toán mô phỏng, database mới riêng trên từng máy.
- Kiểm tra: `pnpm typecheck`, `pnpm lint`, `pnpm test` đều chạy thành công qua shim pnpm tạm đã có. Typecheck lần này tạo Prisma Client và kiểm tra toàn bộ workspace thành công. Test đạt 22 bài; 22 bài tích hợp bị bỏ qua do chưa cấu hình `VNWATCH_TEST_DATABASE_URL`. `git diff --check` đạt. Không chạy E2E vì chỉ sửa tài liệu.
- Còn lại: xác minh toàn bộ quy trình cài mới trên máy thành viên; các lệnh khởi tạo database/seed/dev trong README chưa được chạy trên một máy mới trong lần sửa tài liệu này.
