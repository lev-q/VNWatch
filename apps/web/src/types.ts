export interface Product {
  MaSP: string;
  TenSP: string;
  ThuongHieu: string;
  MaDM: number;
  KieuMay: string | null;
  ChatLieuDay: string | null;
  GiaGoc: string | number;
  GiaBan: string | number;
  SoLuongTon: number;
  HinhAnh: string | null;
  TrangThai: string;
  ThongSoChiTiet: Record<string, string> | null;
  danhmuc?: Category;
  hinhanhsanpham?: { MaHA: number; DuongDan: string; ThuTu: number }[];
  danhgiasanpham?: {
    MaDG: number;
    SoSao: number;
    NoiDung: string | null;
    NgayDanhGia: string;
    taikhoan: { HoTen: string };
  }[];
  doTuongDong?: number;
  images?: string[];
  etag?: string;
}
export interface Category {
  MaDM: number;
  TenDM: string;
  MaDMCha: number | null;
  ThuTuHienThi: number;
  MoTa?: string | null;
  _count?: { sanpham: number };
}
export interface User {
  MaTK: number;
  HoTen: string;
  Email: string;
  SoDienThoai: string | null;
  DiaChiMacDinh: string | null;
  VaiTro: string;
  NhomKhachHang: string;
  TrangThai: string;
  TongChiTieu?: number | string;
  NgayTao?: string;
}
export interface Page<T> {
  data: T[];
  total: number;
  trang: number;
  soTrang: number;
  message?: string;
}
export interface CartLine {
  maSP: string;
  soLuong: number;
}
export interface CartViewLine extends CartLine {
  tenSP: string;
  hinhAnh: string | null;
  giaBan: number;
  soLuongTon: number;
  thanhTien: number;
  hopLe: boolean;
  canhBao?: string;
}
export interface CartView {
  items: CartViewLine[];
  tamTinh: number;
  soLuong: number;
  warnings?: string[];
}
export interface Order {
  vietQrThuCong?: boolean;
  MaDH: string;
  HoTenNhan: string;
  SoDienThoaiNhan: string;
  DiaChiNhan: string;
  GhiChu?: string | null;
  TamTinh: string | number;
  TienGiam: string | number;
  TongThanhToan: string | number;
  TrangThai: string;
  NgayDat: string;
  thanhtoan: {
    MaTT: number;
    PhuongThuc: string;
    TrangThai: string;
    KetQuaGiaoDich: string | null;
    MaGiaoDich?: string | null;
    ThoiGianThanhToan?: string | null;
  }[];
  chitietdonhang?: {
    MaSP: string;
    SoLuong: number;
    DonGia: string | number;
    ThanhTien: string | number;
    sanpham: { TenSP: string; HinhAnh: string | null };
  }[];
  lichsudonhang?: {
    MaLS: number;
    TrangThaiMoi: string;
    GhiChu: string | null;
    ThoiGian: string;
  }[];
}
export interface Warranty {
  MaBH: number;
  MaPhieu: string;
  MaDH: string;
  SoThuTu: number;
  NgayBatDau: string;
  NgayHetHan: string;
  TrangThai: string;
  GhiChu: string | null;
  sanpham: { TenSP: string };
}
export interface FAQ {
  key: string;
  title: string;
  text: string;
  path: string;
}
export interface ChatMessage {
  id: number;
  time: string;
  sender: string;
  status: string;
  text: string;
  products?: string[];
  reasons?: Record<string, string>;
  link?: string;
  handoff?: boolean;
}
export interface Conversation {
  MaHoiThoai: string;
  TieuDe: string | null;
  TrangThai: string;
  NgayCapNhat: string;
}
export interface History {
  current: Conversation;
  messages: ChatMessage[];
  hasOlder?: boolean;
  online?: boolean;
  hasContact?: boolean;
}
export interface PayInfo {
  method: "VIETQR" | "VNPAY";
  maDH: string;
  soTien: number;
  ref: string;
  expires: number | null;
  qr?: string;
  url?: string;
  bank?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  manual?: boolean;
  mock: boolean;
}
