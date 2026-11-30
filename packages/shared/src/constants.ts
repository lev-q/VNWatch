export const ROLE = {
  customer: "KhachHang",
  staff: "NhanVien",
  admin: "Admin",
} as const;
export const ACCOUNT = { active: "Hoạt động", blocked: "Đã khóa" } as const;
export const PRODUCT = {
  active: "Đang kinh doanh",
  hidden: "Tạm ẩn",
  discontinued: "Ngừng kinh doanh",
} as const;
export const MOVEMENTS = [
  "Automatic",
  "Quartz",
  "Solar",
  "Smartwatch",
  "Lên cót tay",
] as const;
export const ORDER = [
  "Chờ xác nhận",
  "Đã xác nhận",
  "Đang đóng gói",
  "Đang vận chuyển",
  "Hoàn thành",
  "Hủy",
] as const;
export const METHODS = ["COD", "VIETQR", "VNPAY"] as const;
export const PAYMENT = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  refund: "Đã hoàn tiền",
} as const;
export const ORDER_WAITING_PAYMENT = "Chờ thanh toán";
export function orderStatus(order: {
  TrangThai: string;
  thanhtoan: { PhuongThuc: string; TrangThai: string }[];
}) {
  const pay = order.thanhtoan[0];
  return order.TrangThai === ORDER[0] &&
    pay &&
    pay.PhuongThuc !== "COD" &&
    pay.TrangThai === PAYMENT.unpaid
    ? ORDER_WAITING_PAYMENT
    : order.TrangThai;
}
export const COUPON = {
  active: "Hoạt động",
  inactive: "Ngừng",
  percent: "PHANTRAM",
  amount: "TIEN",
} as const;
export const WARRANTY = {
  valid: "Còn hạn",
  expired: "Hết hạn",
  repair: "Đang sửa chữa",
  complete: "Đã hoàn tất",
} as const;
export const REVIEW = { visible: "Hiển thị", hidden: "Ẩn" } as const;
export const CHAT = {
  bot: "Chatbot",
  waiting: "Chờ nhân viên",
  staff: "Nhân viên xử lý",
  closed: "Đã đóng",
} as const;
export const SENDER = {
  customer: "KhachHang",
  bot: "Chatbot",
  staff: "NhanVien",
} as const;
export const MESSAGE_STATUS = {
  pending: "DangXuLy",
  sent: "ThanhCong",
  error: "Loi",
} as const;
export const INTENT = {
  product: "tu_van_san_pham",
  faq: "faq_chinh_sach",
  order: "tra_cuu_don_hang",
  staff: "gap_nhan_vien",
  unknown: "khong_ro",
  contact: "de_lai_lien_he",
} as const;
export const CHAT_MODE = {
  ai: "AI",
  faq: "FAQ",
  order: "TraCuuDon",
  staff: "NhanVien",
  default: "MacDinh",
} as const;
export const customerTier = (n: number) =>
  n >= 100_000_000
    ? "Kim cương"
    : n >= 30_000_000
      ? "Vàng"
      : n >= 10_000_000
        ? "Bạc"
        : "Thường";
export const SPECS = {
  maSanPham: "Mã sản phẩm",
  boMay: "Bộ máy",
  xuatXu: "Xuất xứ",
  duongKinhMat: "Đường kính mặt",
  chatLieuVo: "Chất liệu vỏ",
  matKinh: "Mặt kính",
  chatLieuDay: "Chất liệu dây",
  mucChongNuoc: "Mức chống nước",
  thoiHanBaoHanh: "Thời hạn bảo hành",
  gioiTinh: "Giới tính",
} as const;
