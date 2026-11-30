import { ChevronDown, Compass } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { normalizeText } from "@vnwatch/shared";
import { useRemote } from "../api";
import { Busy, Notice, PageHead } from "../components";
import type { Category } from "../types";

export const priceBands = [
  { value: ":1999999", label: "Dưới 2 triệu" },
  { value: "2000000:4999999", label: "2 đến dưới 5 triệu" },
  { value: "5000000:9999999", label: "5 đến dưới 10 triệu" },
  { value: "10000000:19999999", label: "10 đến dưới 20 triệu" },
  { value: "20000000:49999999", label: "20 đến dưới 50 triệu" },
  { value: "50000000:99999999", label: "50 đến dưới 100 triệu" },
  { value: "100000000:", label: "Từ 100 triệu" },
];
export const advancedFilters = {
  gioiTinh: "Giới tính",
  duongKinhMat: "Kích thước mặt",
  chatLieuVo: "Chất liệu vỏ",
  matKinh: "Mặt kính",
  xuatXu: "Xuất xứ thương hiệu",
} as const;
export type Facets = {
  thuongHieu: string[];
  chatLieuDay: string[];
  kieuMay: string[];
  brandsByCategory?: Record<number, string[]>;
  brandCounts?: Record<string, number>;
  brandCountries?: Record<string, string>;
} & Partial<Record<keyof typeof advancedFilters, string[]>>;

export function brandLink(brand: string) {
  return `/thuong-hieu/${encodeURIComponent(brand)}`;
}
const categoryLink = (id: number) => `/danh-muc/${id}`;
function withFilters(path: string, filters: Record<string, string>) {
  const query = new URLSearchParams(filters);
  for (const [key, value] of query) if (!value) query.delete(key);
  return `${path}?${query}`;
}

function findRoot(cats: Category[], name: string) {
  return cats.find(
    (item) =>
      !item.MaDMCha && normalizeText(item.TenDM) === normalizeText(name),
  );
}

export function CatalogNavigation({
  categories,
  mobile,
}: {
  categories: Category[];
  mobile: boolean;
}) {
  const { data } = useRemote<Facets>("/san-pham/bo-loc");
  const [open, setOpen] = useState<string>();
  const location = useLocation();
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(undefined);
  }, [location.key, mobile]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target))
        setOpen(undefined);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const brands = data?.thuongHieu ?? [];
  const order = [
    "Đồng hồ Nam",
    "Đồng hồ Nữ",
    "Đồng hồ Cặp đôi",
    "Đồng hồ Treo tường",
    "Sản phẩm khác",
  ];
  const roots = order.flatMap((name) => {
    const category = findRoot(categories, name);
    return category ? [category] : [];
  });
  const additionalRoots = categories.filter(
    (item) => !item.MaDMCha && !roots.some((root) => root.MaDM === item.MaDM),
  );
  const menuItems: {
    key: string;
    title: string;
    url: string;
    panel?: ReactNode;
  }[] = [
    { key: "home", title: "Trang chủ", url: "/" },
    {
      key: "brands",
      title: "Thương hiệu",
      url: "/thuong-hieu",
      panel: (
        <div className="directory-mega">
          <div className="menu-intro">
            <h2>Các nhà chế tác</h2>
            <Link to="/thuong-hieu">Xem tất cả thương hiệu</Link>
          </div>
          <div className="brand-cells">
            {brands.map((brand) => (
              <Link to={brandLink(brand)} key={brand}>
                {brand}
              </Link>
            ))}
          </div>
        </div>
      ),
    },
    ...roots.map((category) => {
      const path = categoryLink(category.MaDM);
      const children = categories.filter(
        (item) => item.MaDMCha === category.MaDM,
      );
      const misc = normalizeText(category.TenDM) === "san pham khac";
      const label =
        normalizeText(category.TenDM) === "dong ho cap doi"
          ? "Đồng hồ Đôi"
          : category.TenDM;
      const inCategory = data?.brandsByCategory?.[category.MaDM] ?? [];
      return {
        key: `cat-${category.MaDM}`,
        title: label,
        url: path,
        panel: (
          <div className="category-mega">
            <div className="menu-intro">
              <h2>{label}</h2>
              <Link to={path}>Xem toàn bộ danh mục</Link>
            </div>
            <div className="menu-columns">
              <div>
                <h3>{children.length ? "Dòng sản phẩm" : "Thương hiệu"}</h3>
                {children.length
                  ? children.map((item) => (
                      <Link key={item.MaDM} to={categoryLink(item.MaDM)}>
                        {item.TenDM}
                      </Link>
                    ))
                  : inCategory.map((brand) => (
                      <Link
                        key={brand}
                        to={withFilters(path, { thuongHieu: brand })}
                      >
                        {brand}
                      </Link>
                    ))}
                {misc &&
                  additionalRoots.map((item) => (
                    <Link key={item.MaDM} to={categoryLink(item.MaDM)}>
                      {item.TenDM}
                    </Link>
                  ))}
              </div>
              <div>
                <h3>{misc ? "Nguồn gốc" : "Mức giá"}</h3>
                {misc
                  ? ["Thụy Sĩ", "Nhật Bản"].map((country) => (
                      <Link
                        key={country}
                        to={withFilters("/tim-kiem", { xuatXu: country })}
                      >
                        Đồng hồ {country}
                      </Link>
                    ))
                  : priceBands.map(({ value, label: price }) => {
                      const [min, max] = value.split(":");
                      return (
                        <Link key={value} to={withFilters(path, { min, max })}>
                          {price}
                        </Link>
                      );
                    })}
              </div>
              {children.length > 0 && inCategory.length > 0 && (
                <div>
                  <h3>Thương hiệu</h3>
                  {inCategory.map((brand) => (
                    <Link
                      key={brand}
                      to={withFilters(path, { thuongHieu: brand })}
                    >
                      {brand}
                    </Link>
                  ))}
                </div>
              )}
              <div>
                <h3>Mua sắm</h3>
                <Link to={withFilters(path, { uuDai: "1" })}>Đang ưu đãi</Link>
                <Link to={withFilters(path, { conHang: "1" })}>Còn hàng</Link>
                <Link to={withFilters(path, { sapXep: "ban-chay" })}>
                  Bán chạy
                </Link>
              </div>
            </div>
          </div>
        ),
      };
    }),
    { key: "news", title: "Tin tức", url: "/tin-tuc" },
    { key: "contact", title: "Liên hệ", url: "/lien-he" },
  ];
  return (
    <nav
      ref={nav}
      className={`main-nav ${mobile ? "is-open" : ""}`}
      aria-label="Điều hướng chính"
    >
      <ul className="wrap nav-inner">
        {menuItems.map(({ key, title, url, panel }) => (
          <li
            key={key}
            className="shop-nav-item"
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && !mobile)
                setOpen(panel ? key : undefined);
            }}
            onPointerLeave={(event) => {
              if (
                event.pointerType === "mouse" &&
                !mobile &&
                !event.currentTarget.contains(document.activeElement)
              )
                setOpen((value) => (value === key ? undefined : value));
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setOpen((value) => (value === key ? undefined : value));
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && open === key) {
                event.currentTarget.querySelector("button")?.focus();
                setOpen(undefined);
              }
            }}
          >
            <div className="shop-nav-trigger">
              <NavLink to={url} end={key !== "news"}>
                {title}
              </NavLink>
              {panel && (
                <button
                  type="button"
                  className="shop-nav-toggle"
                  aria-label={`Menu ${title}`}
                  aria-expanded={open === key}
                  aria-controls={`nav-${key}`}
                  onClick={() =>
                    setOpen((value) => (value === key ? undefined : key))
                  }
                >
                  <ChevronDown size={16} aria-hidden />
                </button>
              )}
            </div>
            {panel && (
              <div
                className="shop-nav-panel"
                id={`nav-${key}`}
                hidden={open !== key}
              >
                {panel}
              </div>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

const features = [
  {
    brand: "Longines",
    label: "Thanh lịch cổ điển",
    art: "vnwatch-hero-swiss.webp",
  },
  {
    brand: "Seiko",
    label: "Thiết kế Nhật Bản",
    art: "vnwatch-hero-japan.webp",
  },
  {
    brand: "Tissot",
    label: "Từ cổ điển đến thể thao",
    art: "vnwatch-hero.webp",
  },
];

export function BrandDirectory() {
  const { data, busy, error } = useRemote<Facets>("/san-pham/bo-loc");
  const [query, setQuery] = useState("");
  const active = data?.thuongHieu ?? [];
  const matching = active.filter((brand) =>
    normalizeText(brand).includes(normalizeText(query.trim())),
  );
  return (
    <section className="wrap page brand-directory">
      <PageHead
        title="Thương hiệu đồng hồ"
        description="Tìm nhà chế tác bạn yêu thích và xem các mẫu đang có tại VNWatch."
      />
      <div className="brand-editorial">
        {features
          .filter(({ brand }) => active.includes(brand))
          .map(({ brand, label, art }) => (
            <Link className="brand-story" key={brand} to={brandLink(brand)}>
              <img src={`/images/${art}`} alt="" loading="lazy" />
              <div>
                <span>{label}</span>
                <h2>{brand}</h2>
              </div>
            </Link>
          ))}
      </div>
      <div className="brand-search">
        <h2>Tất cả thương hiệu</h2>
        <input
          aria-label="Tìm thương hiệu"
          placeholder="Nhập tên thương hiệu"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {busy && <Busy />}
      {error && <Notice error>{error}</Notice>}
      {!busy && !error && matching.length === 0 && (
        <p>Chưa tìm thấy thương hiệu phù hợp.</p>
      )}
      <div className="brand-index">
        {matching.map((brand) => (
          <Link to={brandLink(brand)} key={brand}>
            <strong>{brand}</strong>
            <span>
              {[
                data?.brandCountries?.[brand],
                data?.brandCounts?.[brand]
                  ? `${data.brandCounts[brand]} mẫu`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HomeCollections() {
  const { data } = useRemote<Category[]>("/danh-muc");
  const looks = [
    {
      name: "Đồng hồ Nam",
      title: "Đồng hồ nam",
      image: "vnwatch-hero-japan.webp",
    },
    {
      name: "Đồng hồ Nữ",
      title: "Đồng hồ nữ",
      image: "vnwatch-hero-swiss.webp",
    },
    {
      name: "Đồng hồ Cặp đôi",
      title: "Đồng hồ đôi",
      image: "vnwatch-hero.webp",
    },
  ];
  const links = looks.flatMap((item) => {
    const category = findRoot(data ?? [], item.name);
    return category ? [{ ...item, url: categoryLink(category.MaDM) }] : [];
  });
  if (!links.length) return null;
  return (
    <section
      className="wrap home-collections"
      aria-labelledby="collection-heading"
    >
      <div className="section-heading">
        <h2 id="collection-heading">Chọn theo bộ sưu tập</h2>
        <Link className="outline" to="/thuong-hieu">
          <Compass size={16} aria-hidden /> Thương hiệu
        </Link>
      </div>
      <div className="brand-editorial">
        {links.map((item) => (
          <Link className="brand-story" key={item.name} to={item.url}>
            <img src={`/images/${item.image}`} alt="" loading="lazy" />
            <div>
              <h3>{item.title}</h3>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
