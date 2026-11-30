# Hướng dẫn dùng bộ prompt VNWatch

## Chuẩn bị (làm 1 lần, ~15 phút)
1. Tạo thư mục dự án rỗng, giải nén gói này vào đó: có `AGENTS.md`, `CLAUDE.md`, `docs/`, `prompts/`, `seed-assets/`.
2. `git init` và commit ngay (để quay lại được khi agent làm hỏng).
3. (Khuyến nghị) Bỏ ảnh đồng hồ tự chụp/được phép dùng vào `seed-assets/products/<MaSP>/1.jpg…5.jpg`. Không có ảnh thì agent tự sinh ảnh minh họa.
4. (Tùy chọn) Có khóa LLM thì ghi vào `.env` (`LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`). Không có thì dùng `mock`.
5. Mở agent (Claude Code, Cursor, Codex, Windsurf…) ở thư mục gốc. Agent đọc `AGENTS.md`/`CLAUDE.md` tự động; nếu công cụ của bạn không tự đọc, dán dòng này vào đầu phiên: *"Đọc AGENTS.md rồi làm theo prompts/<tên file>."*

## Cách chạy
Mỗi prompt = **một phiên làm việc mới**. Dán nguyên nội dung file prompt (hoặc nói "làm theo `prompts/P1A-…md`"). Chỉ sang prompt kế tiếp khi prompt hiện tại đã qua phần **Tiêu chí hoàn thành**. Sau mỗi prompt: chạy thử bằng tay trong trình duyệt + commit.

| Thứ tự | File | Nội dung | Ước lượng |
|---|---|---|---|
| 1 | `P1A-khung-csdl-seed.md` | Khung monorepo, 14 bảng, seed | 1 phiên |
| 2 | `P1B-storefront.md` | Giao diện bán hàng, danh mục, chi tiết, tra cứu đơn & bảo hành, trang tĩnh | 1 phiên |
| 3 | `P1C-xac-thuc-phan-quyen.md` | Đăng ký/đăng nhập, OAuth mock, khóa 5 lần, phân quyền | 1 phiên |
| 4 | `P1D-quan-tri.md` | Admin: đơn hàng, khách hàng, danh mục, dashboard, báo cáo | 1–2 phiên |
| 5 | `P2-UC1-tim-kiem-san-pham.md` | UC1 | 1 phiên |
| 6 | `P2-UC3-quan-ly-gio-hang.md` | UC3 (làm trước UC4 vì UC4 dựa trên giỏ) | 1 phiên |
| 7 | `P2-UC4-dat-hang-thanh-toan.md` | UC4 | 1–2 phiên |
| 8 | `P2-UC5-quan-ly-san-pham.md` | UC5 | 1 phiên |
| 9 | `P2-UC2-chatbot-ai.md` | UC2 (làm sau cùng vì cần đơn hàng, sản phẩm, nhân viên) | 1–2 phiên |
| 10 | `P3-kiem-thu-tich-hop.md` | Kiểm thử tích hợp, báo cáo kiểm thử, tài khoản test | 1 phiên |

(Thứ tự UC3 → UC4 → UC5 → UC2 hợp lý hơn thứ tự trong báo cáo vì phụ thuộc dữ liệu.)

## Khi agent làm sai
- Quay lại commit trước, rồi dán lại prompt kèm câu: *"Lần trước lỗi ở …; sửa đúng theo docs/usecases/0X-….md mục …"*.
- Đừng sửa prompt để "tả lại" nghiệp vụ; hãy sửa **tài liệu trong `docs/`** (nguồn chân lý) rồi bảo agent đọc lại.

## Việc nhóm phải tự làm (agent không làm hộ)
- Đối chiếu giá/thông số sản phẩm mẫu với nguồn chính thức; chuẩn bị ảnh hợp lệ.
- Xác nhận nội dung chính sách (đổi trả, bảo hành…) với "cửa hàng" trong đề tài.
- Sửa báo cáo cho khớp các quyết định ở `docs/decisions.md` (QĐ-03, QĐ-04).
- Chụp màn hình, viết Chương 3 từ kết quả thật; dùng `docs/testing/` do Prompt 3 sinh ra cho Chương 4.
