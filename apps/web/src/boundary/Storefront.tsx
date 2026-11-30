import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
  X,
  ZoomIn,
} from "lucide-react";
import { formatDate, M, SPECS } from "@vnwatch/shared";
import { api, errorText, useRemote } from "../api";
import {
  Brand,
  Busy,
  Field,
  Modal,
  Notice,
  PageHead,
  Paging,
  Price,
} from "../components";
import { useShop } from "../shop";
import { CompareButton, CompareIndicator } from "../compare";
import type { Category, Page, Product } from "../types";
import { HomeHero } from "./HomeHero";
import { ProductCard } from "./ProductCard";
import { VisualCamera } from "./VisualCamera";
import {
  advancedFilters,
  CatalogNavigation,
  HomeCollections,
  priceBands,
  type Facets,
} from "./CatalogDirectory";

const defaultBrands = [
  "Casio",
  "Seiko",
  "Orient",
  "Citizen",
  "Tissot",
  "Longines",
];
export function TimKiemSanPhamForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState(
    new URLSearchParams(location.search).get("q") ?? "",
  );
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [preview, setPreview] = useState("");
  const [selected, setSelected] = useState<File | null>(null);
  const [camera, setCamera] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focused) return;
    const request = new AbortController();
    const timer = setTimeout(
      () => {
        const endpoint = query.trim()
          ? `/tim-kiem?q=${encodeURIComponent(query.trim())}`
          : "/tim-kiem/goi-y";
        void api<Product[] | { data: Product[] }>(endpoint, "GET", undefined, {
          signal: request.signal,
        })
          .then((v) => {
            if (!request.signal.aborted)
              setSuggestions((Array.isArray(v) ? v : v.data).slice(0, 6));
          })
          .catch(() => undefined);
      },
      query ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [focused, query]);
  useEffect(() => {
    if (!selected) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(selected);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selected]);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setFocused(false);
    };
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, []);
  function nhapTuKhoa(event: FormEvent) {
    event.preventDefault();
    setFocused(false);
    navigate(`/tim-kiem?q=${encodeURIComponent(query.trim())}`);
  }
  async function taiAnhLen() {
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024) {
      setMessage(M.ANH_LOI);
      if (new URLSearchParams(location.search).has("anh"))
        navigate("/tim-kiem?anh=1", { replace: true, state: null });
      return;
    }
    setPending(true);
    setMessage("");
    const body = new FormData();
    body.append("anh", selected);
    try {
      const found = await api<{ data: Product[] }>(
        "/tim-kiem/hinh-anh",
        "POST",
        body,
      );
      navigate("/tim-kiem?anh=1", { state: found.data });
      setOpen(false);
      setSelected(null);
      setFocused(false);
    } catch (e) {
      setMessage(errorText(e));
      if (new URLSearchParams(location.search).has("anh"))
        navigate("/tim-kiem?anh=1", { replace: true, state: null });
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="search-shell" ref={container}>
      <form
        className="search-form"
        role="search"
        onSubmit={nhapTuKhoa}
        onKeyDown={(event) => {
          if (event.key === "Escape") setFocused(false);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget))
            setFocused(false);
        }}
      >
        <button className="icon" type="submit" aria-label="Tìm kiếm">
          <Search size={20} />
        </button>
        <input
          aria-label="Tìm đồng hồ"
          placeholder="Tìm thương hiệu, mẫu hoặc mã sản phẩm…"
          maxLength={100}
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
        />
        <button
          className="icon camera-button"
          type="button"
          aria-label="Tìm bằng hình ảnh"
          title="Tìm bằng hình ảnh"
          onClick={() => {
            setMessage("");
            setFocused(false);
            setOpen(true);
          }}
        >
          <Camera size={20} />
        </button>
      </form>
      {focused && suggestions.length > 0 && (
        <div className="suggestions">
          <p>{query.trim() ? "Sản phẩm phù hợp" : "Mẫu được quan tâm"}</p>
          {suggestions.map((p) => (
            <Link
              key={p.MaSP}
              to={`/san-pham/${p.MaSP}`}
              onClick={() => setFocused(false)}
            >
              {p.HinhAnh && <img src={p.HinhAnh} alt="" loading="lazy" />}
              <span>
                {p.TenSP}
                <small>
                  {p.MaSP} · {p.ThuongHieu}
                </small>
              </span>
            </Link>
          ))}
        </div>
      )}
      {open && (
        <Modal
          title="Tìm đồng hồ bằng ảnh"
          close={() => {
            if (!pending) {
              setCamera(false);
              setSelected(null);
              setOpen(false);
            }
          }}
        >
          <p>
            Dùng ảnh JPG, PNG hoặc WebP, tối đa 5 MB. Đặt mặt đồng hồ gần trung
            tâm ảnh để có kết quả tốt hơn.
          </p>
          <Field label="Ảnh đồng hồ">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={pending}
              onChange={(e) => {
                setSelected(e.target.files?.[0] ?? null);
                setCamera(false);
                setMessage("");
              }}
            />
          </Field>
          <button
            type="button"
            className="outline"
            disabled={pending}
            onClick={() => setCamera(!camera)}
          >
            {camera ? "Đóng camera" : "Mở camera"}
          </button>
          {camera && (
            <VisualCamera
              onCapture={(photo) => {
                setSelected(photo);
                setMessage("");
                setCamera(false);
              }}
            />
          )}
          {preview && (
            <img className="image-preview" src={preview} alt="Ảnh đã chọn" />
          )}
          {message && <Notice error>{message}</Notice>}
          <div className="actions">
            <button
              className="primary"
              type="button"
              onClick={() => void taiAnhLen()}
              disabled={!selected || pending || camera}
            >
              {pending ? "Đang so khớp ảnh…" : "Tìm đồng hồ tương đồng"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function Header() {
  const { user, cart, signOut, announce } = useShop();
  const [mobile, setMobile] = useState(false);
  const { data } = useRemote<Category[]>("/danh-muc");
  const location = useLocation();
  useEffect(() => {
    setMobile(false);
    document
      .querySelectorAll<HTMLDetailsElement>(".site-header details[open]")
      .forEach((menu) => {
        menu.open = false;
      });
  }, [location.key]);
  return (
    <>
      <div className="topline">
        <div className="wrap topline-inner">
          <span>
            <Truck size={14} /> Miễn phí vận chuyển toàn quốc
          </span>
          <div>
            <Link to="/tra-cuu-don-hang">Tra cứu đơn hàng</Link>
            <Link to="/lien-he">Liên hệ</Link>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="wrap header-main">
          <button
            className="icon mobile-menu"
            aria-label={mobile ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobile}
            onClick={() => setMobile((m) => !m)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <Brand />
          <TimKiemSanPhamForm />
          <div className="head-tools">
            {user ? (
              <details className="nav-details account-pop">
                <summary>
                  <UserRound size={20} />
                  <span>{user.HoTen}</span>
                  <ChevronDown size={13} />
                </summary>
                <div className="nav-menu">
                  <Link to="/tai-khoan">Tài khoản của tôi</Link>
                  <Link to="/tai-khoan/don-hang">Đơn hàng của tôi</Link>
                  {user.VaiTro !== "KhachHang" && (
                    <Link to="/admin">Quản trị</Link>
                  )}
                  <button
                    onClick={() =>
                      void signOut().catch((e) => announce(errorText(e)))
                    }
                  >
                    Đăng xuất
                  </button>
                </div>
              </details>
            ) : (
              <Link
                className="head-item"
                to={`/dang-nhap?redirect=${encodeURIComponent(location.pathname + location.search)}`}
              >
                <UserRound size={20} />
                <span>Tài khoản</span>
              </Link>
            )}
            <Link
              to="/gio-hang"
              className="head-item bag"
              aria-label={`Giỏ hàng, ${cart.soLuong} sản phẩm`}
            >
              <ShoppingBag size={21} />
              <span>Giỏ hàng</span>
              <b>{cart.soLuong}</b>
            </Link>
            <CompareIndicator />
          </div>
        </div>
        <CatalogNavigation categories={data ?? []} mobile={mobile} />
      </header>
    </>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Brand light />
          <p>Cửa hàng đồng hồ VNWatch</p>
          <p>
            298 Cầu Diễn, Phúc Diễn,
            <br />
            Bắc Từ Liêm, Hà Nội
          </p>
        </div>
        <div>
          <h3>Mua sắm</h3>
          <Link to="/tim-kiem">Tất cả đồng hồ</Link>
          <Link to="/thuong-hieu">Thương hiệu</Link>
          <Link to="/so-sanh">So sánh sản phẩm</Link>
          <Link to="/gio-hang">Giỏ hàng</Link>
          <Link to="/tra-cuu-don-hang">Tra cứu đơn hàng</Link>
        </div>
        <div>
          <h3>Chính sách</h3>
          <Link to="/chinh-sach-doi-tra">Đổi trả</Link>
          <Link to="/chinh-sach-bao-hanh">Bảo hành</Link>
          <Link to="/bao-mat-thong-tin">Bảo mật thông tin</Link>
        </div>
        <div>
          <h3>Hỗ trợ</h3>
          <Link to="/tin-tuc">Tin tức và cẩm nang</Link>
          <Link to="/tra-cuu-bao-hanh">Tra cứu bảo hành</Link>
          <Link to="/lien-he">Liên hệ VNWatch</Link>
          <Link to="/admin">Quản trị cửa hàng</Link>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {new Date().getFullYear()} VNWatch</span>
      </div>
    </footer>
  );
}
export function Home() {
  type FeaturedTab = "ban-chay" | "moi";
  const [selection, setSelection] = useState<{
    tab: FeaturedTab;
    previous: FeaturedTab | null;
  }>({ tab: "ban-chay", previous: null });
  const { tab, previous } = selection;
  const bestseller = useRemote<Page<Product>>(
    "/san-pham?sapXep=ban-chay&anhThat=1&limit=8",
  );
  const latest = useRemote<Page<Product>>(
    "/san-pham?sapXep=moi&anhThat=1&limit=8",
  );
  const lists = { "ban-chay": bestseller, moi: latest };
  const featured = lists[tab];
  const visibleTab = featured.busy && previous ? previous : tab;
  const products = lists[visibleTab].data;

  function showFeatured(next: FeaturedTab) {
    if (next !== tab) {
      setSelection({ tab: next, previous: products ? visibleTab : null });
    }
  }
  return (
    <>
      <HomeHero />
      <div className="wrap service-strip">
        <Link to="/tra-cuu-don-hang">
          <Truck />
          <span>
            <strong>Giao hàng toàn quốc</strong>
            <small>Theo dõi tiến độ đơn hàng</small>
          </span>
        </Link>
        <Link to="/chinh-sach-bao-hanh">
          <ShieldCheck />
          <span>
            <strong>Bảo hành theo sản phẩm</strong>
            <small>Tra cứu phiếu trực tuyến</small>
          </span>
        </Link>
        <Link to="/lien-he">
          <Clock3 />
          <span>
            <strong>Tư vấn chọn đồng hồ</strong>
            <small>Hỗ trợ qua trợ lý VNWatch</small>
          </span>
        </Link>
      </div>
      <section className="wrap brand-row" aria-label="Thương hiệu đồng hồ">
        {defaultBrands.map((brand) => (
          <Link to={`/thuong-hieu/${brand}`} key={brand}>
            {brand}
          </Link>
        ))}
      </section>
      <HomeCollections />
      <section className="wrap featured" id="san-pham">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ĐỒNG HỒ VNWATCH</p>
            <h2>Khám phá bộ sưu tập</h2>
          </div>
          <Link className="outline" to="/tim-kiem">
            Xem tất cả
          </Link>
        </div>
        <div className="tab-row" aria-label="Nhóm sản phẩm">
          <button
            aria-pressed={tab === "ban-chay"}
            onClick={() => showFeatured("ban-chay")}
          >
            Bán chạy
          </button>
          <button
            aria-pressed={tab === "moi"}
            onClick={() => showFeatured("moi")}
          >
            Mới về
          </button>
        </div>
        <div aria-busy={featured.busy}>
          {featured.busy && !products && <Busy />}
          {featured.error && <Notice error>{featured.error}</Notice>}
          {products?.data.length === 0 && (
            <Notice>{products.message ?? M.LOC_KHONG_CO_KET_QUA}</Notice>
          )}
          {!!products?.data.length && (
            <div className="products featured-products" key={visibleTab}>
              {products.data.map((p) => (
                <ProductCard key={p.MaSP} p={p} />
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="home-note">
        <div className="wrap note-inner">
          <div>
            <p className="eyebrow">PHỤC VỤ SAU MUA</p>
            <h2>Chăm sóc chiếc đồng hồ của bạn</h2>
          </div>
          <p>
            Xem chính sách bảo hành theo từng mẫu và theo dõi tiến độ bảo hành
            trực tuyến.
          </p>
          <Link className="outline" to="/tra-cuu-bao-hanh">
            Tra cứu bảo hành
          </Link>
        </div>
      </section>
    </>
  );
}
export function Catalog() {
  const { maDM, ten } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const categories = useRemote<Category[]>("/danh-muc");
  const facets = useRemote<Facets>("/san-pham/bo-loc");
  const request = new URLSearchParams(params);
  request.delete("anh");
  if (maDM) request.set("maDM", maDM);
  if (ten) request.set("thuongHieu", ten);
  const imageMode = params.has("anh");
  const imageResult =
    imageMode && Array.isArray(location.state)
      ? (location.state as Product[])
      : null;
  const products = useRemote<Page<Product>>(
    imageMode ? null : `/san-pham?${request}`,
  );
  const query = params.get("q");
  const category = categories.data?.find((c) => String(c.MaDM) === maDM);
  const title = imageMode
    ? "Kết quả tìm bằng hình ảnh"
    : (category?.TenDM ??
      ten ??
      (query ? `Kết quả cho “${query}”` : "Tất cả đồng hồ"));
  function filter(name: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete("anh");
    if (name !== "trang") next.delete("trang");
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }
  function price(value: string) {
    const next = new URLSearchParams(params);
    next.delete("anh");
    next.delete("trang");
    next.delete("min");
    next.delete("max");
    const [min, max] = value.split(":");
    if (min) next.set("min", min);
    if (max) next.set("max", max);
    setParams(next);
  }
  const band =
    params.has("min") || params.has("max")
      ? `${params.get("min") ?? ""}:${params.get("max") ?? ""}`
      : "";
  const scopedBrands = maDM
    ? (facets.data?.brandsByCategory?.[Number(maDM)] ?? facets.data?.thuongHieu)
    : facets.data?.thuongHieu;
  const data = (imageMode ? imageResult : products.data?.data) ?? [];
  return (
    <section className="wrap page">
      <PageHead
        title={title}
        description={
          imageResult
            ? "Các mẫu được xếp hạng theo độ tương đồng với ảnh bạn chọn."
            : undefined
        }
      />
      {!imageMode && (
        <div className="catalog-controls">
          <div className="catalog-filters">
            {!ten && (
              <Field label="Thương hiệu">
                <select
                  value={params.get("thuongHieu") ?? ""}
                  onChange={(e) => filter("thuongHieu", e.target.value)}
                >
                  <option value="">Tất cả</option>
                  {scopedBrands?.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Khoảng giá">
              <select value={band} onChange={(e) => price(e.target.value)}>
                <option value="">Mọi mức giá</option>
                {band && !priceBands.some((item) => item.value === band) && (
                  <option value={band}>Khoảng giá tùy chọn</option>
                )}
                {priceBands.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Kiểu máy">
              <select
                value={params.get("kieuMay") ?? ""}
                onChange={(e) => filter("kieuMay", e.target.value)}
              >
                <option value="">Tất cả</option>
                {facets.data?.kieuMay.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Field>
            <Field label="Chất liệu dây">
              <select
                value={params.get("chatLieuDay") ?? ""}
                onChange={(e) => filter("chatLieuDay", e.target.value)}
              >
                <option value="">Tất cả</option>
                {facets.data?.chatLieuDay.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Field>
            <Field label="Sắp xếp">
              <select
                value={params.get("sapXep") ?? "moi"}
                onChange={(e) => filter("sapXep", e.target.value)}
              >
                <option value="moi">Mới về</option>
                <option value="gia-tang">Giá thấp đến cao</option>
                <option value="gia-giam">Giá cao đến thấp</option>
                <option value="ban-chay">Bán chạy</option>
              </select>
            </Field>
            <button
              className="outline"
              type="button"
              onClick={() => setParams(query ? { q: query } : {})}
            >
              Đặt lại
            </button>
          </div>
          <div className="catalog-more">
            <div className="actions">
              <button
                className="outline filter-chip"
                type="button"
                aria-pressed={params.has("uuDai")}
                onClick={() => filter("uuDai", params.has("uuDai") ? "" : "1")}
              >
                Đang ưu đãi
              </button>
              <button
                className="outline filter-chip"
                type="button"
                aria-pressed={params.has("conHang")}
                onClick={() =>
                  filter("conHang", params.has("conHang") ? "" : "1")
                }
              >
                Còn hàng
              </button>
            </div>
            <details className="advanced-filters">
              <summary>Lọc nâng cao</summary>
              <div className="catalog-filters">
                {Object.entries(advancedFilters).map(([rawKey, label]) => {
                  const key = rawKey as keyof typeof advancedFilters;
                  return (
                    <Field key={key} label={label}>
                      <select
                        value={params.get(key) ?? ""}
                        onChange={(event) => filter(key, event.target.value)}
                      >
                        <option value="">Tất cả</option>
                        {facets.data?.[key]?.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </Field>
                  );
                })}
              </div>
            </details>
          </div>
        </div>
      )}
      {imageMode && !imageResult && <Notice error>{M.ANH_LOI}</Notice>}
      {products.error && <Notice error>{products.error}</Notice>}
      {products.busy && !imageMode ? (
        <Busy />
      ) : data.length ? (
        <>
          <p className="result-count" aria-live="polite">
            {imageResult?.length ?? products.data?.total} sản phẩm
          </p>
          <div className="products">
            {data.map((p) => (
              <ProductCard key={p.MaSP} p={p} />
            ))}
          </div>
        </>
      ) : (
        !products.error &&
        !imageMode && (
          <div className="empty">
            <Search size={32} />
            <h2>{products.data?.message ?? M.LOC_KHONG_CO_KET_QUA}</h2>
            <p>Hãy thử điều chỉnh từ khóa hoặc bộ lọc.</p>
            <Link className="outline" to="/tim-kiem">
              Xem tất cả đồng hồ
            </Link>
          </div>
        )
      )}
      {products.data && (
        <Paging
          current={products.data.trang}
          total={products.data.soTrang}
          change={(n) => filter("trang", String(n))}
        />
      )}
    </section>
  );
}
export function ChiTietSanPhamForm() {
  const { maSP } = useParams();
  const resource = useRemote<Product>(maSP ? `/san-pham/${maSP}` : null);
  const related = useRemote<Page<Product>>(
    resource.data
      ? `/san-pham?${new URLSearchParams({ thuongHieu: resource.data.ThuongHieu, limit: "5" })}`
      : null,
  );
  const { purchase, cartBusy, cartError, user, ready, announce } = useShop();
  const [index, setIndex] = useState(0),
    [zoom, setZoom] = useState(false),
    [count, setCount] = useState(1),
    [error, setError] = useState("");
  useEffect(() => {
    setIndex(0);
    setCount(1);
    setError("");
  }, [maSP]);
  const p = resource.data;
  if (resource.busy)
    return (
      <section className="wrap page">
        <Busy />
      </section>
    );
  if (!p)
    return (
      <section className="wrap page">
        <PageHead title="Chi tiết sản phẩm" />
        <Notice error>{resource.error || M.SP_KHONG_CON_KINH_DOANH}</Notice>
        <Link className="outline" to="/tim-kiem">
          Quay lại
        </Link>
      </section>
    );
  const images =
    p.hinhanhsanpham?.map((i) => i.DuongDan) ?? (p.HinhAnh ? [p.HinhAnh] : []);
  async function addReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const f = new FormData(event.currentTarget);
    try {
      await api("/danh-gia", "POST", {
        maSP,
        soSao: Number(f.get("stars")),
        noiDung: f.get("review"),
      });
      announce("Đã gửi đánh giá.");
      resource.reload();
    } catch (e) {
      setError(errorText(e));
    }
  }
  return (
    <section className="wrap page product-page">
      <div className="breadcrumbs">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <Link to={`/thuong-hieu/${encodeURIComponent(p.ThuongHieu)}`}>
          {p.ThuongHieu}
        </Link>
        <span>/</span>
        <span>{p.ThongSoChiTiet?.maSanPham ?? p.MaSP}</span>
      </div>
      <div className="product-detail">
        <div>
          <button
            className="product-feature"
            onClick={() => setZoom(true)}
            aria-label="Phóng to ảnh đồng hồ"
          >
            {images[index] && (
              <img src={images[index]} alt={p.TenSP} loading="lazy" />
            )}
            <span>
              <ZoomIn />
            </span>
          </button>
          <div className="thumbs">
            {images.map((src, i) => (
              <button
                key={src}
                aria-label={`Xem ảnh ${i + 1}`}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                <img src={src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
        <div className="product-description">
          <p className="eyebrow">
            {p.ThuongHieu} · {p.ThongSoChiTiet?.maSanPham ?? p.MaSP}
          </p>
          <h1>{p.TenSP}</h1>
          <p className="subtext">
            {[p.KieuMay, p.ThongSoChiTiet?.duongKinhMat, p.ChatLieuDay]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <Price p={p} />
          <p className={p.SoLuongTon ? "availability" : "field-error"}>
            {p.SoLuongTon ? (
              <>
                <CheckCircle2 size={17} />{" "}
                {p.SoLuongTon <= 3
                  ? `Chỉ còn ${p.SoLuongTon} sản phẩm`
                  : "Còn hàng"}
              </>
            ) : (
              "Hết hàng"
            )}
          </p>
          <div className="buy-row">
            <Field label="Số lượng">
              <input
                type="number"
                min={1}
                max={999}
                aria-label="Số lượng đặt mua"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              />
            </Field>
            <button
              type="button"
              className="primary"
              disabled={
                !ready ||
                cartBusy ||
                p.SoLuongTon === 0 ||
                !Number.isInteger(count) ||
                count < 1
              }
              onClick={() => void purchase(p.MaSP, count, "/gio-hang")}
            >
              <ShoppingBag size={19} /> Thêm vào giỏ hàng
            </button>
          </div>
          {cartError && <Notice error>{cartError}</Notice>}
          <div className="actions product-actions">
            <button
              type="button"
              className="outline"
              disabled={
                !ready ||
                cartBusy ||
                p.SoLuongTon === 0 ||
                !Number.isInteger(count) ||
                count < 1
              }
              onClick={() => void purchase(p.MaSP, count, "/dat-hang")}
            >
              Mua ngay
            </button>
            <CompareButton product={p} />
            <Link className="inline-link" to="/lien-he">
              Tư vấn chọn mẫu
            </Link>
          </div>
          <div className="product-perks">
            <p>
              <Truck size={19} /> Miễn phí vận chuyển toàn quốc
            </p>
            <p>
              <ShieldCheck size={19} /> Bảo hành{" "}
              {p.ThongSoChiTiet?.thoiHanBaoHanh ?? "theo thông số sản phẩm"}
            </p>
          </div>
          <p className="muted small">
            {p.ThongSoChiTiet?.anhMinhHoa ??
              "Ảnh và thông tin trong catalog mẫu dùng để minh họa."}
          </p>
        </div>
      </div>
      <div className="product-extra">
        <article className="panel">
          <h2>Thông số kỹ thuật</h2>
          <dl className="specs">
            <div>
              <dt>Thương hiệu</dt>
              <dd>{p.ThuongHieu}</dd>
            </div>
            {Object.entries(SPECS).map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{p.ThongSoChiTiet?.[key] ?? "Đang cập nhật"}</dd>
              </div>
            ))}
            {p.ThongSoChiTiet?.xuatXuThuongHieu && (
              <div>
                <dt>Xuất xứ thương hiệu</dt>
                <dd>{p.ThongSoChiTiet.xuatXuThuongHieu}</dd>
              </div>
            )}
          </dl>
        </article>
        <article className="panel">
          <h2>Đánh giá của khách hàng</h2>
          {p.danhgiasanpham?.length ? (
            p.danhgiasanpham.map((review) => (
              <div className="review" key={review.MaDG}>
                <strong>{review.taikhoan.HoTen}</strong>
                <span
                  className="stars"
                  aria-label={`${review.SoSao} trên 5 sao`}
                >
                  {"★".repeat(review.SoSao)}
                  {"☆".repeat(5 - review.SoSao)}
                </span>
                <p>{review.NoiDung}</p>
                <small>{formatDate(review.NgayDanhGia)}</small>
              </div>
            ))
          ) : (
            <p className="muted">Chưa có đánh giá.</p>
          )}
          {user && (
            <form className="stack" onSubmit={addReview}>
              <Field label="Số sao">
                <select name="stars">
                  {[5, 4, 3, 2, 1].map((i) => (
                    <option key={i} value={i}>
                      {i} sao
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nhận xét">
                <textarea name="review" maxLength={1500} rows={3} />
              </Field>
              {error && <Notice error>{error}</Notice>}
              <button className="outline">Gửi đánh giá</button>
            </form>
          )}
        </article>
      </div>
      {related.data?.data.some((product) => product.MaSP !== p.MaSP) && (
        <section className="related-products stack">
          <h2>Cùng thương hiệu {p.ThuongHieu}</h2>
          <div className="products">
            {related.data.data
              .filter((product) => product.MaSP !== p.MaSP)
              .slice(0, 4)
              .map((product) => (
                <ProductCard key={product.MaSP} p={product} />
              ))}
          </div>
        </section>
      )}
      {zoom && (
        <Modal title="Ảnh sản phẩm" close={() => setZoom(false)} wide>
          <div className="zoom-view">
            <button
              type="button"
              className="icon"
              aria-label="Ảnh trước"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              <ChevronLeft />
            </button>
            <img src={images[index]} alt={p.TenSP} />
            <button
              type="button"
              className="icon"
              aria-label="Ảnh tiếp theo"
              disabled={index >= images.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
