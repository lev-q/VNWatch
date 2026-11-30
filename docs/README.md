# Thư mục `docs/` – nguồn tài liệu cho AI agent

```
docs/
├─ README.md                      (file này)
├─ 00-tong-quan.md                kiến trúc, route, UI, yêu cầu phi chức năng
├─ decisions.md                   quyết định đã chốt + chỗ báo cáo chưa nhất quán
├─ thong-bao-nguyen-van.md        thông báo bắt buộc đúng từng chữ
├─ PROGRESS.md                    agent cập nhật: tiến độ, giả định
├─ bao-cao-goc.docx               báo cáo gốc (bản lưu)
├─ bao-cao-toan-van.md            toàn văn báo cáo (đã trích chữ; đánh số danh sách bị mất → xem usecases/*.md)
├─ usecases/                      5 UC trọng tâm: mô tả + VOPC + trình tự (chép thành chữ)
│  ├─ 01-tim-kiem-san-pham.md
│  ├─ 02-chatbot-ai.md
│  ├─ 03-quan-ly-gio-hang.md
│  ├─ 04-dat-hang-thanh-toan.md
│  └─ 05-quan-ly-san-pham.md
├─ database/
│  ├─ erd.jpeg   schema.sql   enums.md   seed-spec.md
├─ diagrams/                      BPMN, use case, trình tự, VOPC (ảnh gốc từ báo cáo)
├─ reference/                     ảnh khảo sát website tham khảo (Hải Triều, XWatch)
└─ testing/                       (agent tạo ở Prompt 3) kế hoạch, testcase, báo cáo, tài khoản test
```
Lý do tách: AI agent thường chỉ đọc được **chữ** trong `.docx`, không thấy ảnh biểu đồ. Vì vậy mọi biểu đồ quan trọng đã được chép thành bảng chữ trong `usecases/`, và ảnh gốc vẫn được giữ để đối chiếu.
