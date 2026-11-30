import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  ShoppingBag,
  TicketPercent,
  Users,
} from "lucide-react";
import {
  ACCOUNT,
  CHAT,
  formatDate,
  formatVND,
  M,
  MOVEMENTS,
  ORDER,
  ORDER_WAITING_PAYMENT,
  orderStatus,
  PAYMENT,
  PRODUCT,
  ROLE,
  SPECS,
} from "@vnwatch/shared";
import { api, ApiError, errorText, useRemote } from "../api";
import { Brand, Busy, Field, Modal, Notice, Paging } from "../components";
import { useShop } from "../shop";
import { OrderDetails, RequireAuth } from "./Shopping";
import { AdminCoupons } from "./AdminCoupons";
import type {
  Category,
  ChatMessage,
  Conversation,
  Order,
  Page,
  Product,
  User,
} from "../types";

const access = [ROLE.admin, ROLE.staff];
const nav = [
  ["", "Tổng quan", LayoutDashboard],
  ["danh-muc", "Danh mục", FolderTree],
  ["san-pham", "Sản phẩm", Package],
  ["don-hang", "Đơn hàng", ShoppingBag],
  ["ma-giam-gia", "Mã giảm giá", TicketPercent],
  ["khach-hang", "Khách hàng", Users],
  ["hoi-thoai", "Hội thoại", MessageCircle],
] as const;
const statusList = Object.values(PRODUCT);
function Title({ children }: { children: string }) {
  return <h1 className="admin-title">{children}</h1>;
}
export function Admin() {
  return (
    <RequireAuth roles={access}>
      <AdminLayout />
    </RequireAuth>
  );
}
function AdminLayout() {
  const { user, signOut, announce } = useShop();
  const staff = user?.VaiTro === ROLE.staff;
  return (
    <div className="admin-layout">
      <aside className="admin-side">
        <Brand light />
        <p>Quản trị cửa hàng</p>
        <nav aria-label="Điều hướng quản trị">
          {nav
            .filter(
              ([path]) => !staff || ["don-hang", "hoi-thoai"].includes(path),
            )
            .map(([path, label, Icon]) => (
              <NavLink
                key={path}
                to={`/admin${path ? "/" + path : ""}`}
                end={!path}
              >
                <Icon size={20} />
                {label}
              </NavLink>
            ))}
        </nav>
        <Link to="/">Về cửa hàng</Link>
      </aside>
      <section className="admin-main">
        <header className="admin-header">
          <span>
            {user?.HoTen} · {staff ? "Nhân viên" : "Quản trị viên"}
          </span>
          <button
            className="outline"
            onClick={() => void signOut().catch((e) => announce(errorText(e)))}
          >
            <LogOut size={16} /> Đăng xuất
          </button>
        </header>
        <Routes>
          <Route
            index
            element={staff ? <Navigate to="don-hang" replace /> : <Dashboard />}
          />
          <Route
            path="san-pham"
            element={
              <RequireAuth roles={[ROLE.admin]}>
                <QuanLySanPhamUI />
              </RequireAuth>
            }
          />
          <Route
            path="danh-muc"
            element={
              <RequireAuth roles={[ROLE.admin]}>
                <Categories />
              </RequireAuth>
            }
          />
          <Route
            path="khach-hang"
            element={
              <RequireAuth roles={[ROLE.admin]}>
                <Customers />
              </RequireAuth>
            }
          />
          <Route path="don-hang" element={<Orders />} />
          <Route
            path="ma-giam-gia"
            element={
              <RequireAuth roles={[ROLE.admin]}>
                <AdminCoupons />
              </RequireAuth>
            }
          />
          <Route path="hoi-thoai" element={<StaffChat />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </section>
    </div>
  );
}
const specKeys = Object.entries(SPECS).filter(
  ([key]) => !["maSanPham", "chatLieuDay"].includes(key),
);
interface Draft {
  MaSP: string;
  TenSP: string;
  ThuongHieu: string;
  MaDM: number;
  KieuMay: string;
  ChatLieuDay: string;
  GiaGoc: number;
  GiaBan: number;
  SoLuongTon: number;
  TrangThai: string;
  images: string[];
  etag?: string;
  ThongSoChiTiet: Record<string, string>;
}
const emptyDraft: Draft = {
  MaSP: "",
  TenSP: "",
  ThuongHieu: "",
  MaDM: 0,
  KieuMay: "Quartz",
  ChatLieuDay: "",
  GiaGoc: 0,
  GiaBan: 0,
  SoLuongTon: 0,
  TrangThai: PRODUCT.active,
  images: [],
  ThongSoChiTiet: {},
};
const asDraft = (p: Product): Draft => ({
  ...p,
  KieuMay: p.KieuMay ?? (p.ThongSoChiTiet?.anhMinhHoa ? "" : "Quartz"),
  ChatLieuDay: p.ChatLieuDay ?? "",
  GiaGoc: Number(p.GiaGoc),
  GiaBan: Number(p.GiaBan),
  images: p.images ?? [],
  ThongSoChiTiet: p.ThongSoChiTiet ?? {},
});
export function QuanLySanPhamUI() {
  const { announce } = useShop();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState(""),
    [category, setCategory] = useState(""),
    [trang, setPage] = useState(1);
  const params = new URLSearchParams({
    trang: String(trang),
    ...(query ? { tuKhoa: query } : {}),
    ...(status ? { trangThai: status } : {}),
    ...(category ? { maDM: category } : {}),
  });
  const list = useRemote<Page<Product>>(`/admin/san-pham?${params}`);
  const categories = useRemote<Category[]>("/admin/danh-muc");
  const [editing, setEditing] = useState<Draft | null>(null),
    [deleting, setDeleting] = useState<Product | null>(null),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({}),
    [blocked, setBlocked] = useState(false);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setEditing((old) => (old ? { ...old, [key]: value } : null));
  }
  function reset() {
    setFields({});
    setError("");
    setBlocked(false);
  }
  async function openEdit(p: Product) {
    reset();
    setBusy(true);
    try {
      setEditing(asDraft(await api<Product>(`/admin/san-pham/${p.MaSP}`)));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function images(files: FileList | File[]) {
    if (!editing || !files.length) return;
    if (!/^[A-Za-z0-9-]{3,20}$/.test(editing.MaSP)) {
      setFields({ MaSP: "Nhập mã sản phẩm hợp lệ trước khi tải ảnh." });
      return;
    }
    if (editing.images.length + files.length > 15) {
      setFields({ images: "Album tối đa 15 ảnh." });
      return;
    }
    setBusy(true);
    reset();
    try {
      const paths: string[] = [];
      const group = Array.from(files);
      for (let start = 0; start < group.length; start += 5) {
        const payload = new FormData();
        group
          .slice(start, start + 5)
          .forEach((file) => payload.append("anh", file));
        paths.push(
          ...(
            await api<{ images: string[] }>(
              `/admin/san-pham/${editing.MaSP}/anh`,
              "POST",
              payload,
            )
          ).images,
        );
      }
      update("images", [...editing.images, ...paths]);
    } catch (e) {
      setError(errorText(e));
      if (e instanceof ApiError) setFields(e.errors ?? {});
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    reset();
    const form = e.currentTarget;
    try {
      await api(
        editing.etag ? `/admin/san-pham/${editing.MaSP}` : "/admin/san-pham",
        editing.etag ? "PUT" : "POST",
        editing,
      );
      setEditing(null);
      list.reload();
      announce("Đã lưu thông tin sản phẩm.");
    } catch (e) {
      setError(errorText(e));
      if (e instanceof ApiError) {
        setFields(e.errors ?? {});
        const first = Object.keys(e.errors ?? {})[0];
        if (first)
          form
            .querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`)
            ?.focus();
      }
    } finally {
      setBusy(false);
    }
  }
  async function remove(discontinue = false) {
    if (!deleting) return;
    setBusy(true);
    reset();
    try {
      if (discontinue)
        await api(`/admin/san-pham/${deleting.MaSP}/trang-thai`, "PATCH", {
          TrangThai: PRODUCT.discontinued,
        });
      else await api(`/admin/san-pham/${deleting.MaSP}`, "DELETE");
      setDeleting(null);
      list.reload();
      announce(
        discontinue ? "Đã chuyển sang Ngừng kinh doanh." : "Đã xóa sản phẩm.",
      );
    } catch (e) {
      setError(errorText(e));
      setBlocked(e instanceof ApiError && e.code === "SP_CO_GIAO_DICH");
    } finally {
      setBusy(false);
    }
  }
  function move(index: number, direction: number) {
    if (!editing) return;
    const next = [...editing.images],
      i = index + direction;
    [next[i], next[index]] = [next[index], next[i]];
    update("images", next);
  }
  return (
    <>
      <div className="admin-toolbar">
        <Title>Quản lý sản phẩm</Title>
        <button
          className="primary"
          onClick={() => {
            reset();
            setEditing({ ...emptyDraft, images: [], ThongSoChiTiet: {} });
          }}
        >
          <Plus size={17} /> Thêm sản phẩm
        </button>
      </div>
      <div className="admin-filters">
        <Field label="Tìm kiếm">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Mã, tên hoặc thương hiệu"
          />
        </Field>
        <Field label="Trạng thái">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            {statusList.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Danh mục">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            {categories.data?.map((c) => (
              <option key={c.MaDM} value={c.MaDM}>
                {c.MaDMCha ? "↳ " : ""}
                {c.TenDM}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {error && !editing && !deleting && <Notice error>{error}</Notice>}
      {list.busy && <Busy />}
      {list.error && <Notice error>{list.error}</Notice>}
      {list.data && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Danh mục</th>
                  <th>Giá bán</th>
                  <th>Tồn</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((p) => (
                  <tr key={p.MaSP}>
                    <td>
                      <div className="table-product">
                        {p.HinhAnh && (
                          <img src={p.HinhAnh} alt="" loading="lazy" />
                        )}
                        <div>
                          <strong>{p.TenSP}</strong>
                          <small>
                            {p.MaSP} · {p.ThuongHieu}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{p.danhmuc?.TenDM}</td>
                    <td>{formatVND(p.GiaBan)}</td>
                    <td>
                      <span className={p.SoLuongTon <= 3 ? "pill warning" : ""}>
                        {p.SoLuongTon}
                      </span>
                    </td>
                    <td>
                      <span className="pill">{p.TrangThai}</span>
                    </td>
                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          className="outline"
                          disabled={busy}
                          onClick={() => void openEdit(p)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="danger-text"
                          onClick={() => {
                            reset();
                            setDeleting(p);
                          }}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.data.data.length && (
              <p className="muted">Không tìm thấy sản phẩm.</p>
            )}
          </div>
          <Paging current={trang} total={list.data.soTrang} change={setPage} />
        </>
      )}
      {editing && (
        <Modal
          title={editing.etag ? "Sửa sản phẩm" : "Thêm sản phẩm"}
          close={() => {
            if (!busy) {
              setEditing(null);
              reset();
            }
          }}
          wide
        >
          <form className="stack" onSubmit={save} noValidate>
            <div className="form-grid">
              {(["MaSP", "TenSP", "ThuongHieu", "ChatLieuDay"] as const).map(
                (key) => (
                  <Field
                    key={key}
                    label={
                      {
                        MaSP: "Mã sản phẩm",
                        TenSP: "Tên sản phẩm",
                        ThuongHieu: "Thương hiệu",
                        ChatLieuDay: "Chất liệu dây",
                      }[key]
                    }
                    error={fields[key]}
                  >
                    <input
                      name={key}
                      value={editing[key]}
                      disabled={key === "MaSP" && !!editing.etag}
                      onChange={(e) => update(key, e.target.value)}
                    />
                  </Field>
                ),
              )}
              <Field label="Danh mục" error={fields.MaDM}>
                <select
                  name="MaDM"
                  value={editing.MaDM}
                  onChange={(e) => update("MaDM", Number(e.target.value))}
                >
                  <option value={0}>Chọn danh mục</option>
                  {categories.data?.map((c) => (
                    <option key={c.MaDM} value={c.MaDM}>
                      {c.TenDM}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Kiểu máy" error={fields.KieuMay}>
                <select
                  name="KieuMay"
                  value={editing.KieuMay}
                  onChange={(e) => update("KieuMay", e.target.value)}
                >
                  {editing.ThongSoChiTiet.anhMinhHoa && (
                    <option value="">Đang cập nhật</option>
                  )}
                  {MOVEMENTS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              {(["GiaGoc", "GiaBan", "SoLuongTon"] as const).map((key) => (
                <Field
                  key={key}
                  label={
                    {
                      GiaGoc: "Giá gốc (đ)",
                      GiaBan: "Giá bán (đ)",
                      SoLuongTon: "Số lượng tồn",
                    }[key]
                  }
                  error={fields[key]}
                >
                  <input
                    name={key}
                    type="number"
                    value={editing[key]}
                    onChange={(e) => update(key, Number(e.target.value))}
                  />
                </Field>
              ))}
              <Field label="Trạng thái" error={fields.TrangThai}>
                <select
                  value={editing.TrangThai}
                  onChange={(e) => update("TrangThai", e.target.value)}
                >
                  {statusList.map((label) => (
                    <option key={label}>{label}</option>
                  ))}
                </select>
              </Field>
            </div>
            <fieldset className="admin-fieldset">
              <legend>Thông số chi tiết</legend>
              <div className="form-grid">
                {specKeys.map(([key, label]) => (
                  <Field
                    key={key}
                    label={label}
                    error={fields[`ThongSoChiTiet.${key}`]}
                  >
                    <input
                      name={`ThongSoChiTiet.${key}`}
                      value={editing.ThongSoChiTiet[key] ?? ""}
                      onChange={(e) =>
                        update("ThongSoChiTiet", {
                          ...editing.ThongSoChiTiet,
                          [key]: e.target.value,
                        })
                      }
                    />
                  </Field>
                ))}
              </div>
            </fieldset>
            <fieldset className="admin-fieldset">
              <legend>Ảnh sản phẩm</legend>
              <div
                className="drop-zone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!busy) void images(e.dataTransfer.files);
                }}
              >
                <Field
                  label="Chọn hoặc kéo thả ảnh. Ảnh đầu tiên là ảnh đại diện."
                  error={fields.images}
                >
                  <input
                    name="images"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    disabled={busy}
                    onChange={(e) => {
                      if (e.target.files) void images(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </Field>
              </div>
              <div className="admin-album">
                {editing.images.map((src, i) => (
                  <div key={src}>
                    <img src={src} alt={`Ảnh ${i + 1}`} />
                    <div className="actions">
                      <button
                        type="button"
                        className="icon"
                        aria-label="Chuyển ảnh lên"
                        disabled={i === 0 || busy}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon"
                        aria-label="Chuyển ảnh xuống"
                        disabled={i === editing.images.length - 1 || busy}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="danger-text"
                        disabled={busy}
                        onClick={() =>
                          update(
                            "images",
                            editing.images.filter((_, n) => n !== i),
                          )
                        }
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
            {error && <Notice error>{error}</Notice>}
            <div className="actions">
              <button className="primary" disabled={busy}>
                {busy ? "Đang xử lý…" : "Lưu"}
              </button>
              <button
                type="button"
                className="outline"
                disabled={busy}
                onClick={() => {
                  setEditing(null);
                  reset();
                }}
              >
                Hủy
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal
          title="Xác nhận xóa sản phẩm"
          close={() => {
            if (!busy) {
              setDeleting(null);
              reset();
            }
          }}
        >
          <p>
            {deleting.TenSP} · {deleting.MaSP}
          </p>
          {error && <Notice error>{error}</Notice>}
          <div className="actions">
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => void remove(blocked)}
            >
              {blocked ? "Chuyển sang Ngừng kinh doanh" : "Xác nhận"}
            </button>
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => {
                setDeleting(null);
                reset();
              }}
            >
              Hủy
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Orders() {
  const { user, announce } = useShop();
  const [q, setQuery] = useState(""),
    [status, setStatus] = useState(""),
    [trang, setPage] = useState(1);
  const [selected, setSelected] = useState(""),
    [editingStatus, setEditingStatus] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const list = useRemote<Page<Order>>(
    `/admin/don-hang?${new URLSearchParams({ q, trang: String(trang), ...(status ? { trangThai: status } : {}) })}`,
    5000,
  );
  const detail = useRemote<Order>(
    selected ? `/admin/don-hang/${selected}` : null,
    5000,
  );
  function openOrder(maDH: string, editStatus = false) {
    setError("");
    setEditingStatus(editStatus);
    setSelected(maDH);
  }
  async function move(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      detail.setData(
        await api<Order>(
          `/admin/don-hang/${selected}/trang-thai`,
          "PATCH",
          Object.fromEntries(new FormData(event.currentTarget)),
        ),
      );
      list.reload();
      if (editingStatus) setSelected("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const selectedOrder = detail.data?.MaDH === selected ? detail.data : null;
  const current = selectedOrder
    ? ORDER.findIndex((state) => state === selectedOrder.TrangThai)
    : -1;
  const waitingPayment =
    selectedOrder && orderStatus(selectedOrder) === ORDER_WAITING_PAYMENT;
  const canConfirmPayment =
    user?.VaiTro === ROLE.admin &&
    selectedOrder?.vietQrThuCong &&
    selectedOrder.TrangThai === ORDER[0] &&
    selectedOrder.thanhtoan[0]?.TrangThai === PAYMENT.unpaid;
  async function confirmPayment() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const order = await api<Order>(
        `/admin/don-hang/${selected}/xac-nhan-thanh-toan`,
        "POST",
      );
      detail.setData(order);
      list.reload();
      announce(M.VIETQR_XAC_NHAN_THANH_CONG);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Title>Quản lý đơn hàng</Title>
      <div className="admin-filters">
        <Field label="Mã đơn hoặc số điện thoại">
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </Field>
        <Field label="Trạng thái">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            {[ORDER_WAITING_PAYMENT, ...ORDER].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>
      {list.busy && <Busy />}
      {list.error && <Notice error>{list.error}</Notice>}
      {list.data && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Tổng tiền</th>
                  <th>Thanh toán</th>
                  <th>Trạng thái</th>
                  <th>Ngày đặt</th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((o) => (
                  <tr key={o.MaDH}>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => openOrder(o.MaDH)}
                      >
                        {o.MaDH}
                      </button>
                    </td>
                    <td>{o.HoTenNhan}</td>
                    <td>{formatVND(o.TongThanhToan)}</td>
                    <td>{o.thanhtoan[0]?.TrangThai}</td>
                    <td>
                      <div className="admin-order-state">
                        <span className="pill">{orderStatus(o)}</span>
                        {ORDER.slice(0, 4).some(
                          (state) => state === o.TrangThai,
                        ) && (
                          <button
                            type="button"
                            className="text-button"
                            aria-label={`Cập nhật trạng thái đơn ${o.MaDH}`}
                            onClick={() => openOrder(o.MaDH, true)}
                          >
                            Cập nhật trạng thái
                          </button>
                        )}
                      </div>
                    </td>
                    <td>{formatDate(o.NgayDat, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.data.data.length && <p>Không có đơn hàng phù hợp.</p>}
          </div>
          <Paging current={trang} total={list.data.soTrang} change={setPage} />
        </>
      )}
      {selected && (
        <Modal
          title={
            editingStatus
              ? `Cập nhật trạng thái đơn ${selected}`
              : "Chi tiết đơn hàng"
          }
          close={() => {
            if (!busy) setSelected("");
          }}
          wide={!editingStatus}
        >
          {detail.error ? (
            <Notice error>{detail.error}</Notice>
          ) : !selectedOrder ? (
            <Busy />
          ) : editingStatus ? (
            <p>
              Trạng thái hiện tại: <strong>{orderStatus(selectedOrder)}</strong>
            </p>
          ) : (
            <OrderDetails order={selectedOrder} />
          )}
          {canConfirmPayment && (
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => void confirmPayment()}
            >
              {M.VIETQR_XAC_NHAN}
            </button>
          )}
          {!editingStatus && current >= 1 && current <= 4 && (
            <a
              className="outline"
              href={`/api/admin/don-hang/${selected}/hoa-don`}
            >
              In hóa đơn
            </a>
          )}
          {current >= 0 && current < 4 && (
            <form
              className="stack"
              onSubmit={move}
              key={waitingPayment ? ORDER_WAITING_PAYMENT : current}
            >
              {waitingPayment && (
                <p className="muted">{M.DON_CAN_THANH_TOAN}</p>
              )}
              <Field label="Trạng thái tiếp theo">
                <select
                  name="trangThai"
                  required
                  defaultValue={waitingPayment ? "" : ORDER[current + 1]}
                >
                  {waitingPayment ? (
                    <option value="" disabled>
                      Chọn thao tác
                    </option>
                  ) : (
                    <option>{ORDER[current + 1]}</option>
                  )}
                  <option>{ORDER[5]}</option>
                </select>
              </Field>
              <Field label="Ghi chú xử lý">
                <input name="ghiChu" maxLength={255} />
              </Field>
              <button className="primary" disabled={busy}>
                Lưu trạng thái
              </button>
            </form>
          )}
          {error && <Notice error>{error}</Notice>}
        </Modal>
      )}
    </>
  );
}
function Categories() {
  const resource = useRemote<Category[]>("/admin/danh-muc");
  const [edit, setEdit] = useState<Partial<Category> | null>(null),
    [remove, setRemove] = useState<Category | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { announce } = useShop();
  async function update(
    method: string,
    p?: Category,
    draft?: Partial<Category>,
  ) {
    setError("");
    setBusy(true);
    try {
      const d = draft ?? p;
      await api(
        `/admin/danh-muc${d?.MaDM ? "/" + d.MaDM : ""}`,
        method,
        method === "DELETE"
          ? undefined
          : {
              TenDM: d?.TenDM,
              MaDMCha: d?.MaDMCha ?? null,
              ThuTuHienThi: d?.ThuTuHienThi ?? 0,
              MoTa: d?.MoTa ?? "",
            },
      );
      resource.reload();
      setEdit(null);
      setRemove(null);
      announce("Đã cập nhật danh mục.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const list = resource.data ?? [];
  function tree(
    parent: number | null,
    level = 0,
  ): { item: Category; level: number }[] {
    if (level > 8) return [];
    return list
      .filter((i) => i.MaDMCha === parent)
      .flatMap((item) => [{ item, level }, ...tree(item.MaDM, level + 1)]);
  }
  async function reorder(item: Category, direction: number) {
    const peers = list.filter((c) => c.MaDMCha === item.MaDMCha),
      other = peers[peers.findIndex((c) => c.MaDM === item.MaDM) + direction];
    if (!other) return;
    const newRank =
      other.ThuTuHienThi === item.ThuTuHienThi
        ? Math.max(0, other.ThuTuHienThi + direction)
        : other.ThuTuHienThi;
    setBusy(true);
    setError("");
    try {
      await Promise.all(
        [
          [item, newRank],
          [other, item.ThuTuHienThi],
        ].map(([row, rank]) => {
          const c = row as Category;
          return api(`/admin/danh-muc/${c.MaDM}`, "PUT", {
            TenDM: c.TenDM,
            MaDMCha: c.MaDMCha,
            ThuTuHienThi: rank,
            MoTa: c.MoTa ?? "",
          });
        }),
      );
      resource.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="admin-toolbar">
        <Title>Quản lý danh mục</Title>
        <button
          className="primary"
          onClick={() => {
            setError("");
            setEdit({
              TenDM: "",
              MaDMCha: null,
              ThuTuHienThi: list.length + 1,
              MoTa: "",
            });
          }}
        >
          <Plus size={17} /> Thêm danh mục
        </button>
      </div>
      {resource.busy && <Busy />}
      {(resource.error || (error && !edit && !remove)) && (
        <Notice error>{resource.error || error}</Notice>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tên danh mục</th>
              <th>Sản phẩm</th>
              <th>Thứ tự</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {tree(null).map(({ item, level }) => (
              <tr key={item.MaDM}>
                <td>
                  <span style={{ paddingInlineStart: level * 18 }}>
                    {level ? "↳ " : ""}
                    {item.TenDM}
                  </span>
                </td>
                <td>{item._count?.sanpham ?? 0}</td>
                <td>{item.ThuTuHienThi}</td>
                <td>
                  <div className="actions">
                    <button
                      className="icon"
                      aria-label="Đưa danh mục lên"
                      disabled={busy}
                      onClick={() => void reorder(item, -1)}
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      className="icon"
                      aria-label="Đưa danh mục xuống"
                      disabled={busy}
                      onClick={() => void reorder(item, 1)}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      className="outline"
                      onClick={() => {
                        setError("");
                        setEdit({ ...item });
                      }}
                    >
                      Sửa
                    </button>
                    <button
                      className="danger-text"
                      onClick={() => {
                        setError("");
                        setRemove(item);
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal
          title={edit.MaDM ? "Sửa danh mục" : "Thêm danh mục"}
          close={() => {
            if (!busy) setEdit(null);
          }}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              void update(edit.MaDM ? "PUT" : "POST", undefined, edit);
            }}
          >
            <Field label="Tên danh mục">
              <input
                value={edit.TenDM}
                required
                maxLength={100}
                onChange={(e) => setEdit({ ...edit, TenDM: e.target.value })}
              />
            </Field>
            <Field label="Danh mục cha">
              <select
                value={edit.MaDMCha ?? ""}
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    MaDMCha: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">Danh mục gốc</option>
                {list
                  .filter((c) => c.MaDM !== edit.MaDM)
                  .map((c) => (
                    <option key={c.MaDM} value={c.MaDM}>
                      {c.TenDM}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Thứ tự hiển thị">
              <input
                type="number"
                min={0}
                value={edit.ThuTuHienThi}
                onChange={(e) =>
                  setEdit({ ...edit, ThuTuHienThi: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="Mô tả">
              <textarea
                value={edit.MoTa ?? ""}
                maxLength={255}
                onChange={(e) => setEdit({ ...edit, MoTa: e.target.value })}
              />
            </Field>
            {error && <Notice error>{error}</Notice>}
            <button className="primary" disabled={busy}>
              Lưu
            </button>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal
          title="Xác nhận xóa danh mục"
          close={() => {
            if (!busy) setRemove(null);
          }}
        >
          <p>{remove.TenDM}</p>
          {error && <Notice error>{error}</Notice>}
          <div className="actions">
            <button
              className="primary"
              disabled={busy}
              onClick={() => void update("DELETE", remove)}
            >
              Xác nhận
            </button>
            <button className="outline" onClick={() => setRemove(null)}>
              Hủy
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Customers() {
  const [query, setQuery] = useState(""),
    [trang, setPage] = useState(1),
    [selected, setSelected] = useState<User | null>(null),
    [confirm, setConfirm] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const list = useRemote<Page<User>>(
    `/admin/khach-hang?${new URLSearchParams({ q: query, trang: String(trang) })}`,
  );
  const details = useRemote<User & { donhang_donhang_MaTKTotaikhoan: Order[] }>(
    selected ? `/admin/khach-hang/${selected.MaTK}` : null,
  );
  const { announce } = useShop();
  async function toggle() {
    if (!selected) return;
    setBusy(true);
    setError("");
    const status =
      selected.TrangThai === ACCOUNT.active ? ACCOUNT.blocked : ACCOUNT.active;
    try {
      await api(`/admin/khach-hang/${selected.MaTK}`, "PATCH", {
        TrangThai: status,
      });
      setSelected({ ...selected, TrangThai: status });
      list.reload();
      setConfirm(false);
      announce("Đã cập nhật trạng thái tài khoản.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Title>Quản lý khách hàng</Title>
      <div className="admin-filters">
        <Field label="Tên, email hoặc số điện thoại">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </Field>
      </div>
      {list.busy && <Busy />}
      {list.error && <Notice error>{list.error}</Notice>}
      {list.data && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>Điện thoại</th>
                  <th>Ngày đăng ký</th>
                  <th>Tổng chi</th>
                  <th>Nhóm</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((u) => (
                  <tr key={u.MaTK}>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => {
                          setConfirm(false);
                          setError("");
                          setSelected(u);
                        }}
                      >
                        {u.HoTen}
                      </button>
                    </td>
                    <td>{u.Email}</td>
                    <td>{u.SoDienThoai}</td>
                    <td>{u.NgayTao && formatDate(u.NgayTao)}</td>
                    <td>{formatVND(u.TongChiTieu ?? 0)}</td>
                    <td>{u.NhomKhachHang}</td>
                    <td>
                      <span className="pill">{u.TrangThai}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.data.data.length && <p>Không có khách hàng phù hợp.</p>}
          </div>
          <Paging current={trang} total={list.data.soTrang} change={setPage} />
        </>
      )}
      {selected && (
        <Modal
          title={selected.HoTen}
          close={() => {
            if (!busy) setSelected(null);
          }}
          wide
        >
          <p>
            {selected.Email} · {selected.TrangThai}
          </p>
          <h3>Lịch sử giao dịch</h3>
          {details.busy ? (
            <Busy />
          ) : details.error ? (
            <Notice error>{details.error}</Notice>
          ) : details.data?.donhang_donhang_MaTKTotaikhoan.length ? (
            details.data.donhang_donhang_MaTKTotaikhoan.map((o) => (
              <div className="sum-row" key={o.MaDH}>
                <span>
                  {o.MaDH} · {o.TrangThai}
                </span>
                <strong>{formatVND(o.TongThanhToan)}</strong>
              </div>
            ))
          ) : (
            <p>Chưa có đơn hàng.</p>
          )}
          {error && <Notice error>{error}</Notice>}
          {confirm ? (
            <div className="actions">
              <button
                className="primary"
                disabled={busy}
                onClick={() => void toggle()}
              >
                Xác nhận
              </button>
              <button className="outline" onClick={() => setConfirm(false)}>
                Hủy
              </button>
            </div>
          ) : (
            <button className="outline" onClick={() => setConfirm(true)}>
              {selected.TrangThai === ACCOUNT.active
                ? "Khóa tài khoản"
                : "Mở khóa"}
            </button>
          )}
        </Modal>
      )}
    </>
  );
}

type Report = {
  revenue: number;
  total: number;
  chat: number;
  visual: number;
  statuses: { status: string; count: number }[];
  top: { name: string; count: number }[];
};
function Dashboard() {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [from, setFrom] = useState(
      new Date(+new Date(today) - 6 * 86400_000).toISOString().slice(0, 10),
    ),
    [to, setTo] = useState(today);
  const query = new URLSearchParams({ tu: from, den: to });
  const resource = useRemote<Report>(
    from && to ? `/admin/dashboard?${query}` : null,
    5000,
  );
  function range(v: string) {
    setTo(today);
    setFrom(
      v === "today"
        ? today
        : v === "month"
          ? today.slice(0, 7) + "-01"
          : new Date(+new Date(today) - 6 * 86400_000)
              .toISOString()
              .slice(0, 10),
    );
  }
  const r = resource.data;
  return (
    <>
      <div className="admin-toolbar">
        <Title>Tổng quan kinh doanh</Title>
        <div className="actions">
          <a
            className="outline"
            href={`/api/admin/dashboard/xuat?${query}&format=xlsx`}
          >
            Xuất Excel
          </a>
          <a
            className="outline"
            href={`/api/admin/dashboard/xuat?${query}&format=pdf`}
          >
            Xuất PDF
          </a>
        </div>
      </div>
      <div className="admin-filters">
        <Field label="Khoảng thời gian">
          <select onChange={(e) => range(e.target.value)} defaultValue="week">
            <option value="today">Hôm nay</option>
            <option value="week">7 ngày</option>
            <option value="month">Tháng này</option>
            <option value="custom">Tùy chọn</option>
          </select>
        </Field>
        <Field label="Từ ngày">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Đến ngày">
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </div>
      {resource.busy && <Busy />}
      {resource.error && <Notice error>{resource.error}</Notice>}
      {r && (
        <>
          <div className="metric-grid">
            {[
              ["Doanh thu đơn hoàn thành", formatVND(r.revenue)],
              ["Tổng đơn", r.total],
              ["Tin nhắn chatbot", r.chat],
              ["Tìm kiếm bằng ảnh", r.visual],
            ].map(([label, value]) => (
              <div className="panel metric" key={label}>
                <BarChart3 size={19} />
                <p>{label}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {!r.total && !r.chat && !r.visual && (
            <Notice>{M.THONG_KE_KHONG_DU_LIEU}</Notice>
          )}
          <div className="two-col">
            <div className="panel">
              <h2>Đơn hàng theo trạng thái</h2>
              {r.statuses.map((s) => (
                <div className="report-row" key={s.status}>
                  <span>{s.status}</span>
                  <progress max={Math.max(1, r.total)} value={s.count} />
                  <strong>{s.count}</strong>
                </div>
              ))}
            </div>
            <div className="panel">
              <h2>Sản phẩm bán chạy</h2>
              {r.top.length ? (
                r.top.map((p) => (
                  <div className="sum-row" key={p.name}>
                    <span>{p.name}</span>
                    <strong>{p.count}</strong>
                  </div>
                ))
              ) : (
                <p>Chưa có đơn hàng trong khoảng thời gian này.</p>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
function StaffChat() {
  const [list, setList] = useState<Conversation[]>([]),
    [messages, setMessages] = useState<ChatMessage[]>([]),
    [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [draft, setDraft] = useState(""),
    [busy, setBusy] = useState(false);
  const row = list.find((item) => item.MaHoiThoai === selected);
  useEffect(() => {
    let active = true;
    const load = () => {
      void api("/admin/hoi-thoai/heartbeat", "POST", {}).catch(() => undefined);
      void api<Conversation[]>("/admin/hoi-thoai")
        .then((rows) => {
          if (active) setList(rows);
        })
        .catch((e) => {
          if (active) setError(errorText(e));
        });
    };
    load();
    const polling = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(polling);
    };
  }, []);
  useEffect(() => {
    if (!selected) {
      setMessages([]);
      return;
    }
    let active = true;
    const load = () => {
      void api<ChatMessage[]>(`/admin/hoi-thoai/${selected}/tin-nhan`)
        .then((rows) => {
          if (active) setMessages(rows);
        })
        .catch((e) => {
          if (active) setError(errorText(e));
        });
    };
    load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selected]);
  async function update(action: "reply" | "open" | "close") {
    setBusy(true);
    setError("");
    try {
      await api(`/admin/hoi-thoai/${selected}/tin-nhan`, "POST", {
        action,
        noiDung: action === "reply" ? draft : undefined,
      });
      if (action === "reply") setDraft("");
      setMessages(
        await api<ChatMessage[]>(`/admin/hoi-thoai/${selected}/tin-nhan`),
      );
      setList(await api<Conversation[]>("/admin/hoi-thoai"));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Title>Hội thoại khách hàng</Title>
      {error && <Notice error>{error}</Notice>}
      <div className="staff-chat">
        <div className="panel staff-list">
          {list.length ? (
            list.map((c) => (
              <button
                key={c.MaHoiThoai}
                className={selected === c.MaHoiThoai ? "selected" : ""}
                onClick={() => {
                  setSelected(c.MaHoiThoai);
                  setDraft("");
                }}
              >
                <strong>{c.TieuDe ?? "Hội thoại khách hàng"}</strong>
                <small>{c.TrangThai}</small>
              </button>
            ))
          ) : (
            <p>Chưa có hội thoại chờ hỗ trợ.</p>
          )}
        </div>
        <div className="panel stack">
          {row ? (
            <>
              <div className="actions">
                <span className="pill">{row.TrangThai}</span>
                {row.TrangThai === CHAT.waiting && (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => void update("open")}
                  >
                    Nhận hội thoại
                  </button>
                )}
                {row.TrangThai !== CHAT.closed && (
                  <button
                    className="outline"
                    disabled={busy}
                    onClick={() => void update("close")}
                  >
                    Đóng hội thoại
                  </button>
                )}
              </div>
              <div className="staff-thread">
                {messages.map((m) => (
                  <div className="bubble bot" key={m.id}>
                    <strong>{m.sender}</strong>
                    <p>{m.text}</p>
                  </div>
                ))}
              </div>
              {row.TrangThai !== CHAT.closed && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void update("reply");
                  }}
                >
                  <Field label="Tin nhắn phản hồi">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      maxLength={1000}
                      rows={3}
                    />
                  </Field>
                  <button className="primary" disabled={!draft.trim() || busy}>
                    Gửi phản hồi
                  </button>
                </form>
              )}
            </>
          ) : (
            <p>Chọn cuộc trò chuyện để xem lịch sử.</p>
          )}
        </div>
      </div>
    </>
  );
}
