**MỤC LỤC**

		**LỜI CẢM ƠN**	i

		**MỞ ĐẦU**	**v**

		Chương 1.	Khảo sát hệ thống	1

		1.1	Khảo sát sơ bộ	1

		1.1.1	Giới thiệu về chung về hệ thống	1

		1.1.2	Tài liệu thu thập được	1

		1.2	Khảo sát chi tiết	1

		1.2.1	Hoạt động của hệ thống	1

		1.2.2	Các yêu cầu chức năng	2

		1.2.3	Các yêu cầu phi chức năng	2

		Chương 2.	Phân tích hệ thống	3

		2.1	Biểu đồ use case	3

		2.1.1	Biểu đồ Uc tổng quát	3

		2.1.2	Biểu đồ UC phân rã	3

		2.2	Mô tả chi tiết các use case	3

		2.2.1	Mô tả use case <tên use case 1>	3

		2.2.2	Mô tả use case <tên use case 2>	3

		2.2.3	Mô tả use case <tên use case n>	4

		2.3	Phân tích các use case	4

		2.3.1	Phân tích use case <Tên use case 1>	4

		2.3.2	Phân tích use case <Tên use case 2>	4

		2.3.3	Phân tích use case <Tên use case n>	4

		2.4	Thiết kế cơ sở dữ liệu	5

		2.4.1	Biểu đồ thực thể liên kết	5

		2.4.2	Mô tả vắn tắt các thực thế	5

		2.4.3	Thiết kế bảng	5

		Chương 3.	Thiết kế, cài đặt và kiểm thử	7

		3.1	Thiết kế giao diện	7

		3.1.1	Giao diện use case <Tên use case 1>	7

		3.1.2	Giao diện use case <Tên use case 2>	7

		3.2	Giới thiệu công cụ và ngôn ngữ lựa chọn	7

		3.3	Cài đặt chương trình	7

		3.3.1	Chức năng 1	7

		3.3.2	Chức năng 2	7

		Chương 4.	Kiểm thử	8

		4.1	Lập kế hoạch kiểm thử;	8

		4.2	Thiết kế testcases;	8

		4.3	Thực thi  và viết báo cáo kiểm thử.	8

		KẾT LUẬN VÀ KIẾN NGHỊ	9

		Tài liệu tham khảo	10

	

**MỞ ĐẦU**

**1. Lý do chọn đề tài**

Thương mại điện tử tại Việt Nam đang phát triển mạnh, trong khi đồng hồ đeo tay là mặt hàng có giá trị cao, nhiều thông số kỹ thuật, đòi hỏi website bán hàng phải hỗ trợ tốt việc tra cứu và so sánh sản phẩm. Qua khảo sát một số website bán đồng hồ hiện có, nhóm nhận thấy các hệ thống này còn hạn chế về trải nghiệm người dùng như bộ lọc phức tạp, quy trình thanh toán nhiều bước. Đây là lý do nhóm chọn đề tài "Thiết kế và xây dựng website bán đồng hồ trực tuyến VNWatch", nhằm vận dụng kiến thức đã học và xây dựng một sản phẩm có tính ứng dụng thực tế.

**2. Mục tiêu nghiên cứu**

- Khảo sát, phân tích nghiệp vụ bán hàng trực tuyến trong lĩnh vực kinh doanh đồng hồ.

- Thiết kế cơ sở dữ liệu và xây dựng website VNWatch với các nghiệp vụ: quản lý sản phẩm, đơn hàng, thanh toán, bảo hành.

- Lựa chọn và áp dụng công nghệ web phù hợp để xây dựng hệ thống hoàn chỉnh, có khả năng vận hành ổn định.

- Tối ưu trải nghiệm người dùng ở khâu tìm kiếm, lọc sản phẩm và thanh toán.

**3. Đối tượng nghiên cứu**

Quy trình nghiệp vụ bán hàng trực tuyến ngành đồng hồ. Phương pháp phân tích thiết kế hệ thống theo hướng đối tượng (UML). Mô hình cơ sở dữ liệu quan hệ, các công nghệ, ngôn ngữ lập trình và công cụ phát triển web phù hợp với đề tài.

**4. Phạm vi nghiên cứu**

- Không gian: cửa hàng đồng hồ VNWatch tại Hà Nội (giả định), tham khảo nghiệp vụ từ các website đồng hồ đang hoạt động tại Việt Nam.

- Thời gian: thực hiện trong khoảng 12 tuần.

- Lĩnh vực: giới hạn ở các chức năng dành cho khách hàng như tìm kiếm, đặt hàng, thanh toán và quản trị viên như quản lý sản phẩm, đơn hàng, bảo hành, chưa mở rộng sang quản lý chuỗi cung ứng hay đa chi nhánh.

**5. Kết quả mong muốn đạt được**

- Website VNWatch hoàn chỉnh, vận hành ổn định trên môi trường thử nghiệm.

- Đầy đủ chức năng: tìm kiếm lọc sản phẩm, giỏ hàng, thanh toán, quản lý đơn hàng, quản lý sản phẩm, tra cứu bảo hành.

- Cơ sở dữ liệu chuẩn hóa, thuận tiện mở rộng về sau.

- Giao diện thân thiện, tối ưu cho thiết bị di động.

**6. Cấu trúc báo cáo**

Ngoài Mở đầu và Kết luận, báo cáo gồm 4 chương:

- Chương 1: Khảo sát hệ thống – khảo sát sơ bộ, khảo sát chi tiết, yêu cầu chức năng và phi chức năng.

- Chương 2: Phân tích hệ thống – biểu đồ use case, mô tả và phân tích use case, thiết kế cơ sở dữ liệu.

- Chương 3: Thiết kế, cài đặt và kiểm thử – thiết kế giao diện, công nghệ sử dụng, cài đặt các chức năng chính.

- Chương 4: Kiểm thử – kế hoạch kiểm thử, thiết kế testcase, kết quả kiểm thử.

# **KHẢO SÁT HỆ THỐNG**

## **Khảo sát sơ bộ**

### **Giới thiệu về chung về hệ thống**

1.1.1.1) Giới thiệu cửa hàng

Cửa hàng đồng hồ VNWatch, địa chỉ tại số 298 Cầu Diễn, phường Phúc Diễn, quận Bắc Từ Liêm, thành phố Hà Nội, hoạt động trong lĩnh vực bán lẻ đồng hồ đeo tay chính hãng. Các nhóm sản phẩm và dịch vụ chính gồm: Đồng hồ nam, đồng hồ nữ, đồng hồ thông minh và dịch vụ hậu mãi.

Hiện tại, toàn bộ hoạt động bán hàng được thực hiện trực tiếp tại quầy; việc quản lý hàng hóa, đơn hàng và phiếu bảo hành chủ yếu dựa trên sổ sách và các tệp Excel rời rạc giữa các bộ phận, dẫn đến khó khăn khi cần tra cứu nhanh hoặc tổng hợp báo cáo. Trước nhu cầu mở rộng kênh phân phối, cửa hàng đặt ra yêu cầu xây dựng một website bán hàng trực tuyến để số hóa quy trình nghiệp vụ hiện có.

1.1.1.2) Sơ đồ tổ chức và chức năng nhiệm vụ

Hình 1.1 – Sơ đồ tổ chức cửa hàng VNWatch

- Quản lý cửa hàng: Điều hành toàn bộ hoạt động kinh doanh. Phê duyệt kế hoạch nhập hàng, chính sách giá và khuyến mãi. Giám sát các bộ phận, theo dõi báo cáo doanh thu để ra quyết định chiến lược.

- Bộ phận Bán hàng và CSKH: Tư vấn, hỗ trợ khách hàng tìm đúng nhu cầu và chốt đơn. Lập hóa đơn, tiếp nhận phản hồi, giải quyết khiếu nại và đổi trả.

- Bộ phận Kho và Vận hành: Kiểm đếm, nhập kho và theo dõi biến động tồn kho theo từng mã sản phẩm. Đóng gói, bàn giao cho đơn vị vận chuyển và cập nhật trạng thái vận đơn.

- Bộ phận Kỹ thuật và Bảo hành: Kiểm tra chất lượng đồng hồ trước khi nhập và xuất bán. Tiếp nhận thông tin bảo hành, thực hiện sửa chữa, bảo dưỡng, thay pin và cắt mắt dây.

- Bộ phận Kế toán: Đối soát các khoản thu chi, xuất hóa đơn và tổng hợp báo cáo tài chính theo kỳ.

1.1.1.3) Khảo sát các website bán đồng hồ hiện có

Để có căn cứ thực tiễn khi xây dựng VNWatch, nhóm đã tiến hành phân tích luồng hệ thống của hai website thương mại điện tử trong lĩnh vực đồng hồ đang hoạt động ổn định tại Việt Nam: Đồng hồ Hải Triều (donghohaitrieu.com) và XWatch (xwatch.vn). Đây là hai hệ thống có quy mô sản phẩm lớn và nghiệp vụ bán hàng trực tuyến đã được vận hành lâu năm, phù hợp để tham khảo cách tổ chức dữ liệu và luồng nghiệp vụ.

Phương pháp khảo sát: nhóm trực tiếp truy cập từng website, đóng vai một khách hàng thông thường, thao tác qua ba luồng chính: tìm kiếm và lọc sản phẩm, xem chi tiết sản phẩm, giỏ hàng và thanh toán, đồng thời ghi lại bằng ảnh chụp màn hình.

Bảng 1.1.Một số đặc điểm nghiệp vụ của các website được khảo sát.

| **Tiêu chí** | **Đồng hồ Hải Triều** | **XWatch** |
| --- | --- | --- |
| Bộ lọc sản phẩm | Hỗ trợ lọc theo nhiều tiêu chí (thương hiệu, giá, loại máy, chất liệu dây...) | Hỗ trợ lọc cơ bản theo thương hiệu và mức giá |
| Dữ liệu sản phẩm | Thông số kỹ thuật chuẩn hóa, đầy đủ (Thương hiệu, số hiệu sản phầm, xuất xứ, đường kính mặt, chất liệu vỏ, dây, loại máy, mức chống nước, bảo hành,…) | Có thông số kỹ thuật đầy đủ, kèm nội dung tư vấn chọn size |
| Quy trình đặt hàng | Đặt hàng  qua giỏ hàng,  xác nhận thông tin giao hàng và thanh toán theo nhiều bước. | Đặt hàng trực tuyến bằng cách gọi đặt mua. |
| Tra cứu bảo hành | Có cổng tra cứu tình trạng bảo hành trực tuyến thông qua Số điện thoại và Mã phiếu. | Có trang giới thiệu chính sách bảo hành chung |

1.1.1.4) Kết luận hướng đi

Qua khảo sát, nhóm nhận thấy các hệ thống trên đã xây dựng được cấu trúc dữ liệu sản phẩm và quy trình bán hàng chuẩn mực, đáp ứng tốt nhu cầu mua sắm trực tuyến. Đây là những cơ sở thực tiễn quan trọng để nhóm tham khảo và kế thừa.

Vì vậy, nhóm quyết định xây dựng mới hoàn toàn website VNWatch, quy mô phù hợp với một cửa hàng. Trên cơ sở kế thừa cấu trúc dữ liệu sản phẩm và luồng nghiệp vụ đã tham khảo được, đồng thời mở rộng và tối ưu thêm một số điểm cho phù hợp với đối tượng khách hàng mục tiêu của cửa hàng:

- Tối ưu trải nghiệm tìm kiếm và tư vấn: Tinh gọn bộ lọc sản phẩm, đồng thời ứng dụng trợ lý ảo (AI Chatbot) để tự động hóa khâu hỗ trợ khách hàng 24/7.

- Tối ưu hóa quy trình đặt hàng và thanh toán: Cải tiến luồng giao dịch nhằm giảm thiểu các bước thao tác và mất thời gian, đồng thời hỗ trợ phương thức thanh toán trực tuyến tiện lợi, giúp quá trình chốt đơn diễn ra nhanh chóng và liền mạch.

- Nâng cao tính minh bạch khi mua hàng: Cung cấp chức năng tra cứu trạng thái đơn hàng trực tuyến, giúp khách hàng chủ động theo dõi tiến độ xử lý và giao nhận một cách nhanh chóng, tiện lợi.

1.1.1.5) Đánh giá tính khả thi

- Về thời gian: Dự án dự kiến triển khai trong khoảng 12 tuần. Đủ để thực hiện từ khâu khảo sát, phân tích thiết kế, đến lập trình và kiểm thử hệ thống.

- Về chi phí: Dự án tận dụng tối đa các công cụ và dịch vụ đám mây miễn phí để triển khai môi trường demo, giúp tối ưu và đảm bảo an toàn về mặt ngân sách.

- Về kỹ thuật và nhân sự: Đội ngũ phát triển gồm 5 thành viên đã có nền tảng về lập trình web và quản trị cơ sở dữ liệu. Đáp ứng được việc xây dựng các luồng nghiệp vụ cốt lõi và các tính năng mở rộng cơ bản.

**Kết luận:** Dự án hoàn toàn khả thi, cấu trúc công nghệ lựa chọn phù hợp với định hướng mở rộng của cửa hàng VNWatch, đảm bảo khả năng triển khai thành công và đưa vào vận hành đúng kế hoạch.

### **Tài liệu thu thập được**

- Tài liệu thu thập được khi truy cập vào trang web [donghohaitrieu.com](https://donghohaitrieu.com/?utm_source=google&utm_medium=cpc&utm_campaign=search-hai-trieu-ha-noi&utm_content=dong-ho-hai-trieu-ha-noi&network=g&gad_source=1&gad_campaignid=17831446691&gbraid=0AAAAADi3I5J8YQT7F7uDqIfY87yHiRXkr&gclid=Cj0KCQjw5vLVBhCiARIsAD56SFJLnbCaM1QxDkZRMiSAvWi9I_51p9zV8dM73f4Amu0y8tmff9kuQ_4aAoZMEALw_wcB)

*Hình 1.2. Cấu trúc phân loại danh mục sản phẩm*

*Hình 1.3. Giao diện bộ lọc sản phẩm với nhiều tiêu chí phức tạp*

*Hình 1.4. Thông số kỹ thuật chi tiết của một mã sản phẩm*

*Hình 1.5. Tra cứu bảo hành và chính sách dịch vụ sửa chữa bảo hành*

*Hình 1.6. Biểu mẫu quản lý giỏ hàng trực tuyến*

*Hình 1.7. Form thu thập thông tin nhận hàng của khách*

*Hình 1.8. Hướng dẫn thanh toán chuyển khoản thủ công qua số tài khoản*

- Tài liệu thu thập được khi truy cập vào trang web xwatch.com

*Hình 1.9. Khung chat hỗ trợ khách hàng trực tuyến truyền thống*

## **Khảo sát chi tiết**

### **Hoạt động của hệ thống**

**1. Tìm kiếm sản phẩm ( Lê Văn Quang )**

Tại thanh tìm kiếm, khách hàng chọn một trong hai hình thức tìm kiếm: theo từ khoá hoặc theo hình ảnh.

Nếu tìm kiếm theo từ khoá, khách hàng nhập thông tin của chiếc đồng hồ cần tìm (tên sản phẩm, thương hiệu...); hệ thống truy vấn dữ liệu sản phẩm theo từ khoá và hiển thị danh sách sản phẩm phù hợp. Nếu không có sản phẩm nào khớp với từ khoá, hệ thống hiển thị thông báo không có sản phẩm cần tìm kiếm.

Nếu tìm kiếm theo hình ảnh, khách hàng tải lên hoặc chụp ảnh chiếc đồng hồ mình quan tâm. Mô-đun AI Visual Search trích xuất đặc trưng của hình ảnh rồi so sánh với cơ sở dữ liệu ảnh sản phẩm để xác định các sản phẩm tương đồng. Nếu ảnh có sản phẩm tương đồng, mô-đun AI trả về danh sách để hệ thống hiển thị cho khách hàng; nếu không, hệ thống thông báo hình ảnh lỗi/không phù hợp và yêu cầu khách hàng tải lên ảnh khác để tìm kiếm lại.

 *Hình 1.10. Sơ đồ BPMN – Hoạt động Tìm kiếm sản phẩm*

**2. Chatbot AI tư vấn khách hàng ( Kiều Văn Minh )**

Khách hàng nhập câu hỏi bất kỳ vào khung chat hiển thị trên website (ví dụ: chính sách đổi trả, cách chọn đồng hồ phù hợp, trạng thái đơn hàng...). Chatbot AI phân tích ý định câu hỏi bằng kỹ thuật xử lý ngôn ngữ tự nhiên (NLP).

Nếu là câu hỏi thường gặp, chatbot trả lời trực tiếp từ kho tri thức (FAQ) đã xây dựng sẵn. Nếu câu hỏi liên quan đến tư vấn sản phẩm hoặc tra cứu đơn hàng, chatbot truy vấn dữ liệu tương ứng từ hệ thống rồi tổng hợp câu trả lời kèm gợi ý sản phẩm phù hợp. Nếu không nhận diện được ý định câu hỏi, chatbot đề nghị chuyển tiếp cho nhân viên tư vấn hỗ trợ trực tiếp.

*Hình 1.11 . Sơ đồ BPMN – Hoạt động Tương tác với Chatbot.*

**3. Quản lý giỏ hàng ( Trương Thị Mỹ Duyên )**

Khi khách hàng chọn một sản phẩm từ danh sách, hệ thống hiển thị trang chi tiết sản phẩm gồm hình ảnh, mô tả, thông số kỹ thuật, giá bán và tình trạng còn hàng. 

Khách hàng lựa chọn số lượng mong muốn và nhấn nút “Thêm vào giỏ”. Hệ thống kiểm tra số lượng tồn kho thực tế; nếu vượt quá tồn kho, hệ thống thông báo và yêu cầu điều chỉnh lại số lượng. Nếu hợp lệ, hệ thống cập nhật giỏ hàng và hiển thị thông báo thêm vào giỏ hàng thành công.

*Hình 1.12. Sơ đồ BPMN – Hoạt động Quản lý giỏ hàng*

**4. Đặt hàng và thanh toán trực tuyến ( Đỗ Huy Hoàng )**

Khi có nhu cầu mua hàng, khách hàng truy cập giỏ hàng, kiểm tra lại danh sách sản phẩm rồi chọn “Đặt hàng”. Hệ thống yêu cầu khách hàng chọn/nhập địa chỉ giao hàng, chọn hình thức thanh toán (COD hoặc thanh toán trực tuyến) và có thể áp dụng mã giảm giá.

Sau khi khách hàng xác nhận, hệ thống kiểm tra lại tồn kho. Nếu còn đủ hàng, hệ thống tạo đơn hàng mới, trừ tồn kho ngược lại, hệ thống thông báo hết hàng và dừng quá trình đặt hàng. 

 *Hình 1.13. Sơ đồ BPMN – Hoạt động đặt hàng và thanh toán trực tuyến*

**5. Quản lý sản phẩm ( Nguyễn Thái Hảo )**

Khi có nhu cầu cập nhật dữ liệu hàng hóa, quản trị viên chọn chức năng "Quản lý sản phẩm". Hệ thống sẽ trích xuất và hiển thị danh sách toàn bộ sản phẩm hiện có kèm theo trạng thái tồn kho. 

Quản trị viên lựa chọn thao tác thêm mới, chỉnh sửa thông tin, hoặc xóa các sản phẩm không còn kinh doanh. Quản trị viên nhập các dữ liệu cần thiết vào biểu mẫu, sau đó nhấn xác nhận. 

Khi quản trị viên xác nhận thao tác, hệ thống tự động kiểm tra tính hợp lệ của các dữ liệu vừa nhập. Nếu phát hiện trường thông tin bị trống hoặc sai định dạng, hệ thống sẽ báo lỗi trên màn hình để quản trị viên chỉnh sửa lại. 

Khi dữ liệu đã hoàn toàn hợp lệ, hệ thống lập tức cập nhật vào cơ sở dữ liệu và hiển thị danh sách sản phẩm mới nhất ra màn hình kết quả.

 *Hình 1.14 . Sơ đồ BPMN – Hoạt động Quản lý sản phẩm*

**6. Đăng ký và đăng nhập tài khoản **

Khi khách hàng chọn “Đăng ký” hoặc “Đăng nhập” trên website, hệ thống hiển thị biểu mẫu tương ứng cùng các lựa chọn xác thực nhanh qua tài khoản Google hoặc Facebook (OAuth 2.0).

Nếu khách hàng đăng ký bằng email (Gmail), khách hàng nhập họ tên, email, số điện thoại, mật khẩu rồi nhấn “Đăng ký”. Hệ thống kiểm tra tính hợp lệ của dữ liệu và kiểm tra email đã tồn tại hay chưa. Nếu dữ liệu bị bỏ trống, sai định dạng hoặc email đã được sử dụng, hệ thống báo lỗi để khách hàng chỉnh sửa. Ngược lại, hệ thống băm mật khẩu, lưu tài khoản mới vào cơ sở dữ liệu và thông báo đăng ký thành công.

Nếu khách hàng chọn đăng nhập bằng Google hoặc Facebook, hệ thống chuyển hướng sang trang xác thực của nhà cung cấp. Sau khi khách hàng cấp quyền, hệ thống nhận thông tin cơ bản (họ tên, email). Nếu email chưa có trong hệ thống thì tạo tài khoản mới, nếu đã có thì đăng nhập vào tài khoản hiện có.

Khi đăng nhập bằng email và mật khẩu, hệ thống đối chiếu thông tin với cơ sở dữ liệu. Nếu chính xác, hệ thống tạo phiên đăng nhập, phân quyền theo vai trò (Khách hàng, Nhân viên, Quản trị) và chuyển người dùng về trang trước đó hoặc trang chủ. Nếu sai thông tin, hệ thống thông báo lỗi. Sau 5 lần nhập sai liên tiếp, tài khoản bị khóa tạm thời. Nếu tài khoản đã bị quản trị viên khóa, hệ thống thông báo tài khoản không thể sử dụng và từ chối đăng nhập.

**7. Xem thông tin sản phẩm **

Tại trang chủ hoặc trang danh mục, hệ thống hiển thị danh sách sản phẩm và bộ sưu tập, gồm hình ảnh, tên, thương hiệu và giá bán. Khách hàng có thể chọn danh mục (đồng hồ nam, nữ, cặp đôi…) hoặc dùng bộ lọc theo thương hiệu, mức giá để thu hẹp kết quả. Nếu không có sản phẩm nào phù hợp với điều kiện lọc, hệ thống hiển thị thông báo không tìm thấy sản phẩm.

Khi khách hàng chọn một sản phẩm, hệ thống truy vấn dữ liệu và hiển thị trang chi tiết gồm:

- Album hình ảnh thực tế, cho phép phóng to để xem mặt số và dây đeo

- Giá bán và tình trạng còn hàng

- Bảng thông số kỹ thuật (loại máy, đường kính mặt, chất liệu vỏ, loại kính, độ chịu nước…)

- Chính sách bảo hành

- Khu vực đánh giá của những người mua trước.

Nếu sản phẩm không còn tồn tại hoặc đã ngừng kinh doanh, hệ thống thông báo và đưa khách hàng về danh sách sản phẩm. Từ trang chi tiết, khách hàng có thể tiếp tục chọn số lượng và thêm sản phẩm vào giỏ hàng (chuyển sang hoạt động Quản lý giỏ hàng).

**8. Tra cứu đơn hàng **

Khách hàng chọn chức năng “Tra cứu đơn hàng” trên website. Nếu khách hàng đã đăng nhập, hệ thống hiển thị danh sách lịch sử đơn hàng của tài khoản (mã đơn, ngày đặt, tổng tiền, trạng thái) và khách hàng chọn một đơn để xem chi tiết.

Nếu là khách vãng lai, hoặc thành viên muốn tra cứu nhanh mà không cần đăng nhập, khách hàng nhập mã đơn hàng và số điện thoại đã dùng khi đặt hàng. Hệ thống đối chiếu hai thông tin này với cơ sở dữ liệu. Nếu khớp, hệ thống hiển thị thông tin đơn hàng gồm danh sách sản phẩm, địa chỉ nhận hàng, hình thức thanh toán, tổng tiền và tiến độ xử lý theo các trạng thái: Chờ xác nhận, Đã xác nhận, Đang đóng gói, Đang vận chuyển, Hoàn thành / Hủy. Nếu không khớp, hệ thống thông báo không tìm thấy đơn hàng và đề nghị khách hàng kiểm tra lại thông tin.

**9. Quản lý danh mục **

Khi cần cập nhật cách phân loại đồng hồ, quản trị viên chọn chức năng “Quản lý danh mục”. Hệ thống hiển thị các danh mục theo cấu trúc phân cấp (danh mục – danh mục con), kèm thương hiệu, chất liệu liên kết và số sản phẩm thuộc mỗi danh mục.

Quản trị viên chọn thao tác thêm mới, chỉnh sửa, xóa hoặc sắp xếp lại thứ tự hiển thị. Với thao tác thêm hoặc sửa, quản trị viên nhập thông tin vào biểu mẫu (tên danh mục, danh mục cha, thương hiệu và chất liệu liên kết, thứ tự hiển thị) rồi xác nhận. Hệ thống kiểm tra tính hợp lệ của dữ liệu. Nếu có trường bị trống, sai định dạng hoặc trùng tên trong cùng cấp, hệ thống báo lỗi để quản trị viên chỉnh sửa.

Với thao tác xóa, hệ thống kiểm tra danh mục có còn danh mục con hoặc sản phẩm hay không. Nếu còn, hệ thống thông báo không thể xóa và yêu cầu chuyển các mục đó sang danh mục khác trước. Nếu không còn, hệ thống yêu cầu xác nhận rồi thực hiện xóa.

Khi thao tác hợp lệ, hệ thống cập nhật cơ sở dữ liệu và hiển thị lại cây danh mục mới nhất. Thay đổi được phản ánh ngay trên menu và bộ lọc của website.

**10. Quản lý đơn hàng **

Quản trị viên hoặc nhân viên chọn chức năng “Quản lý đơn hàng”. Hệ thống hiển thị danh sách đơn hàng theo thời gian đặt, cho phép lọc theo trạng thái hoặc tìm theo mã đơn, số điện thoại khách hàng.

Khi có đơn hàng mới ở trạng thái “Chờ xác nhận”, người xử lý mở đơn để xem chi tiết (thông tin khách hàng, địa chỉ nhận hàng, sản phẩm, hình thức thanh toán). Sau khi kiểm tra thông tin, và kiểm tra thanh toán đối với đơn thanh toán trực tuyến, người xử lý xác nhận đơn và hệ thống chuyển sang “Đã xác nhận”.

Các bước tiếp theo được cập nhật lần lượt theo đúng quy trình: Đang đóng gói, Đang vận chuyển, Hoàn thành. Mỗi lần đổi trạng thái, hệ thống ghi lại người thực hiện và thời gian, đồng thời cập nhật trạng thái mới để khách hàng theo dõi khi tra cứu đơn.

Nếu đơn hàng không thể xử lý hoặc khách hàng yêu cầu hủy, người xử lý chuyển đơn sang “Hủy”. Hệ thống hoàn lại số lượng sản phẩm vào tồn kho và hoàn tiền nếu đơn đã được thanh toán trực tuyến. Với các đơn đã xác nhận, người xử lý có thể chọn “In hóa đơn” để hệ thống xuất hóa đơn bán hàng.

Hình 1.18. Sơ đồ BPMN – Hoạt động Quản lý đơn hàng

**11. Quản lý khách hàng **

Quản trị viên chọn chức năng “Quản lý khách hàng”. Hệ thống hiển thị danh sách tài khoản người dùng gồm họ tên, email, số điện thoại, ngày đăng ký, tổng chi tiêu, nhóm khách hàng và trạng thái tài khoản. Quản trị viên có thể tìm kiếm theo tên, email hoặc số điện thoại.

Khi chọn một khách hàng, hệ thống hiển thị thông tin chi tiết, lịch sử giao dịch và tổng chi tiêu tích lũy. Dựa trên tổng chi tiêu, hệ thống phân loại khách hàng vào các nhóm tương ứng để làm cơ sở áp dụng chính sách ưu đãi riêng.

Khi cần, quản trị viên chọn “Khóa tài khoản” đối với tài khoản có dấu hiệu vi phạm hoặc gian lận, rồi xác nhận thao tác. Hệ thống cập nhật trạng thái và tài khoản bị khóa không thể đăng nhập. Tương tự, quản trị viên có thể “Mở khóa” để tài khoản hoạt động trở lại. Toàn bộ lịch sử giao dịch của khách hàng vẫn được giữ nguyên.

**12. Thống kê và báo cáo **

Khi quản trị viên chọn chức năng “Thống kê và báo cáo”, hệ thống hiển thị màn hình Dashboard tổng quan gồm: doanh thu, số lượng đơn hàng theo trạng thái, danh sách sản phẩm bán chạy và hiệu quả sử dụng các tính năng AI (số lượt tương tác với chatbot, số lượt tìm kiếm bằng hình ảnh).

Quản trị viên chọn khoảng thời gian cần xem (theo ngày, tuần, tháng hoặc khoảng tùy chọn). Hệ thống truy vấn, tổng hợp dữ liệu từ cơ sở dữ liệu và cập nhật các biểu đồ tương ứng. Nếu trong khoảng thời gian đã chọn không có dữ liệu, hệ thống hiển thị thông báo không có dữ liệu thống kê.

Khi cần lưu trữ hoặc báo cáo, quản trị viên chọn “Xuất báo cáo” và định dạng Excel hoặc PDF. Hệ thống tạo tệp báo cáo theo dữ liệu đang hiển thị và cho phép tải xuống.

**13. Tra cứu bảo hành **

Khách hàng chọn chức năng “Tra cứu bảo hành” và nhập số điện thoại cùng mã phiếu bảo hành (hoặc mã đơn hàng). Hệ thống đối chiếu thông tin với cơ sở dữ liệu bảo hành. Nếu khớp, hệ thống hiển thị thông tin sản phẩm, thời hạn bảo hành còn lại và tiến độ xử lý (nếu sản phẩm đang được sửa chữa/bảo dưỡng). Nếu không khớp, hệ thống thông báo không tìm thấy phiếu bảo hành.

### **Các yêu cầu chức năng**

Hệ thống bán đồng hồ trực tuyến (VNWatch) được thiết kế và phân rã thành các chức năng phục vụ hai nhóm tác nhân chính: Khách hàng và Quản trị viên (Admin).

**1.2.2.1. Phân hệ cho khách hàng (User)**

a. Chức năng Đăng ký và Đăng nhập tài khoản

- **Mô tả:** Cho phép người dùng tạo mới và đăng nhập vào tài khoản cá nhân để thực hiện mua sắm, quản lý đơn hàng và lưu trữ thông tin cá nhân. 

- **Lựa chọn giải pháp:** Nhóm lựa chọn phương án Đăng nhập/Đăng ký tích hợp qua Mạng xã hội (OAuth 2.0 Google/Facebook) kết hợp với Đăng ký qua Gmail truyền thống. Giải pháp này giúp người dùng tiết kiệm thời gian, thao tác 1-click tiện lợi mà vẫn đảm bảo tính an toàn dữ liệu. 

b. Chức năng xem thông tin sản phẩm.

- **Mô tả:** Hiển thị danh sách sản phẩm, bộ sưu tập và trang chi tiết đồng hồ bao gồm hình ảnh, thông số kỹ thuật, chính sách bảo hành và giá bán. 

- **Lựa chọn giải pháp:** Trình bày bảng thông số kỹ thuật chi tiết cấu trúc rõ ràng (loại máy, kích thước mặt, loại kính, độ chịu nước...) kết hợp album hình ảnh thực tế và khu vực đánh giá từ người mua trước. 

c. Chức năng tìm kiếm sản phẩm

- **Mô tả:** Cho phép khách hàng tra cứu đồng hồ theo từ khóa (tên sản phẩm, thương hiệu, mã sản phẩm), hoặc tải/chụp ảnh mẫu đồng hồ để hệ thống truy vấn các sản phẩm có kiểu dáng tương đồng thông qua công nghệ AI. 

- **Các phương án đề xuất:**

- Phương án 1: Chỉ sử dụng Tìm kiếm bằng cách gõ thông tin của sản phẩm cần tìm (tên sản phẩm, thương hiệu sản phẩm)

- Phương án 2: Chỉ hỗ trợ tìm kiếm bằng hình ảnh dựa trên Mô-đun AI Visual Search.

- Phương án 3: Kết hợp Tìm kiếm từ khóa và Tìm kiếm bằng hình ảnh AI (Hybrid Search). 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Chi phí phát triển thấp, đáp ứng tốt khi khách hàng đã biết rõ tên hoặc mã chiếc đồng hồ, nhưng thất bại khi khách hàng chỉ có hình ảnh mẫu mà không biết thông tin chi tiết của sản phẩm. 

- Phương án 2: Độc đáo nhưng gây bất tiện và gượng ép nếu khách hàng chỉ muốn tìm kiếm nhanh bằng cách gõ chữ.

- Phương án 3: Giải quyết triệt để mọi tình huống mua sắm. Giúp khách hàng tìm kiếm nhanh khi đã có từ khóa, đồng thời hỗ trợ tìm chính xác khi khách hàng chỉ có ảnh chụp mẫu đồng hồ ưa thích trên mạng. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3. Giải pháp này không chỉ tối ưu hóa hành trình mua sắm của khách hàng mà còn tạo nên điểm nhấn công nghệ đột phá cho hệ thống VNWatch. 

d. Chức năng tương tác với chatbot tư vấn (AI)

- **Mô tả:** Tích hợp Trợ lý ảo AI hiển thị dạng khung chat trên website nhằm tự động giải đáp thắc mắc (chính sách bảo hành, đổi trả) và tư vấn chọn mẫu đồng hồ phù hợp với ngân sách, phong cách, kích thước cổ tay của khách hàng 24/7. 

- **Các phương án đề xuất:**

- Phương án 1: Nhúng Widget nhắn tin liên kết với Fanpage Facebook / Zalo OA để nhân viên trực tiếp chat thủ công.

- Phương án 2: Tự xây dựng Chatbot dạng kịch bản cố định (Rule-based Bot) trả lời theo câu hỏi có sẵn. 

- Phương án 3: Tích hợp Chatbot AI thông minh (Large Language Model / Generative AI) truy vấn kho tri thức FAQ và CSDL sản phẩm để phản hồi tự nhiên bằng kỹ thuật xử lý ngôn ngữ tự nhiên (NLP). 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Phụ thuộc hoàn toàn vào nhân sự trực ca, không phản hồi tức thì 24/7 và dễ bỏ lỡ khách hàng ban đêm.

- Phương án 2: Dễ phản hồi cứng nhắc, không hiểu được các câu hỏi phức tạp hoặc sai chính tả của người dùng.

- Phương án 3: Khả năng hiểu ngữ cảnh tốt, phản hồi linh hoạt như tư vấn viên thực thụ 24/7, tự động gợi ý đúng sản phẩm theo nhu cầu khách hàng. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3 nhằm nâng cao chất lượng dịch vụ khách hàng, giảm thiểu tải công việc cho bộ phận CSKH và tối ưu tỷ lệ chuyển đổi đơn hàng. 

e. Chức năng quản lý giỏ hàng

- **Mô tả:** Cho phép khách hàng xem trang chi tiết sản phẩm, chọn số lượng, bấm "Thêm vào giỏ", kiểm tra số lượng tồn kho thực tế, tùy chỉnh số lượng, xóa sản phẩm và xem tạm tính tổng tiền đơn hàng. 

- **Các phương án đề xuất:**

- Phương án 1: Lưu trữ giỏ hàng trong Session của máy chủ (mất dữ liệu khi tắt trình duyệt hoặc hết phiên làm việc). 

- Phương án 2: Lưu trữ giỏ hàng hoàn toàn ở LocalStorage phía Trình duyệt client (không đồng bộ khi đổi thiết bị).

- Phương án 3: Lưu giỏ hàng trong Cơ sở dữ liệu liên kết với Tài khoản người dùng (đã đăng nhập) kết hợp LocalStorage (dành cho khách vãng lai). 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Dễ bị rỗng giỏ hàng khiến khách hàng khó chịu khi vô tình tắt tab hoặc ngắt kết nối.

- Phương án 2: Tốc độ nhanh nhưng khách hàng không thể giữ nguyên giỏ hàng khi chuyển từ điện thoại sang máy tính.

- Phương án 3: Giữ trọn vẹn danh sách sản phẩm khách hàng đã chọn trên mọi thiết bị, kiểm tra tức thời số lượng tồn kho để tránh tình trạng đặt quá số lượng sẵn có trong kho. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3 để mang lại trải nghiệm liền mạch, hỗ trợ duy trì danh sách mua sắm lâu dài cho khách hàng. 

f. Chức năng Đặt hàng và thanh toán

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

g. Chức năng tra cứu đơn hàng.

- **Mô tả:** Cho phép khách hàng xem danh sách lịch sử đơn hàng, kiểm tra tiến độ xử lý (Order Tracking) hoặc tra cứu nhanh trạng thái đơn hàng bằng mã đơn/số điện thoại. 

- **Lựa chọn giải pháp:** Cho phép tra cứu linh hoạt bằng Mã đơn hàng + Số điện thoại (dành cho cả khách vãng lai và thành viên) để tạo sự thuận tiện tối đa mà không bắt buộc người dùng phải đăng nhập. 

h. Chức năng tra cứu bảo hành.

- **Mô tả:** Cho phép khách hàng kiểm tra thời hạn và tình trạng bảo hành của sản phẩm đã mua bằng số điện thoại và mã phiếu bảo hành, không yêu cầu đăng nhập.

- **Lựa chọn giải pháp:** Nhóm quyết định chọn Phương án 3 nhằm đảm bảo tính nhất quán dữ liệu giữa bộ phận Kỹ thuật – Bảo hành và trải nghiệm tra cứu của khách hàng.

**1.2.2.2. Phân hệ cho quản trị viên (Admin).**

a. Chức năng quản lý danh mục.

- **Mô tả:** Cho phép Admin thêm, sửa, xóa và sắp xếp các danh mục đồng hồ (Đồng hồ nam, nữ, cặp đôi, thương hiệu Thụy Sỹ, Nhật Bản...). 

- **Lựa chọn giải pháp:** Thiết kế danh mục phân cấp đa tầng (Category & Sub-category) liên kết chặt chẽ với thương hiệu và thuộc tính chất liệu. 

b. Chức năng quản lý sản phẩm.

- **Mô tả:** Hệ thống cung cấp giao diện để Quản trị viên xem danh sách, thêm mới, cập nhật thông tin (hình ảnh, giá bán, thông số kỹ thuật, số lượng tồn kho) và xóa các mặt hàng đồng hồ không còn kinh doanh. 

- **Các phương án đề xuất:**

- Phương án 1: Chuyển hướng trang: Khi thêm hoặc sửa, hệ thống chuyển sang một trang mới để nhập liệu, lưu xong quay lại trang danh sách. 

- Phương án 2: Chỉnh sửa trực tiếp trên bảng: Quản trị viên nhấp đúp vào ô dữ liệu như tên, giá, số lượng… trên danh sách để sửa nhanh như trên Excel. 

- Phương án 3: Hộp thoại nổi kèm cập nhật ngầm: Form thêm/sửa hiện dưới dạng hộp thoại đè trên trang hiện tại, dữ liệu gửi ngầm và danh sách tự làm mới, không cần tải lại trang. 

- **Phân tích và đánh giá các phương án:**

- Phương án 1: Dễ triển khai, ít lỗi xung đột giao diện, nhưng phải chờ tải lại toàn trang mỗi lần thao tác, trải nghiệm rời rạc. 

- Phương án 2: Nhanh, tiện với thao tác đơn giản như sửa giá, số lượng tồn, nhưng không khả thi với tác vụ phức tạp như tải nhiều ảnh hay chọn danh mục. 

- Phương án 3: Trải nghiệm mượt, không mất ngữ cảnh trang danh sách, đáp ứng tốt các trường phức tạp, nhưng đòi hỏi kỹ thuật xử lý giao diện cao hơn. 

- **Lựa chọn:** Nhóm quyết định chọn Phương án 3, vì mang lại trải nghiệm vận hành chuyên nghiệp, tối ưu thời gian thao tác cho Quản trị viên, đồng thời đáp ứng tốt việc nhập liệu các trường phức tạp như nhiều ảnh, mô tả chi tiết mà không làm gián đoạn luồng công việc. 

c. Chức năng quản lý đơn hàng.

- **Mô tả:** Cho phép Admin và nhân viên tiếp nhận đơn hàng mới, duyệt đơn, cập nhật luồng trạng thái giao hàng và in hóa đơn bán hàng. 

- **Lựa chọn giải pháp:** Quản lý theo quy trình đa trạng thái chuẩn (Chờ xác nhận🡪Đã xác nhận🡪Đang đóng gói🡪Đang vận chuyển🡪Hoàn thành / Hủy) nhằm kiểm soát chặt chẽ từng khâu xử lý. 

d. Chức năng quản lý khách hàng.

- **Mô tả:** Cho phép Admin quản lý danh sách tài khoản người dùng, xem lịch sử giao dịch, tổng chi tiêu và hỗ trợ khóa/mở khóa tài khoản khi cần thiết. 

- **Lựa chọn giải pháp:** Hiển thị thông tin người dùng kết hợp phân loại nhóm khách hàng tích lũy chi tiêu để làm cơ sở triển khai các chính sách ưu đãi riêng. 

e. Chức năng thống kê và báo cáo.

- **Mô tả:** Tổng hợp và trực quan hóa dữ liệu doanh thu, số lượng đơn hàng, sản phẩm bán chạy và hiệu quả sử dụng tính năng AI. 

- **Lựa chọn giải pháp:** Sử dụng Màn hình Dashboard trực quan chứa các biểu đồ cập nhật thời gian thực kết hợp tính năng xuất file báo cáo (Excel/PDF). 

### **Yêu cầu phi chức năng**

1.2.3.1. Hiệu Năng  

- Tốc độ tải trang chủ phải đạt yêu cầu. Trang chủ hiển thị nội dung trong < 5 giây trên môi trường demo 

- Tốc độ tìm kiếm trả về kết quả tìm kiếm < 3 giây với dữ liệu 100 sản phẩm 

- Thời gian đặt hàng từ khi bấm “Đặt Hàng” đến khi hiện thông báo thành công < 5 giây 

- Hệ thống phục vụ 20 người dùng đồng thời, thời gian phản hồi không quá 5 giây 

- Mỗi ảnh sản phẩm < 500KB, có lazing-loading, vẫn phóng to xem chi tiết được

1.2.3.2. Bảo Mật

- Website chạy HTTPS khi triển khai trên hosting; bản locallhost dùng HTTPS tự ký 

- Mật khẩu lưu trong cơ sở dữ liệu ở dạng đã băm, không đọc được 

- Ba vai trò: Khách Hàng, Nhân Viên, Quản Trị nếu truy cập sai quyền sẽ bị chặn ở phía máy chủ

- Khóa tài khoản tạm thời sau 5 lần nhập tài khoản và mật khẩu sai liên tiếp

- Mọi thao tác sửa giá, sửa tồn kho, đổi trạng thái đơn được ghi lại kèm người thực hiện và thời gian 

1.2.3.3. Tính khả dụng và giao diện 

- Giao diện không bị vỡ khi thay đổi truy cập ở các thiết bị khác 

- Từ trang sản phẩm đến hoàn tất đơn không được quá 7 bước thao tác

- Người dùng mới hoàn toàn có thể hoàn tất một đơn hàng trong 5 phút mà không cần đọc hướng dẫn 

- Toàn bộ website được sử dụng tiếng Việt có dấu, giá định dạng VNĐ, ngày dd/mm/YYYY

- Mỗi ô nhập liệu có thông báo tiếng Việt nêu rõ nguyên nhân

- Thông tin của khách hàng được lưu lại trong hệ thống để tiện cho lần đặt hàng về sau

1.2.3.4. Độ tin cậy và toàn vẹn dữ liệu 

- Hệ thống chạy liên tục 30 phút mà không bị lỗi trắng trang 

- Không cho khách hàng đặt số lượng hàng lớn hơn số lượng hàng tồn kho; tồn kho giảm đúng sau mỗi đơn 

- Hủy đơn hàng hoàn trả đúng số tiền và hoàn trả đúng số lượng sản phẩm vào tồn kho

- Có file sao lưu những hóa đơn đã được thanh toán 

1.2.3.5. Khả năng mở rộng và bảo trì 

- Mã nguồn tách rõ tầng giao diện, nghiệp vụ và truy cập dữ liệu 

- Đặt tên thống nhất theo một quy ước; hàm nghiệp vụ chính có chú thích 

- Có hướng dẫn cài đặt, sơ đồ cơ sở dữ liệu, mô tả các màn hình chính 

1.2.3.6. Tính tương thích 

- Chạy trên được nhiều trình duyệt khác nhau như Chrome, Google,…

- Thao tác được trên điện thoại Android hoặc IOS qua mạng nội bộ 

- Kết nối được một cổng thanh toán ở chế độ sandbox

1.2.3.7. Yêu cầu đặc thù ngành đồng hồ 

- Về chất lượng hình ảnh sản phẩm. Mỗi sản phẩm có > 4 ảnh, hỗ trợ phóng to xem mặt số và dây đeo

- Mọi sản phẩm được public thông tin đầy đủ như: đường kính, chất liệu vỏ, độ chịu nước, loại bộ máy,..

- Website có trang chính sách đổi trả, bảo hành, bảo mật thông tin, liên hệ

# **PHÂN TÍCH HỆ THỐNG**

## **Biểu đồ Use case**

### **Biểu đồ use case tổng quát**

*Hình 2.1. Biểu đồ use case tổng quát*

### **Biểu đồ use case phân rã**

- Phân rã use case theo tác nhân khách hàng

*Hình 2.2. Biểu đồ use case phân rã theo tác nhân khách hàng*

- Phân rã use case theo tác nhân Admin

*Hình 2.3. Biểu đồ phân rã use case theo tác nhân Admin*

- Phân rã use case theo Hệ thống AI

*Hình 2.4. Biểu đồ phân rã use case theo tác nhân hệ thống AI*

## **Mô tả chi tiết các use case**

### **Mô tả use case Tìm kiếm sản phẩm ( Lê Văn Quang )**

**1. Mô tả vắn tắt use case:** Use case này cho phép khách hàng tra cứu và tìm kiếm sản phẩm đồng hồ trên website VNWatch thông qua hai hình thức: nhập từ khóa văn bản (tên sản phẩm, thương hiệu...) hoặc tải lên/chụp ảnh mẫu đồng hồ để hệ thống so khớp và gợi ý bằng công nghệ AI Visual Search. 

**2. Luồng sự kiện:**

2.1 Luồng cơ bản:

- Khách hàng nhấp vào thanh tìm kiếm trên giao diện website. 

- Hệ thống tự động hiển thị danh sách gợi ý từ khóa/sản phẩm nổi bật. 

- Khách hàng nhập thông tin của chiếc đồng hồ cần tìm (tên sản phẩm, thương hiệu...) và xác nhận. 

- Hệ thống truy vấn dữ liệu sản phẩm trong cơ sở dữ liệu theo từ khóa vừa nhập. 

- Hệ thống xác định tìm thấy dữ liệu và hiển thị danh sách sản phẩm khớp với từ khóa. 

- Khách hàng nhấp chọn một sản phẩm ưng ý trong danh sách. 

- Hệ thống truy xuất thông tin chi tiết và hiển thị trang thông tin sản phẩm. 

- Use case kết thúc thành công. 

2.2 Luồng rẽ nhánh:

- Rẽ nhánh 1: Tìm kiếm sản phẩm bằng hình ảnh

- Tại bước 3 của Luồng cơ bản, thay vì nhập chữ, khách hàng chọn tải lên file ảnh có sẵn hoặc chụp ảnh trực tiếp chiếc đồng hồ quan tâm. 

- Hệ thống chuyển tiếp file ảnh sang Mô-đun AI Visual Search. 

- Mô-đun AI thực hiện trích xuất đặc trưng hình ảnh (mặt số, màu sắc, kiểu dây...). 

- Mô-đun AI so sánh đặc trưng vừa trích xuất với cơ sở dữ liệu ảnh sản phẩm. 

- Mô-đun AI xác định ảnh hợp lệ và trả về danh sách các sản phẩm tương đồng. 

- Hệ thống tiếp nhận và hiển thị danh sách sản phẩm theo hình ảnh cho khách hàng. 

- Khách hàng chọn một sản phẩm từ danh sách hiển thị. 

- Luồng xử lý tiếp tục chuyển sang bước 7 của Luồng cơ bản (Truy xuất và hiển thị thông tin sản phẩm). 

- Rẽ nhánh 2: Không tìm thấy sản phẩm khớp từ khóa

- Tại bước 5 của Luồng cơ bản, nếu hệ thống không tìm thấy sản phẩm nào khớp với từ khóa truy vấn, hệ thống hiển thị thông báo "Không có sản phẩm cần tìm kiếm". 

- Use case kết thúc. 

- Rẽ nhánh 3: Hình ảnh tải lên lỗi hoặc không hợp lệ (Lỗi AI)

- Tại bước so sánh ở Rẽ nhánh 1, nếu Mô-đun AI xác định ảnh không hợp lệ (ảnh mờ, lóa hoặc không chứa đồng hồ), Mô-đun AI thực hiện báo lỗi ảnh không phù hợp. 

- Hệ thống tiếp nhận phản hồi lỗi và hiển thị thông báo "Thông báo hình ảnh lỗi và tải ảnh khác" cho khách hàng. 

- Khách hàng chọn tải/chụp ảnh mới để thực hiện lại Rẽ nhánh 1 hoặc quay về bước 3 của Luồng cơ bản. 

**3. Các yêu cầu đặc biệt: **Không có

**4. Tiền điều kiện: **Không có

**5. Hậu điều kiện**: Không có

**6. Điểm mở rộng: **Không có

### **2.2.2 Mô tả use case Chatbot AI tư vấn khách hàng ( Kiều Văn Minh)**

**1. Mô tả vắn tắt:** Use case cho phép khách hàng trò chuyện với chatbot AI để được tư vấn lựa chọn đồng hồ, giải đáp chính sách mua hàng và tra cứu đơn hàng. Tác nhân chính là khách hàng; nhân viên tư vấn tiếp nhận cuộc trò chuyện khi khách hàng cần hỗ trợ trực tiếp.

**2. Luồng sự kiện**

2.1. Luồng cơ bản

- Khách hàng chọn biểu tượng chatbot trên website VNWatch.

- Hệ thống mở cửa sổ trò chuyện, hiển thị lời chào, ô nhập câu hỏi và các chủ đề hỗ trợ.

- Khách hàng nhập yêu cầu tư vấn, chẳng hạn tìm đồng hồ theo thương hiệu, ngân sách, loại máy, kích thước mặt hoặc mục đích sử dụng.

- Hệ thống tiếp nhận câu hỏi, phân tích ý định và xác định các tiêu chí từ nội dung cùng ngữ cảnh hội thoại.

- Hệ thống truy vấn dữ liệu sản phẩm để tìm các mẫu đồng hồ phù hợp và kiểm tra thông tin giá bán, thông số kỹ thuật, tình trạng còn hàng trong cơ sở dữ liệu của hệ thống

- Chatbot tổng hợp câu trả lời, hiển thị các sản phẩm phù hợp kèm lý do đề xuất và liên kết xem chi tiết.

- Khách hàng xem kết quả, có thể chọn liên kết sản phẩm hoặc tiếp tục đặt câu hỏi. Nếu có câu hỏi tiếp theo, hệ thống quay lại bước 4.

- Khách hàng đóng cửa sổ trò chuyện. **Use case kết thúc.**

2.2. Luồng rẽ nhánh

- Luồng rẽ nhánh 1: Tại bước 4, nếu khách hàng hỏi về giao hàng, thanh toán, đổi trả hoặc bảo hành, hệ thống tra cứu kho câu hỏi thường gặp và chính sách của VNWatch. Chatbot trả lời theo nội dung tìm được, sau đó chuyển đến bước 7.

- Luồng rẽ nhánh 2: Tại bước 4, nếu chưa xác định đủ nhu cầu, chatbot hỏi bổ sung về ngân sách, loại đồng hồ hoặc thông số khách hàng quan tâm. Khách hàng cung cấp thêm thông tin; hệ thống quay lại bước 4. Nếu khách hàng không tiếp tục, cuộc trò chuyện có thể kết thúc.

- Luồng rẽ nhánh 3: Tại bước 5, nếu không tìm thấy sản phẩm đáp ứng yêu cầu, chatbot thông báo kết quả và đề nghị điều chỉnh tiêu chí. Nếu khách hàng đồng ý, hệ thống tiếp nhận tiêu chí mới và quay lại bước 4; nếu không, chuyển đến bước 7.

- Luồng rẽ nhánh 4: Tại bước 4, hệ thống nhận diện yêu cầu tra cứu và yêu cầu khách hàng cung cấp mã đơn hàng. Hệ thống kiểm tra danh tính và quyền truy cập bằng phiên đăng nhập hoặc quy trình xác minh của chức năng tra cứu đơn hàng. Nếu hợp lệ, hệ thống lấy trạng thái xử lý, thanh toán và vận chuyển của đơn, rồi trả lời và chuyển đến bước 7. Nếu chưa xác minh được hoặc không tìm thấy đơn phù hợp, chatbot không hiển thị thông tin riêng tư và hướng dẫn khách hàng kiểm tra lại.

- Luồng rẽ nhánh 5: Tại bước 4–6, nếu không hiểu yêu cầu sau khi hỏi lại, không có dữ liệu đáng tin cậy hoặc khách hàng yêu cầu gặp nhân viên, chatbot đề nghị chuyển tiếp. Khi khách hàng đồng ý, hệ thống chuyển nội dung và ngữ cảnh hội thoại đến nhân viên. Nếu nhân viên chưa trực tuyến, hệ thống thông báo và cho phép khách hàng để lại thông tin liên hệ để tiếp nhận hỗ trợ sau. Khách hàng có thể từ chối và tiếp tục tại bước 7.

- Luồng rẽ nhánh 6:  Tại bước 4–6, nếu dịch vụ AI hoặc nguồn dữ liệu không phản hồi, hệ thống thông báo chưa thể xử lý, cho phép thử lại hoặc liên hệ nhân viên. Khi khách hàng thử lại, hệ thống xử lý lại câu hỏi tại bước 4; nếu khách hàng đóng cửa sổ, use case kết thúc.

**3. Các yêu cầu đặc biệt**

- Hỗ trợ tiếng Việt, câu hỏi tự nhiên và duy trì ngữ cảnh trong phiên trò chuyện.

- Giá, tồn kho, thông số đồng hồ và trạng thái đơn hàng phải lấy từ dữ liệu hiện hành; không tự tạo thông tin khi không có căn cứ.

- Chỉ cung cấp thông tin đơn hàng sau khi xác minh quyền truy cập; không yêu cầu mật khẩu hoặc mã OTP trong nội dung chat.

- Hiển thị trạng thái đang xử lý và hỗ trợ thao tác trên máy tính, điện thoại. Chatbot chỉ tư vấn và tra cứu trong use case này.

**4. Tiền điều kiện**

- Khách hàng truy cập được website VNWatch và chức năng chatbot đã được bật.

- Kho kiến thức và nguồn dữ liệu sản phẩm đã được cấu hình cho chatbot. Khách hàng không bắt buộc đăng nhập để được tư vấn sản phẩm hoặc chính sách.

**5. Hậu điều kiện**

- Khi thành công, khách hàng nhận được câu trả lời phù hợp hoặc yêu cầu được chuyển đến nhân viên hỗ trợ.

- Khi thất bại, hệ thống thông báo rõ; dữ liệu giỏ hàng, đơn hàng và tài khoản không bị thay đổi bởi hoạt động tư vấn.

**6. Điểm mở rộng**: Không có.

### **2.2.3 Mô tả use case Quản lý giỏ hàng ( Trương Thị Mỹ Duyên )**

**1. Mô tả vắn tắt**: Use case này cho phép khách hàng thêm sản phẩm vào giỏ, xem danh sách các món đồ đã chọn, tùy chỉnh số lượng, xóa sản phẩm và xem tạm tính tổng tiền trước khi tiến hành đặt hàng.

**2. Luồng sự kiện**

2.1. Luồng cơ bản

- Khách hàng tại trang chi tiết sản phẩm, lựa chọn số lượng mong muốn và nhấn nút "Thêm vào giỏ hàng". 

- Hệ thống kiểm tra thao tác của khách hàng: Nếu nhấn "Thêm vào giỏ hàng", hệ thống kiểm tra tồn kho, cập nhật sản phẩm vào giỏ và điều hướng sang trang "Giỏ hàng". Nếu nhấn vào biểu tượng "Giỏ hàng", hệ thống truy cập thẳng vào màn hình "Giỏ hàng".

- Hệ thống hiển thị danh sách các sản phẩm trong giỏ hàng kèm hình ảnh, đơn giá, số lượng đang chọn và tổng số tiền tạm tính của tất cả sản phẩm.

- Khách hàng kiểm tra lại các sản phẩm và số lượng, sau đó nhấn nút "Đặt hàng" để tiếp tục.

- Hệ thống chuyển sang use case "Đặt hàng và thanh toán trực tuyến". Use case kết thúc.

2.2. Luồng rẽ nhánh

- Luồng rẽ nhánh 1: Nếu khách hàng thêm mới hoặc tăng số lượng lớn hơn số lượng tồn kho thực tế (tại bước 2), hệ thống hiển thị cảnh báo "Số lượng vượt quá tồn kho" và yêu cầu điều chỉnh.

- Luồng rẽ nhánh 2: Nếu khách hàng nhấn nút + hoặc - để tăng/giảm số lượng của một sản phẩm (tại bước 3), hệ thống cập nhật lại số lượng, thành tiền của sản phẩm đó và tổng tiền của giỏ hàng ngay lập tức. Luồng quay lại bước 3.

- Luồng rẽ nhánh 3: Nếu khách hàng nhấn vào nút Xóa bên cạnh một sản phẩm (tại bước 3), hệ thống xóa sản phẩm khỏi giỏ hàng và cập nhật lại tổng tiền. Nếu giỏ hàng không còn sản phẩm nào, hiển thị thông báo "Giỏ hàng của bạn đang trống".

- Luồng rẽ nhánh 4: Nếu khách hàng nhấn nút "Quay lại" hoặc nút "Tiếp tục mua sắm", hệ thống đưa khách hàng trở về màn hình danh mục sản phẩm hoặc màn hình trước đó. Use case kết thúc.  

**3. Điều kiện đặc biệt**: Khi số lượng sản phẩm thay đổi, tổng tiền phải được cập nhật tự động và ngay lập tức mà không cần tải lại trang. Nếu khách hàng chưa đăng nhập, các sản phẩm trong giỏ hàng có thể được lưu tạm thời. Khi đăng nhập, hệ thống có thể hỏi để đồng bộ giỏ hàng.

**4. Tiền điều kiện:** Khách hàng đang truy cập website VNWatch (bắt buộc đăng nhập để tiếp tục mua sắm).

**5. Hậu điều kiện:** Giỏ hàng của khách hàng được cập nhật chính xác theo những thay đổi đã thực hiện.

**6. Điểm mở rộng:** Không có.

### **2.2.4 Mô tả use case Đặt hàng và thanh toán trực tuyến ( Đỗ Huy Hoàng )**

**1. Mô tả vắn tắt**: Use case này cho phép khách hàng kiểm tra sản phẩm trong giỏ hàng, nhập thông tin giao hàng, áp dụng mã giảm giá, lựa chọn phương thức thanh toán và hoàn tất việc đặt mua sản phẩm trên hệ thống VNWatch.

**2. Luồng sự kiện**

2.1. Luồng cơ bản

- Khách hàng truy cập trang Giỏ hàng, kiểm tra lại danh sách sản phẩm và nhấn nút “Đặt hàng”. 

- Hệ thống hiển thị trang Đặt hàng gồm: danh sách sản phẩm (tên, số lượng, đơn giá, thành tiền), tạm tính, thông tin nhận hàng (thành viên được điền sẵn thông tin đã lưu), ô nhập mã giảm giá và lựa chọn hình thức thanh toán (COD hoặc thanh toán trực tuyến). 

- Khách hàng chọn hoặc nhập địa chỉ giao hàng (họ tên, số điện thoại, địa chỉ nhận hàng) và chọn hình thức thanh toán (COD hoặc thanh toán trực tuyến). 

- Nếu có mã giảm giá, khách hàng nhập mã và nhấn “Áp dụng”. Hệ thống kiểm tra mã (tồn tại, còn hạn, còn lượt sử dụng và đạt giá trị tối thiểu), tính số tiền giảm và cập nhật tổng thanh toán. 

- Khách hàng nhấn “Xác nhận đặt hàng”. 

- Hệ thống kiểm tra tính hợp lệ của thông tin nhận hàng. 

- Hệ thống kiểm tra lại số lượng tồn kho của từng sản phẩm trong giỏ hàng. 

- Nếu tất cả sản phẩm đủ số lượng, hệ thống tạo đơn hàng mới với mã đơn hàng và trạng thái “Chờ xác nhận”, lưu chi tiết đơn hàng (đơn giá tại thời điểm đặt), trừ số lượng tồn kho tương ứng, ghi nhận lượt sử dụng mã giảm giá (nếu có), lưu thông tin nhận hàng của khách để dùng cho lần đặt sau và xóa các sản phẩm đã đặt khỏi giỏ hàng. 

- Hệ thống ghi nhận thông tin thanh toán của đơn hàng theo hình thức đã chọn. Nếu khách hàng chọn COD, hệ thống ghi nhận trạng thái thanh toán là “Chưa thanh toán” (thu tiền khi giao hàng) và chuyển sang bước 13. Nếu khách hàng chọn thanh toán trực tuyến, hệ thống chuyển sang bước 10. 

- Hệ thống gửi yêu cầu đến cổng thanh toán, tạo mã VietQR động (tự động điền chính xác số tiền và nội dung là mã đơn hàng) hoặc đường dẫn thanh toán VNPAY Sandbox và hiển thị cho khách hàng. 

- Khách hàng quét mã VietQR hoặc thực hiện thanh toán trên cổng VNPAY Sandbox và xác nhận giao dịch. 

- Cổng thanh toán gửi kết quả giao dịch về hệ thống. Hệ thống xác thực thông tin giao dịch, đối chiếu mã đơn hàng và số tiền. Nếu thanh toán thành công, hệ thống tự động cập nhật trạng thái thanh toán thành “Đã thanh toán”, không cần đối soát thủ công; đơn hàng vẫn ở trạng thái “Chờ xác nhận” để admin kiểm tra và xác nhận theo use case Quản lý đơn hàng. 

- Hệ thống hiển thị trang “Đặt hàng thành công” kèm mã đơn hàng, thông tin đơn hàng, hình thức và trạng thái thanh toán, cùng hướng dẫn tra cứu đơn hàng bằng mã đơn hàng và số điện thoại. Use case kết thúc. 

2.2. Luồng rẽ nhánh

- Luồng rẽ nhánh 1 – Thông tin nhận hàng không hợp lệ:
Nếu thông tin nhận hàng không hợp lệ (tại bước 6), hệ thống thông báo lỗi và yêu cầu khách hàng chỉnh sửa thông tin, sau đó quay lại bước 5.

- Luồng rẽ nhánh 2 – Mã giảm giá không hợp lệ (tại bước 4), hệ thống thông báo lỗi, không áp dụng giảm giá. Khách hàng có thể nhập mã khác hoặc bỏ qua và tiếp tục đặt hàng.

- Luồng rẽ nhánh 3 – Sản phẩm không đủ tồn kho hoặc không đủ số lượng (tại bước 7), hệ thống thông báo số lượng còn lại, không tạo đơn hàng và đưa khách hàng về Giỏ hàng để điều chỉnh.

- Luồng rẽ nhánh 4 – Thanh toán trực tuyến không thành công khách hàng hủy thanh toán hoặc không kết nối được với cổng thanh toán (tại bước 10–12), hệ thống thông báo kết quả và giữ trạng thái thanh toán là “Chưa thanh toán”; đơn hàng vẫn được giữ ở trạng thái “Chờ xác nhận”. Khách hàng có thể chọn thanh toán lại ngay (quay lại bước 10) hoặc kết thúc use case và tra cứu đơn bằng mã đơn hàng và số điện thoại. Đơn chưa được thanh toán sẽ do admin xử lý theo use case Quản lý đơn hàng (nếu hủy đơn, số lượng sản phẩm được hoàn lại tồn kho).

- Luồng rẽ nhánh 5 – Khách hàng hủy đặt hàng (tại bước 2–5), hệ thống giữ nguyên giỏ hàng, không tạo đơn hàng và kết thúc use case.

**3. Điều kiện đặc biệt**: Không có.

**4. Tiền điều kiện:** Khách hàng đã đăng nhập vào trang web và có ít nhất một sản phẩm trong giỏ hàng.

**5. Hậu điều kiện:** Đơn hàng được tạo với trạng thái “Chờ xác nhận”, trạng thái thanh toán được ghi nhận tương ứng với phương thức thanh toán và các sản phẩm đã đặt được xóa khỏi giỏ hàng.

**6. Điểm mở rộng:** Không có.

### **2.2.5 Mô tả use case Quản lý sản phẩm ( Nguyễn Thái Hảo ) **

**1. Mô tả vắn tắt:** Use case này cho phép Quản trị viên xem danh sách, thêm mới, chỉnh sửa và xóa thông tin sản phẩm đồng hồ trong hệ thống VNWatch.

**2. Luồng sự kiện** 

2.1. Luồng cơ bản

- Use case này bắt đầu khi Quản trị viên kích vào nút "Quản lý sản phẩm" trên menu quản trị. Hệ thống lấy thông tin chi tiết của các sản phẩm hiện có và hiển thị danh sách lên màn hình.

- Thêm sản phẩm mới: 

a. Quản trị viên kích vào nút "Thêm sản phẩm". Hệ thống hiển thị giao diện nhập thông tin trống. 

b. Quản trị viên nhập các thông tin chi tiết cho sản phẩm mới như tên thương hiệu, danh mục, giá, số lượng, hình ảnh, …và kích nút "Lưu". 

c. Hệ thống kiểm tra hợp lệ, ghi nhận sản phẩm mới vào hệ thống, đóng giao diện nhập liệu và cập nhật lại danh sách hiển thị.

- Sửa thông tin sản phẩm: 

a. Quản trị viên kích vào nút "Sửa" trên một dòng sản phẩm. Hệ thống lấy thông tin hiện tại của sản phẩm đó và hiển thị lên màn hình.

b. Quản trị viên chỉnh sửa các thông tin cần thiết và kích nút "Lưu". 

c. Hệ thống kiểm tra tính hợp lệ, cập nhật thông tin mới vào hệ thống, đóng giao diện chỉnh sửa và cập nhật lại danh sách hiển thị.

- Xóa sản phẩm:

a. Quản trị viên kích vào nút "Xóa" trên một dòng. Hệ thống hiển thị thông báo xác nhận xóa. 

b. Quản trị viên kích nút "Xác nhận". Hệ thống kiểm tra ràng buộc dữ liệu, xóa thông tin sản phẩm khỏi hệ thống và làm mới danh sách hiển thị. 

Use case kết thúc.

2.2. Luồng rẽ nhánh

- Luồng rẽ nhánh 1: Tại bước 2b hoặc 3b, nếu thông tin nhập vào có trường bắt buộc bị bỏ trống hoặc sai định, hệ thống hiển thị thông báo lỗi ngay tại trường tương ứng trên ô nhập liệu, giữ nguyên dữ liệu đã nhập và yêu cầu nhập lại. Use case quay lại bước 2b hoặc 3b.

- Luồng rẽ nhánh 2: Tại bước 4b, nếu sản phẩm được chọn đã phát sinh giao dịch trong đơn hàng, hệ thống từ chối xóa, hiển thị thông báo lỗi "Sản phẩm đã phát sinh giao dịch, không thể xóa" và đề nghị chuyển Trạng thái sang "Ngừng kinh doanh". 

- Luồng rẽ nhánh 3: Tại bước 2b, 3b hoặc 4a, nếu Quản trị viên bấm nút "Hủy" hoặc nút đóng (dấu X), hệ thống đóng màn hình nhập liệu/thông báo xác nhận, không lưu lại thay đổi nào và quay lại bước 1.

**3. Điều kiện đặc biệt:** Không có

**4. Tiền điều kiện:** Quản trị viên đã đăng nhập thành công vào hệ thống.

**5. Hậu điều kiện:** Thông tin sản phẩm được cập nhật chính xác và hiển thị đồng bộ lên danh sách.

**6. Điểm mở rộng:** Không có.

## **Phân tích các use case **

### **2.3.1 Phân tích use case Tìm kiếm sản phẩm ( Lê Văn Quang )**

**2.3.1.1 Biểu đồ trình tự**

	

*Hình **2**.**5**. Biểu đồ trình tự use case Tìm kiếm sản phẩm*

**2.3.1.2 Biểu đồ lớp phân tích**

* Hình **2.6**. Biểu đồ **lớp **use case Tìm kiếm sản phẩm*

### **2.3.2 Phân tích use case Chatbot AI tư vấn khách hàng ( Kiều Văn Minh )**

**2.3.2.1 Biểu đồ trình tự**

* Hình 2.7. Biểu đồ trình tự use case Chatbot AI tư vấn khách hàng*

**2.3.2.2 Biểu đồ lớp phân tích**

 *Hình 2.8. Biểu đồ lớp use case Chatbot AI tư vấn khách hàng*

### **2.3.3 Phân tích use case ****Quản lý giỏ hàng ****( Trương Thị Mỹ Duyên )**

**2.3.3.1 Biểu đồ trình tự**

*Hình 2.9. Biểu đồ trình tự use case Quản lý giỏ hàng*

**2.3.3.2 Biểu đồ lớp phân tích**

*Hình **2**.**10**. Biểu đồ **lớp** use case Quản lý giỏ hàng*

### **2.3.4 Phân tích use case Đặt hàng và thanh toán trực tuyến ( Đỗ Huy Hoàng)**

**2.3.4.1 Biểu đồ trình tự**

*Hình **2**.**11**. Biểu đồ trình tự use case Đặt hàng và thanh toán trực tuyến*

**2.3.4.2 Biểu đồ lớp phân tíc****h**

*Hình **2.12**. Biểu đồ lớp use case Đặt hàng và thanh toán trực tuyến*

### **2.3.5 Phân tích use case ****Quản lý sản phẩm ****( Nguyễn Thái Hảo )**

**2.3.5.1 Biểu đồ trình tự**

* Hình **2**.**13**. Biểu đồ trình tự use case Quản lý sản phẩm*

**2.3.5.2 Biểu đồ lớp phân tích**

* Hình **2**.**14**. Biểu đồ lớp use case Quản lý sản phẩm*

## ** Biểu đồ thực thể liên kết**

### **2.4.1 Biểu đồ thực thể liên kết**

*Hình **2**.**14**. Biểu đồ thực thể liên kết*

### **2.4.2 Mô tả vắn tắt các thực thể**

- **taikhoan**: Lưu thông tin về các tài khoản người dùng trong hệ thống (khách hàng, nhân viên, quản trị viên). Chi tiết về thông tin tài khoản bao gồm mã tài khoản, họ tên, email, số điện thoại, mật khẩu mã hóa (hash), địa chỉ mặc định, vai trò, nhóm khách hàng, tổng chi tiêu, trạng thái tài khoản, số lần nhập sai mật khẩu liên tiếp, thời gian khóa tài khoản, nhà cung cấp OAuth, ID OAuth và ngày đăng ký. 

- **sanpham**: Lưu thông tin chi tiết về các sản phẩm đồng hồ được kinh doanh trên hệ thống. Chi tiết về sản phẩm bao gồm mã sản phẩm, tên sản phẩm, thương hiệu, mã danh mục, kiểu máy, chất liệu dây, giá gốc, giá bán, số lượng tồn kho, đường dẫn hình ảnh đại diện, thông số chi tiết (dạng JSON) và trạng thái sản phẩm. 

- **hinhanhsanpham**: Lưu danh sách hình ảnh chi tiết của từng sản phẩm phục vụ hiển thị album ảnh và trích xuất vector đặc trưng cho tính năng AI Visual Search. Chi tiết bao gồm mã hình ảnh, mã sản phẩm, đường dẫn ảnh, thứ tự hiển thị và đặc trưng ảnh (JSON). 

- **danhmuc**: Lưu thông tin về các danh mục phân loại sản phẩm đồng hồ (hỗ trợ phân cấp danh mục cha - con). Chi tiết bao gồm mã danh mục, tên danh mục, mã danh mục cha, thứ tự hiển thị và mô tả danh mục. 

- **donhang**: Lưu thông tin về các đơn đặt hàng do khách hàng khởi tạo. Chi tiết trên đơn hàng bao gồm mã đơn hàng, mã tài khoản đặt hàng, họ tên người nhận, số điện thoại người nhận, địa chỉ nhận hàng, ghi chú, mã giảm giá áp dụng, tạm tính, số tiền giảm, tổng tiền thanh toán, trạng thái đơn hàng, ngày đặt, mã nhân viên xử lý và ngày cập nhật. 

- **chitietdonhang**: Lưu thông tin danh sách các sản phẩm nằm trong từng đơn hàng. Chi tiết bao gồm mã đơn hàng, mã sản phẩm, số lượng đặt mua, đơn giá sản phẩm và thành tiền. 

- **magiamgia**: Lưu thông tin về các chương trình khuyến mãi, mã giảm giá áp dụng khi đặt hàng. Chi tiết bao gồm mã code giảm giá, loại giảm giá, giá trị giảm, giá trị đơn hàng tối thiểu, ngày bắt đầu, ngày hết hạn, số lượt sử dụng tối đa, số lượt đã sử dụng và trạng thái. 

- **thanhtoan**: Lưu thông tin về giao dịch thanh toán của các đơn hàng. Chi tiết bao gồm mã thanh toán, mã đơn hàng, phương thức thanh toán, số tiền, trạng thái giao dịch, mã giao dịch từ cổng thanh toán, thời gian thanh toán và ngày tạo. 

- **lichsudonhang**: Lưu vết lịch sử thay đổi trạng thái của đơn hàng trong suốt quá trình xử lý. Chi tiết bao gồm mã lịch sử, mã đơn hàng, trạng thái cũ, trạng thái mới, mã tài khoản xử lý, thời gian thay đổi và ghi chú. 

- **giohang**: Lưu thông tin tạm thời về các sản phẩm được khách hàng thêm vào giỏ hàng. Chi tiết bao gồm mã tài khoản, mã sản phẩm, số lượng và ngày cập nhật. 

- **danhgiasanpham**: Lưu trữ các đánh giá, phản hồi của khách hàng đối với sản phẩm. Chi tiết bao gồm mã đánh giá, mã tài khoản đánh giá, mã sản phẩm, số sao, nội dung đánh giá, ngày đánh giá và trạng thái. 

- **baohanh**: Lưu trữ thông tin phiếu bảo hành điện tử của các sản phẩm đã bán ra. Chi tiết bao gồm mã bảo hành, mã phiếu, mã đơn hàng, mã sản phẩm, số thứ tự sản phẩm, số seri đồng hồ, ngày bắt đầu bảo hành, ngày kết thúc bảo hành, trạng thái bảo hành, ghi chú và ngày tạo. 

- **hoithoai**: Lưu thông tin về các phiên hội thoại trò chuyện giữa khách hàng với hệ thống Chatbot AI hoặc nhân viên tư vấn. Chi tiết bao gồm mã hội thoại, mã tài khoản, tiêu đề cuộc hội thoại, trạng thái, ngày tạo và ngày cập nhật.

- **tinnhan**: Lưu trữ nội dung chi tiết từng tin nhắn trao đổi trong mỗi phiên hội thoại. Chi tiết bao gồm mã tin nhắn, mã hội thoại, người gửi, nội dung tin nhắn, ý định (intent), chế độ xử lý, tên mô hình AI sử dụng, trạng thái và thời gian gửi.
