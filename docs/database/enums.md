# Giá trị chuẩn của các cột trạng thái / enum

Các giá trị này là **hằng số dùng chung** (đặt trong `packages/shared/src/constants.ts`). Không viết chuỗi cứng rải rác trong code.
Chuỗi có dấu lưu đúng như bảng dưới (utf8mb4).

| Bảng.Cột | Giá trị |
|---|---|
| taikhoan.VaiTro | `KhachHang`, `NhanVien`, `Admin` |
| taikhoan.TrangThai | `Hoạt động`, `Đã khóa` (khóa bởi quản trị viên). Khóa tạm thời do sai mật khẩu dùng `KhoaDen`, không đổi TrangThai |
| taikhoan.NhomKhachHang | `Thường` (< 10.000.000), `Bạc` (≥ 10.000.000), `Vàng` (≥ 30.000.000), `Kim cương` (≥ 100.000.000) theo `TongChiTieu` — ngưỡng là giả định, chỉnh tại 1 hằng số |
| sanpham.TrangThai | `Đang kinh doanh`, `Tạm ẩn`, `Ngừng kinh doanh` |
| sanpham.KieuMay | `Automatic`, `Quartz`, `Solar`, `Smartwatch` |
| donhang.TrangThai | `Chờ xác nhận` → `Đã xác nhận` → `Đang đóng gói` → `Đang vận chuyển` → `Hoàn thành`; hoặc `Hủy` |
| thanhtoan.PhuongThuc | `COD`, `VIETQR`, `VNPAY` |
| thanhtoan.TrangThai | `Chưa thanh toán`, `Đã thanh toán`, `Đã hoàn tiền` |
| magiamgia.LoaiGiam | `PHANTRAM` (GiaTriGiam=10 nghĩa là 10%), `TIEN` (GiaTriGiam là số VNĐ) |
| magiamgia.TrangThai | `Hoạt động`, `Ngừng` |
| baohanh.TrangThai | `Còn hạn`, `Hết hạn`, `Đang sửa chữa`, `Đã hoàn tất` |
| danhgiasanpham.TrangThai | `Hiển thị`, `Ẩn` |
| hoithoai.TrangThai | `Chatbot`, `Chờ nhân viên`, `Nhân viên xử lý`, `Đã đóng` |
| tinnhan.NguoiGui | `KhachHang`, `Chatbot`, `NhanVien` |
| tinnhan.YDinh | `tu_van_san_pham`, `faq_chinh_sach`, `tra_cuu_don_hang`, `gap_nhan_vien`, `khong_ro`, `de_lai_lien_he` |
| tinnhan.CheDo | `AI`, `FAQ`, `TraCuuDon`, `NhanVien`, `MacDinh` |
| tinnhan.TrangThai | `DangXuLy`, `ThanhCong`, `Loi` |

## Định dạng mã
| Mã | Định dạng | Ví dụ |
|---|---|---|
| MaSP | `^[A-Za-z0-9-]{3,20}$` | `SK5-001` |
| MaDH | `DH` + `yyMMdd` + 4 ký tự số/chữ hoa ngẫu nhiên, không trùng | `DH2611227K3Q` |
| MaPhieu (bảo hành) | `BH` + `yyMMdd` + 4 ký tự | `BH2611227K3Q` |
| MaHoiThoai | UUID v4 (36 ký tự) | |
| Số điện thoại VN | `^(0\|\+84)(3\|5\|7\|8\|9)\d{8}$` | `0912345678` |

## Thông số chi tiết (sanpham.ThongSoChiTiet – JSON)
```json
{
  "maSanPham": "…",          "boMay": "Automatic Seiko NH35A",
  "xuatXu": "Nhật Bản",       "duongKinhMat": "40 mm",
  "chatLieuVo": "Thép không gỉ", "matKinh": "Sapphire",
  "chatLieuDay": "Thép không gỉ", "mucChongNuoc": "5 ATM (50 m)",
  "thoiHanBaoHanh": "24 tháng", "gioiTinh": "Nam"
}
```
(Báo cáo yêu cầu hiển thị: Thương hiệu, Mã SP, Bộ máy, Đường kính mặt, Chất liệu vỏ, Mặt kính, Chất liệu dây, Mức chống nước, Thời hạn bảo hành.)

## Dữ liệu `DacTrungAnh` (hinhanhsanpham.DacTrungAnh – JSON)
```json
{ "phienBan": 1, "bo": "mau-hash",             // hoặc "clip"
  "vector": [0.01, 0.2, …],                      // mảng số đã chuẩn hóa L2
  "mauChuDao": ["#1a2b3c", "#aabbcc"],            // tùy chọn, để hiển thị/gỡ lỗi
  "kichThuoc": [800, 800] }
```
