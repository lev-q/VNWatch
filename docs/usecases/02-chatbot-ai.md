# UC2 – Chatbot AI tư vấn khách hàng

> Người phụ trách trong nhóm: Kiều Văn Minh
> Nguồn: báo cáo mục 1.2.1, 1.2.2, 2.2.2, 2.3.2. **Tài liệu này là nguồn chân lý cho UC.** Khi mâu thuẫn với prompt, theo tài liệu này và `docs/decisions.md`.

## A. Hoạt động nghiệp vụ (khảo sát – mục 1.2.1)

![BPMN](../diagrams/bpmn-1.11-chatbot-ai.png)

Khách hàng nhập câu hỏi bất kỳ vào khung chat hiển thị trên website (ví dụ: chính sách đổi trả, cách chọn đồng hồ phù hợp, trạng thái đơn hàng...). Chatbot AI phân tích ý định câu hỏi bằng kỹ thuật xử lý ngôn ngữ tự nhiên (NLP).

Nếu là câu hỏi thường gặp, chatbot trả lời trực tiếp từ kho tri thức (FAQ) đã xây dựng sẵn. Nếu câu hỏi liên quan đến tư vấn sản phẩm hoặc tra cứu đơn hàng, chatbot truy vấn dữ liệu tương ứng từ hệ thống rồi tổng hợp câu trả lời kèm gợi ý sản phẩm phù hợp. Nếu không nhận diện được ý định câu hỏi, chatbot đề nghị chuyển tiếp cho nhân viên tư vấn hỗ trợ trực tiếp.

*Hình 1.11 . Sơ đồ BPMN – Hoạt động Tương tác với Chatbot.*

## B. Phương án nhóm đã chọn (mục 1.2.2)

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

## C. Mô tả use case (mục 2.2.2)

### Hỏi đáp Gemini theo dữ liệu cửa hàng (QĐ-22, 23/11/2026)

Khi chọn `LLM_PROVIDER=gemini` và có API key, chatbot có thể trao đổi nhiều chủ đề liên quan cửa hàng, không giới hạn vào các câu hỏi mẫu/regex. `AIServiceGateway.tuVanDuLieu()` dùng `GeminiConversation.answer()` để mô hình yêu cầu công cụ `timSanPham`, `xemSanPham`, `traCuuChinhSach`; Control xác thực tham số và đọc Entity `SanPham.traCuuTuVan()`. Entity chỉ trả thông tin công khai của sản phẩm đang kinh doanh, kể cả mẫu hết hàng. Giá/tồn kho của các mẫu đang được thảo luận được đọc lại mỗi lượt.

Ngữ cảnh gồm các lượt trò chuyện công khai gần đây, thứ tự sản phẩm đã tư vấn và kho FAQ/chính sách. Thông số mở rộng nằm trong `ThongSoChiTiet`, gồm `namSanXuat`, `namRaMat` nếu đã được nhóm xác minh; thiếu dữ liệu thì trả lời chưa có căn cứ. Không suy ra năm sản xuất từ thời gian tạo bản ghi hay đồng nhất quốc gia thương hiệu với nơi sản xuất. Yêu cầu số lượng lớn/đặt trước được tư vấn và đề nghị nhân viên kiểm tra, không tự giữ hàng hay hứa lịch nhập/giá sỉ/đặt cọc.

Không cấp công cụ SQL, ghi dữ liệu hoặc đọc đơn/tài khoản riêng cho Gemini. Tra cứu đơn và kiểm tra chủ hội thoại vẫn qua Control hiện có; ngữ cảnh gửi Google loại lịch sử tra đơn/liên hệ, che email và điện thoại. Mô hình chỉ đề nghị chuyển nhân viên; khách vẫn phải đồng ý trước khi chuyển. Đầu ra phải đúng cấu trúc, mã sản phẩm phải có trong dữ liệu đã đọc; API lỗi/quá hạn/hết quota/đầu ra lỗi có thể thử lại hoặc liên hệ nhân viên theo luồng rẽ nhánh 6.


**1. Mô tả vắn tắt:** Use case cho phép khách hàng trò chuyện với chatbot AI để được tư vấn lựa chọn đồng hồ, giải đáp chính sách mua hàng và tra cứu đơn hàng. Tác nhân chính là khách hàng; nhân viên tư vấn tiếp nhận cuộc trò chuyện khi khách hàng cần hỗ trợ trực tiếp.

**2. Luồng sự kiện**

**2.1 Luồng cơ bản** (đã đánh số lại theo thứ tự trong báo cáo – các luồng rẽ nhánh tham chiếu theo số này)

1. Khách hàng chọn biểu tượng chatbot trên website VNWatch.

2. Hệ thống mở cửa sổ trò chuyện, hiển thị lời chào, ô nhập câu hỏi và các chủ đề hỗ trợ.

3. Khách hàng nhập yêu cầu tư vấn, chẳng hạn tìm đồng hồ theo thương hiệu, ngân sách, loại máy, kích thước mặt hoặc mục đích sử dụng. Với dây đeo rời, khách có thể hỏi theo ngân sách, chất liệu, mã đồng hồ hoặc bề rộng chân dây.

4. Hệ thống tiếp nhận câu hỏi, phân tích ý định và xác định các tiêu chí từ nội dung cùng ngữ cảnh hội thoại.

5. Hệ thống truy vấn dữ liệu sản phẩm để tìm các mẫu đồng hồ phù hợp và kiểm tra thông tin giá bán, thông số kỹ thuật, tình trạng còn hàng trong cơ sở dữ liệu của hệ thống

6. Chatbot tổng hợp câu trả lời, hiển thị các sản phẩm phù hợp kèm lý do đề xuất và liên kết xem chi tiết.

7. Khách hàng xem kết quả, có thể chọn liên kết sản phẩm hoặc tiếp tục đặt câu hỏi. Nếu có câu hỏi tiếp theo, hệ thống quay lại bước 4.

8. Khách hàng đóng cửa sổ trò chuyện. **Use case kết thúc.**

**2.2 Luồng rẽ nhánh**

- Luồng rẽ nhánh 1: Tại bước 4, nếu khách hàng hỏi về giao hàng, thanh toán, đổi trả hoặc bảo hành, hệ thống tra cứu kho câu hỏi thường gặp và chính sách của VNWatch. Chatbot trả lời theo nội dung tìm được, sau đó chuyển đến bước 7.

- Luồng rẽ nhánh 2: Tại bước 4, nếu chưa xác định đủ nhu cầu, chatbot hỏi bổ sung về ngân sách, loại đồng hồ hoặc thông số khách hàng quan tâm. Khách hàng cung cấp thêm thông tin; hệ thống quay lại bước 4. Nếu khách hàng không tiếp tục, cuộc trò chuyện có thể kết thúc.

- Luồng rẽ nhánh 3: Tại bước 5, nếu không tìm thấy sản phẩm đáp ứng yêu cầu, chatbot thông báo kết quả và đề nghị điều chỉnh tiêu chí. Nếu khách hàng đồng ý, hệ thống tiếp nhận tiêu chí mới và quay lại bước 4; nếu không, chuyển đến bước 7.

- Luồng rẽ nhánh 4: Tại bước 4, hệ thống nhận diện yêu cầu tra cứu và yêu cầu khách hàng cung cấp mã đơn hàng. Hệ thống kiểm tra danh tính và quyền truy cập bằng phiên đăng nhập hoặc quy trình xác minh của chức năng tra cứu đơn hàng. Nếu hợp lệ, hệ thống lấy trạng thái xử lý, thanh toán và vận chuyển của đơn, rồi trả lời và chuyển đến bước 7. Nếu chưa xác minh được hoặc không tìm thấy đơn phù hợp, chatbot không hiển thị thông tin riêng tư và hướng dẫn khách hàng kiểm tra lại.

- Luồng rẽ nhánh 5: Tại bước 4–6, nếu không hiểu yêu cầu sau khi hỏi lại, không có dữ liệu đáng tin cậy hoặc khách hàng yêu cầu gặp nhân viên, chatbot đề nghị chuyển tiếp. Khi khách hàng đồng ý, hệ thống chuyển nội dung và ngữ cảnh hội thoại đến nhân viên. Nếu nhân viên chưa trực tuyến, hệ thống thông báo và cho phép khách hàng để lại thông tin liên hệ để tiếp nhận hỗ trợ sau. Khách hàng có thể từ chối và tiếp tục tại bước 7.

- Luồng rẽ nhánh 6:  Tại bước 4–6, nếu dịch vụ AI hoặc nguồn dữ liệu không phản hồi, hệ thống thông báo chưa thể xử lý, cho phép thử lại hoặc liên hệ nhân viên. Khi khách hàng thử lại, hệ thống xử lý lại câu hỏi tại bước 4; nếu khách hàng đóng cửa sổ, use case kết thúc.

- Đoạn chat mới: Khi chọn “Đoạn chat mới”, hệ thống tạo hội thoại riêng và hiển thị lời chào, chủ đề hỗ trợ và ô nhập với ngữ cảnh trống.

- Lịch sử chat: Khách đã đăng nhập có thể mở lại các hội thoại đã có tin nhắn của tài khoản mình. Hệ thống kiểm tra quyền khi liệt kê và mở hội thoại. Hội thoại đang tiếp nhận có thể tiếp tục trao đổi. Hội thoại đã đóng có thể xem lại.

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



## Đặc tả từ biểu đồ (chép lại thành chữ, nguồn: Hình 2.7 và 2.8)

![Trình tự](../diagrams/uc2-2.7-trinh-tu-chatbot.jpeg)
![VOPC](../diagrams/uc2-2.8-vopc-chatbot.jpeg)

### Các lớp (VOPC – Hình 2.8)

| Loại | Lớp | Thuộc tính | Phương thức |
|---|---|---|---|
| boundary | `ChatbotUI` | – | chonChatBot(), nhapCauHoi(), clickGui(), hienThiKhungChat(), hienThiCauTraLoi() |
| boundary | `AIServiceGateway` (trong biểu đồ ghi nhầm là "AIServiceGetway") | – | goiAPI() (trình tự còn có createRequest()) |
| control | `ChatbotController` | – | guiCauHoi(), kiemTraCauHoi(), taoPrompt() |
| entity | `HoiThoai` | MaHoiThoai, TieuDe, TrangThai, NgayTao, NgayCapNhat | getHoiThoai() |
| entity | `TinNhan` | MaTN(MaTinNhan), NguoiGui, NoiDung, YDinh, CheDo, TenMoHinh, TrangThai, ThoiGian | getLichSuTinNhan(), saveTinNhan() |
| entity | `SanPham` | MaSP, TenSP, ThuongHieu, KieuMay, ChatLieuDay, GiaGoc, GiaBan, SoLuongTon, HinhAnh, ThongSoChiTiet, TrangThai | getSanPham() |
| actor | `HeThongAI` | – | (LLM bên ngoài) |

Quan hệ: HoiThoai 1–0..* TinNhan; Controller 1–* HoiThoai, 1–* TinNhan, 1–* SanPham; Controller 1–1 AIServiceGateway.

### Chuỗi thông điệp (Hình 2.7)

| # | Từ → Đến | Thông điệp |
|---|---|---|
| 1 | KhachHang → ChatbotUI | chonChatBot() |
| 2 | ChatbotUI → ChatbotUI | hienThiKhungChat() |
| 3 | KhachHang → ChatbotUI | nhapCauHoi() |
| 4 | KhachHang → ChatbotUI | clickGui() |
| 5 | ChatbotUI → Controller | guiCauHoi() |
| 6 | Controller → Controller | kiemTraCauHoi() |
| 7–8 | Controller → HoiThoai | getHoiThoai() → return HoiThoai |
| 9 | Controller → TinNhan | saveTinNhan() (lưu tin của khách) |
| 10–11 | Controller → TinNhan | getLichSuTinNhan() → return LichSuTinNhan |
| 12–13 | Controller → SanPham | getSanPham() → return SanPham |
| 14 | Controller → Controller | taoPrompt() |
| 15 | Controller → AIServiceGateway | createRequest() |
| 16 | AIServiceGateway → HeThongAI | goiAPI() |
| 17 | HeThongAI → Gateway | return CauTraLoi |
| 18 | Gateway → Controller | return CauTraLoi |
| 19 | Controller → TinNhan | saveTinNhan() (lưu câu trả lời) |
| 20 | Controller → ChatbotUI | return CauTraLoi |
| 21 | ChatbotUI → ChatbotUI | hienThiCauTraLoi() |

Lưu ý: biểu đồ chỉ vẽ luồng tư vấn sản phẩm. Các nhánh FAQ, tra cứu đơn, chuyển nhân viên, lỗi AI lấy từ phần mô tả use case. Biểu đồ **không có** thực thể cho phía nhân viên → xem `docs/decisions.md` mục QĐ-07.

