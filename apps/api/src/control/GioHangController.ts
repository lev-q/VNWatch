import { M, PRODUCT } from "@vnwatch/shared";
import { db, transaction, type Tx } from "../db";
import { GioHang, SanPham } from "../entity";
import { fail } from "../services/errors";
export type Line = { maSP: string; soLuong: number };

export class GioHangController {
  async kiemTraSoLuong(maSP: string, soLuong: number, tx: Tx = db) {
    const sp = await SanPham.laySanPham(maSP, tx);
    if (!sp || sp.TrangThai !== PRODUCT.active || soLuong > sp.SoLuongTon)
      return fail(409, "GIO_VUOT_TON_KHO", M.GIO_VUOT_TON_KHO, {
        soLuong: `Chỉ còn ${sp?.TrangThai === PRODUCT.active ? sp.SoLuongTon : 0} sản phẩm.`,
      });
    return sp;
  }
  tinhTamTinh(items: ReadonlyArray<{ thanhTien: number }>) {
    return items.reduce((sum, i) => sum + i.thanhTien, 0);
  }
  private view(
    sp: {
      MaSP: string;
      TenSP: string;
      GiaBan: unknown;
      HinhAnh: string | null;
      SoLuongTon: number;
      TrangThai: string;
    },
    soLuong: number,
  ) {
    const giaBan = Number(sp.GiaBan);
    return {
      maSP: sp.MaSP,
      tenSP: sp.TenSP,
      hinhAnh: sp.HinhAnh,
      giaBan,
      soLuong,
      soLuongTon: sp.SoLuongTon,
      thanhTien: giaBan * soLuong,
      hopLe: sp.TrangThai === PRODUCT.active && soLuong <= sp.SoLuongTon,
      canhBao:
        sp.TrangThai !== PRODUCT.active
          ? "Không còn kinh doanh"
          : soLuong > sp.SoLuongTon
            ? `Chỉ còn ${sp.SoLuongTon} sản phẩm`
            : undefined,
    };
  }
  async layGioHang(maTK: number, tx: Tx = db) {
    const rows = await GioHang.layDanhSachMatHang(maTK, tx);
    const items = rows.map((r) => this.view(r.sanpham, r.SoLuong));
    return {
      items,
      tamTinh: this.tinhTamTinh(items),
      soLuong: items.reduce((sum, i) => sum + i.soLuong, 0),
    };
  }
  async xemGioTam(lines: Line[]) {
    const rows = await SanPham.laySanPhamTheoDanhSach(lines.map((r) => r.maSP));
    const items = lines.flatMap((l) => {
      const row = rows.find((p) => p.MaSP === l.maSP);
      return row ? [this.view(row, l.soLuong)] : [];
    });
    return {
      items,
      tamTinh: this.tinhTamTinh(items),
      soLuong: items.reduce((sum, i) => sum + i.soLuong, 0),
    };
  }
  themVaoGio(maTK: number, line: Line, mode: "add" | "set" = "add") {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaTK FROM taikhoan WHERE MaTK=${maTK} FOR UPDATE`;
      await tx.$queryRaw`SELECT MaSP FROM sanpham WHERE MaSP=${line.maSP} FOR UPDATE`;
      const previous = await GioHang.layMatHang(tx, maTK, line.maSP);
      const quantity =
        line.soLuong + (mode === "add" ? (previous?.SoLuong ?? 0) : 0);
      await this.kiemTraSoLuong(line.maSP, quantity, tx);
      await GioHang.themHoacCapNhat(tx, maTK, line.maSP, quantity);
      return this.layGioHang(maTK, tx);
    });
  }
  xoaMatHang(maTK: number, maSP: string) {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaTK FROM taikhoan WHERE MaTK=${maTK} FOR UPDATE`;
      await GioHang.xoaMatHang(tx, maTK, maSP);
      return this.layGioHang(maTK, tx);
    });
  }
  dongBo(maTK: number, lines: Line[]) {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaTK FROM taikhoan WHERE MaTK=${maTK} FOR UPDATE`;
      const warnings: string[] = [];
      for (const line of [...lines].sort((a, b) =>
        a.maSP.localeCompare(b.maSP),
      )) {
        await tx.$queryRaw`SELECT MaSP FROM sanpham WHERE MaSP=${line.maSP} FOR UPDATE`;
        const sp = await SanPham.laySanPham(line.maSP, tx);
        if (!sp || sp.TrangThai !== PRODUCT.active || sp.SoLuongTon <= 0) {
          warnings.push(`${line.maSP}: đã bỏ vì hết hàng hoặc ngừng bán.`);
          continue;
        }
        const before =
          (await GioHang.layMatHang(tx, maTK, line.maSP))?.SoLuong ?? 0;
        const after = Math.min(before + line.soLuong, sp.SoLuongTon);
        if (after !== before + line.soLuong)
          warnings.push(`${line.maSP}: đã điều chỉnh xuống ${after}.`);
        await GioHang.themHoacCapNhat(tx, maTK, line.maSP, after);
      }
      return { ...(await this.layGioHang(maTK, tx)), warnings };
    });
  }
  async chuyenDatHang(maTK: number, tx: Tx = db, muaNgay?: Line) {
    if (muaNgay) {
      const sp = await this.kiemTraSoLuong(muaNgay.maSP, muaNgay.soLuong, tx);
      const item = this.view(sp, muaNgay.soLuong);
      return {
        items: [item],
        tamTinh: item.thanhTien,
        soLuong: item.soLuong,
      };
    }
    const result = await this.layGioHang(maTK, tx);
    if (!result.items.length) return fail(409, "GIO_TRONG", M.GIO_TRONG);
    if (result.items.some((i) => !i.hopLe))
      return fail(409, "GIO_VUOT_TON_KHO", M.GIO_VUOT_TON_KHO);
    return result;
  }
}
