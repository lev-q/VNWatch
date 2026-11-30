import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { GitCompareArrows, X } from "lucide-react";
import { Link } from "react-router-dom";
import { SPECS, formatVND } from "@vnwatch/shared";
import { useRemote } from "./api";
import type { Product } from "./types";

const storageKey = "vnwatch-compare";
const limit = 3;
const CompareContext = createContext<{
  ids: string[];
  toggle: (id: string) => void;
  clear: () => void;
} | null>(null);

function restore(): string[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(rows)) {
      return [
        ...new Set(
          rows.filter(
            (id): id is string =>
              typeof id === "string" && /^[A-Za-z0-9-]{3,20}$/.test(id),
          ),
        ),
      ].slice(0, limit);
    }
  } catch {
    // The comparison list can still be used with browser storage disabled.
  }
  return [];
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState(restore);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(ids));
    } catch {
      // Keep the current list available in memory.
    }
  }, [ids]);
  function toggle(id: string) {
    setIds((items) => {
      if (items.includes(id)) return items.filter((item) => item !== id);
      return items.length < limit ? [...items, id] : items;
    });
  }
  return (
    <CompareContext.Provider value={{ ids, toggle, clear: () => setIds([]) }}>
      {children}
    </CompareContext.Provider>
  );
}

function useCompare() {
  const state = useContext(CompareContext);
  if (!state) throw new Error("CompareProvider missing");
  return state;
}

export function CompareIndicator() {
  const { ids } = useCompare();
  return (
    <Link
      to="/so-sanh"
      className="head-item bag compare-head"
      aria-label={`So sánh, ${ids.length} sản phẩm`}
      title="So sánh sản phẩm"
    >
      <GitCompareArrows size={20} aria-hidden />
      {ids.length > 0 && <b>{ids.length}</b>}
    </Link>
  );
}

export function CompareButton({ product }: { product: Product }) {
  const { ids, toggle } = useCompare();
  const selected = ids.includes(product.MaSP);
  return (
    <button
      type="button"
      className="compare-button"
      aria-pressed={selected}
      aria-label={`${selected ? "Bỏ so sánh" : "So sánh"} ${product.TenSP}`}
      disabled={!selected && ids.length >= limit}
      onClick={() => toggle(product.MaSP)}
    >
      <GitCompareArrows size={15} aria-hidden />
      {selected ? "Đã chọn so sánh" : "So sánh"}
    </button>
  );
}

export function ComparePage() {
  const { ids, toggle, clear } = useCompare();
  const result = useRemote<Product[]>(
    ids.length
      ? `/san-pham/so-sanh?${new URLSearchParams({ ma: ids.join(",") })}`
      : null,
  );
  const active = ids.flatMap(
    (id) => result.data?.filter((product) => product.MaSP === id) ?? [],
  );
  const unavailable = ids.filter((id) => !active.some((p) => p.MaSP === id));
  const fields: [string, (product: Product) => string][] = [
    ["Giá", (p) => formatVND(p.GiaBan)],
    ["Thương hiệu", (p) => p.ThuongHieu],
    ["Tình trạng", (p) => (p.SoLuongTon > 0 ? "Còn hàng" : "Hết hàng")],
    ...Object.entries(SPECS).map(
      ([key, label]): [string, (product: Product) => string] => [
        label,
        (product) =>
          product.ThongSoChiTiet?.[key] ??
          (key === "xuatXu"
            ? product.ThongSoChiTiet?.xuatXuThuongHieu
            : undefined) ??
          "—",
      ],
    ),
  ];
  return (
    <section className="wrap page stack">
      <Link className="breadcrumb" to="/">
        Trang chủ
      </Link>
      <h1>So sánh sản phẩm</h1>
      <p className="muted">
        Chọn tối đa ba mẫu để xem giá, bộ máy và kích thước cạnh nhau.
      </p>
      <div className="actions">
        <Link className="outline" to="/tim-kiem">
          Chọn thêm sản phẩm
        </Link>
        {ids.length > 0 && (
          <button type="button" className="text-button" onClick={clear}>
            Bỏ tất cả
          </button>
        )}
      </div>
      {ids.length > 0 && result.busy && (
        <p role="status">Đang tải danh sách so sánh…</p>
      )}
      {result.error && <p role="alert">{result.error}</p>}
      {!result.busy &&
        !result.error &&
        unavailable.map((id) => (
          <div key={id} className="notice">
            Mẫu {id} hiện không có trong danh mục.
            <button
              type="button"
              className="text-button"
              onClick={() => toggle(id)}
            >
              Bỏ mẫu {id}
            </button>
          </div>
        ))}
      {active.length > 0 && (
        <div
          className="compare-table-wrap"
          tabIndex={0}
          aria-label="Bảng so sánh có thể cuộn ngang"
        >
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col">Tiêu chí</th>
                {active.map((product) => (
                  <th key={product.MaSP} scope="col">
                    {product.HinhAnh && (
                      <img src={product.HinhAnh} alt="" loading="lazy" />
                    )}
                    <Link to={`/san-pham/${product.MaSP}`}>
                      {product.TenSP}
                    </Link>
                    <button
                      type="button"
                      className="icon"
                      aria-label={`Bỏ ${product.TenSP}`}
                      onClick={() => toggle(product.MaSP)}
                    >
                      <X size={16} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {active.map((product) => (
                    <td key={product.MaSP}>{value(product)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
