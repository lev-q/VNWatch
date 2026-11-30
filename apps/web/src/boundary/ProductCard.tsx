import { useState } from "react";
import { Link } from "react-router-dom";
import { Price } from "../components";
import { useShop } from "../shop";
import type { Product } from "../types";

export function ProductCard({ p }: { p: Product }) {
  const { ready, cartBusy, purchase } = useShop();
  const [error, setError] = useState("");
  const disabled = !ready || cartBusy || p.SoLuongTon <= 0;
  const discount = Math.round((1 - Number(p.GiaBan) / Number(p.GiaGoc)) * 100);

  async function nhanThemVaoGio(muaNgay: boolean) {
    setError("");
    await purchase(
      p.MaSP,
      1,
      muaNgay ? "/dat-hang" : "/gio-hang",
      !muaNgay,
      setError,
    );
  }

  return (
    <article className="product-card">
      <Link
        className="card-photo"
        to={`/san-pham/${p.MaSP}`}
        aria-label={p.TenSP}
      >
        {p.HinhAnh ? (
          <img src={p.HinhAnh} alt={p.TenSP} loading="lazy" decoding="async" />
        ) : (
          <div className="photo-missing">VNWatch</div>
        )}
        {discount > 0 && <span className="discount">−{discount}%</span>}
        {!p.SoLuongTon && <span className="stock-badge">Hết hàng</span>}
      </Link>
      <div className="card-info">
        <p className="brand-label">{p.ThuongHieu}</p>
        <Link to={`/san-pham/${p.MaSP}`} className="product-title">
          {p.TenSP}
        </Link>
        <p className="product-meta">
          {[p.KieuMay, p.ThongSoChiTiet?.duongKinhMat]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <Price p={p} />
        {p.doTuongDong !== undefined && (
          <p className="product-meta">Tương đồng {p.doTuongDong}%</p>
        )}
        <div className="card-purchase">
          <button
            type="button"
            className="primary"
            disabled={disabled}
            onClick={() => void nhanThemVaoGio(true)}
          >
            Mua ngay
          </button>
          <button
            type="button"
            className="outline"
            disabled={disabled}
            onClick={() => void nhanThemVaoGio(false)}
          >
            Thêm vào giỏ hàng
          </button>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
