-- VNWatch – CSDL MySQL 8 (14 bảng) – dựng lại từ ERD Hình 2.14 và mục 2.4.2 của báo cáo.
-- Kích thước VARCHAR bị cắt trong ảnh ERD (ví dụ VARCHAR(1.., VARCHAR(2..) đã được suy ra hợp lý; chỉnh nếu nhóm đã chốt khác.
-- Tên bảng/cột GIỮ NGUYÊN như dưới đây (PascalCase). KHÔNG thêm/bớt bảng.

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS vnwatch CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vnwatch;

CREATE TABLE taikhoan (
  MaTK              INT AUTO_INCREMENT PRIMARY KEY,
  HoTen             VARCHAR(100) NOT NULL,
  Email             VARCHAR(100) NOT NULL UNIQUE,
  SoDienThoai       VARCHAR(15),
  MatKhauHash       VARCHAR(255),                 -- NULL với tài khoản đăng ký bằng OAuth
  DiaChiMacDinh     VARCHAR(255),
  VaiTro            VARCHAR(20) NOT NULL DEFAULT 'KhachHang',   -- KhachHang | NhanVien | Admin
  NhomKhachHang     VARCHAR(20) NOT NULL DEFAULT 'Thường',
  TongChiTieu       DECIMAL(15,0) NOT NULL DEFAULT 0,
  TrangThai         VARCHAR(20) NOT NULL DEFAULT 'Hoạt động',   -- Hoạt động | Đã khóa
  SoLanSaiLienTiep  INT NOT NULL DEFAULT 0,
  KhoaDen           DATETIME NULL,                -- khóa tạm thời tới thời điểm này
  NhaCungCapOAuth   VARCHAR(20) NULL,             -- google | facebook
  OAuthId           VARCHAR(100) NULL,
  NgayTao           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tk_sdt (SoDienThoai),
  UNIQUE KEY uq_tk_oauth (NhaCungCapOAuth, OAuthId)
) ENGINE=InnoDB;

CREATE TABLE danhmuc (
  MaDM          INT AUTO_INCREMENT PRIMARY KEY,
  TenDM         VARCHAR(100) NOT NULL,
  MaDMCha       INT NULL,
  ThuTuHienThi  INT NOT NULL DEFAULT 0,
  MoTa          VARCHAR(255),
  CONSTRAINT fk_dm_cha FOREIGN KEY (MaDMCha) REFERENCES danhmuc(MaDM),
  UNIQUE KEY uq_dm_ten_cap (MaDMCha, TenDM)
) ENGINE=InnoDB;

CREATE TABLE sanpham (
  MaSP            VARCHAR(20) PRIMARY KEY,
  TenSP           VARCHAR(200) NOT NULL,
  ThuongHieu      VARCHAR(100) NOT NULL,
  MaDM            INT NOT NULL,
  KieuMay         VARCHAR(50),                    -- Automatic | Quartz | Solar | Smartwatch
  ChatLieuDay     VARCHAR(50),
  GiaGoc          DECIMAL(15,0) NOT NULL,
  GiaBan          DECIMAL(15,0) NOT NULL,
  SoLuongTon      INT NOT NULL DEFAULT 0,
  HinhAnh         VARCHAR(255),                   -- ảnh đại diện
  ThongSoChiTiet  JSON,
  TrangThai       VARCHAR(20) NOT NULL DEFAULT 'Đang kinh doanh',
  CONSTRAINT fk_sp_dm FOREIGN KEY (MaDM) REFERENCES danhmuc(MaDM),
  CONSTRAINT ck_sp_ton CHECK (SoLuongTon >= 0),
  INDEX idx_sp_thuonghieu (ThuongHieu),
  INDEX idx_sp_trangthai (TrangThai)
) ENGINE=InnoDB;

CREATE TABLE hinhanhsanpham (
  MaHA        INT AUTO_INCREMENT PRIMARY KEY,
  MaSP        VARCHAR(20) NOT NULL,
  DuongDan    VARCHAR(255) NOT NULL,
  ThuTu       INT NOT NULL DEFAULT 0,
  DacTrungAnh JSON NULL,                          -- vector đặc trưng cho AI Visual Search
  CONSTRAINT fk_ha_sp FOREIGN KEY (MaSP) REFERENCES sanpham(MaSP)
) ENGINE=InnoDB;

CREATE TABLE giohang (
  MaTK         INT NOT NULL,
  MaSP         VARCHAR(20) NOT NULL,
  SoLuong      INT NOT NULL,
  NgayCapNhat  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (MaTK, MaSP),
  CONSTRAINT fk_gh_tk FOREIGN KEY (MaTK) REFERENCES taikhoan(MaTK),
  CONSTRAINT fk_gh_sp FOREIGN KEY (MaSP) REFERENCES sanpham(MaSP),
  CONSTRAINT ck_gh_sl CHECK (SoLuong >= 1)
) ENGINE=InnoDB;

CREATE TABLE magiamgia (
  MaCode          VARCHAR(30) PRIMARY KEY,
  LoaiGiam        VARCHAR(10) NOT NULL,           -- PHANTRAM | TIEN
  GiaTriGiam      DECIMAL(15,2) NOT NULL,         -- PHANTRAM: 10 = 10% ; TIEN: số VNĐ
  GiaTriToiThieu  DECIMAL(15,0) NOT NULL DEFAULT 0,
  NgayBatDau      DATETIME NOT NULL,
  NgayHetHan      DATETIME NOT NULL,
  SoLuotToiDa     INT NOT NULL,
  SoLuotDaDung    INT NOT NULL DEFAULT 0,
  TrangThai       VARCHAR(20) NOT NULL DEFAULT 'Hoạt động'     -- Hoạt động | Ngừng
) ENGINE=InnoDB;

CREATE TABLE donhang (
  MaDH              VARCHAR(20) PRIMARY KEY,
  MaTK              INT NULL,
  HoTenNhan         VARCHAR(100) NOT NULL,
  SoDienThoaiNhan   VARCHAR(15) NOT NULL,
  DiaChiNhan        VARCHAR(255) NOT NULL,
  GhiChu            VARCHAR(255),
  MaCode            VARCHAR(30) NULL,
  TamTinh           DECIMAL(15,0) NOT NULL,
  TienGiam          DECIMAL(15,0) NOT NULL DEFAULT 0,
  TongThanhToan     DECIMAL(15,0) NOT NULL,
  TrangThai         VARCHAR(20) NOT NULL DEFAULT 'Chờ xác nhận',
  NgayDat           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MaNguoiXuLy       INT NULL,
  NgayCapNhat       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_dh_tk  FOREIGN KEY (MaTK) REFERENCES taikhoan(MaTK),
  CONSTRAINT fk_dh_mgg FOREIGN KEY (MaCode) REFERENCES magiamgia(MaCode),
  CONSTRAINT fk_dh_xl  FOREIGN KEY (MaNguoiXuLy) REFERENCES taikhoan(MaTK),
  INDEX idx_dh_sdt (SoDienThoaiNhan),
  INDEX idx_dh_trangthai (TrangThai)
) ENGINE=InnoDB;

CREATE TABLE chitietdonhang (
  MaDH       VARCHAR(20) NOT NULL,
  MaSP       VARCHAR(20) NOT NULL,
  SoLuong    INT NOT NULL,
  DonGia     DECIMAL(15,0) NOT NULL,              -- snapshot giá tại thời điểm đặt
  ThanhTien  DECIMAL(15,0) NOT NULL,
  PRIMARY KEY (MaDH, MaSP),
  CONSTRAINT fk_ct_dh FOREIGN KEY (MaDH) REFERENCES donhang(MaDH),
  CONSTRAINT fk_ct_sp FOREIGN KEY (MaSP) REFERENCES sanpham(MaSP)
) ENGINE=InnoDB;

CREATE TABLE thanhtoan (
  MaTT               INT AUTO_INCREMENT PRIMARY KEY,
  MaDH               VARCHAR(20) NOT NULL,
  PhuongThuc         VARCHAR(10) NOT NULL,        -- COD | VIETQR | VNPAY
  SoTien             DECIMAL(15,0) NOT NULL,
  TrangThai          VARCHAR(20) NOT NULL DEFAULT 'Chưa thanh toán',
  MaGiaoDich         VARCHAR(100) NULL,
  KetQuaGiaoDich     VARCHAR(100) NULL,
  ThoiGianThanhToan  DATETIME NULL,
  NgayTao            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tt_dh FOREIGN KEY (MaDH) REFERENCES donhang(MaDH),
  INDEX idx_tt_giaodich (MaGiaoDich)
) ENGINE=InnoDB;

CREATE TABLE lichsudonhang (
  MaLS          INT AUTO_INCREMENT PRIMARY KEY,
  MaDH          VARCHAR(20) NOT NULL,
  TrangThaiCu   VARCHAR(20),
  TrangThaiMoi  VARCHAR(20) NOT NULL,
  MaTKXuLy      INT NULL,
  ThoiGian      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  GhiChu        VARCHAR(255),
  CONSTRAINT fk_ls_dh FOREIGN KEY (MaDH) REFERENCES donhang(MaDH),
  CONSTRAINT fk_ls_tk FOREIGN KEY (MaTKXuLy) REFERENCES taikhoan(MaTK)
) ENGINE=InnoDB;

CREATE TABLE danhgiasanpham (
  MaDG         INT AUTO_INCREMENT PRIMARY KEY,
  MaTK         INT NOT NULL,
  MaSP         VARCHAR(20) NOT NULL,
  SoSao        TINYINT NOT NULL,
  NoiDung      TEXT,
  NgayDanhGia  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  TrangThai    VARCHAR(20) NOT NULL DEFAULT 'Hiển thị',
  CONSTRAINT fk_dg_tk FOREIGN KEY (MaTK) REFERENCES taikhoan(MaTK),
  CONSTRAINT fk_dg_sp FOREIGN KEY (MaSP) REFERENCES sanpham(MaSP),
  CONSTRAINT ck_dg_sao CHECK (SoSao BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE baohanh (
  MaBH        INT AUTO_INCREMENT PRIMARY KEY,
  MaPhieu     VARCHAR(20) NOT NULL,
  MaDH        VARCHAR(20) NOT NULL,
  MaSP        VARCHAR(20) NOT NULL,
  SoThuTu     SMALLINT NOT NULL DEFAULT 1,        -- thứ tự chiếc đồng hồ trong dòng đơn hàng (SoLuong > 1)
  SoSeri      VARCHAR(50),
  NgayBatDau  DATE NOT NULL,
  NgayHetHan  DATE NOT NULL,
  TrangThai   VARCHAR(20) NOT NULL DEFAULT 'Còn hạn',
  GhiChu      VARCHAR(255),
  NgayTao     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bh_dh FOREIGN KEY (MaDH) REFERENCES donhang(MaDH),
  CONSTRAINT fk_bh_sp FOREIGN KEY (MaSP) REFERENCES sanpham(MaSP),
  UNIQUE KEY uq_bh_phieu (MaPhieu, SoThuTu)
) ENGINE=InnoDB;

CREATE TABLE hoithoai (
  MaHoiThoai   VARCHAR(36) PRIMARY KEY,           -- UUID
  MaTK         INT NULL,                          -- NULL = khách vãng lai
  TieuDe       VARCHAR(150),
  TrangThai    VARCHAR(20) NOT NULL DEFAULT 'Chatbot',
  NgayTao      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  NgayCapNhat  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_hoithoai_tk FOREIGN KEY (MaTK) REFERENCES taikhoan(MaTK)
) ENGINE=InnoDB;

CREATE TABLE tinnhan (
  MaTinNhan   INT AUTO_INCREMENT PRIMARY KEY,
  MaHoiThoai  VARCHAR(36) NOT NULL,
  NguoiGui    VARCHAR(15) NOT NULL,               -- KhachHang | Chatbot | NhanVien
  NoiDung     TEXT NOT NULL,
  YDinh       VARCHAR(30) NULL,
  CheDo       VARCHAR(20) NULL,
  TenMoHinh   VARCHAR(100) NULL,
  TrangThai   VARCHAR(20) NOT NULL DEFAULT 'ThanhCong',
  ThoiGian    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tn_ht FOREIGN KEY (MaHoiThoai) REFERENCES hoithoai(MaHoiThoai),
  INDEX idx_tn_ht_tg (MaHoiThoai, ThoiGian)
) ENGINE=InnoDB;
