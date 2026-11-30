import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
} from "lucide-react";
import {
  formatDate,
  formatVND,
  M,
  METHODS,
  ORDER,
  orderStatus,
  PAYMENT,
  ROLE,
} from "@vnwatch/shared";
import { api, ApiError, errorText, useRemote } from "../api";
import { Busy, Field, Modal, Notice, PageHead } from "../components";
import { OAUTH_PURCHASE_KEY, useShop, type PurchaseIntent } from "../shop";
import type { CartView, FAQ, Order, PayInfo, User, Warranty } from "../types";

export function RequireAuth({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: string[];
}) {
  const { user, ready } = useShop();
  const location = useLocation();
  if (!ready)
    return (
      <section className="wrap page">
        <Busy />
      </section>
    );
  if (!user)
    return (
      <Navigate
        replace
        to={`/dang-nhap?redirect=${encodeURIComponent(location.pathname + location.search)}`}
      />
    );
  if (roles && !roles.includes(user.VaiTro))
    return (
      <section className="wrap page">
        <PageHead title="Không có quyền truy cập" />
        <Link className="outline" to="/">
          Về trang chủ
        </Link>
      </section>
    );
  return children;
}
function errorFields(error: unknown) {
  return error instanceof ApiError ? (error.errors ?? {}) : {};
}
function safeNext(next: string | null, role: string) {
  return next &&
    /^\/(?![\\/])[\w%?#/=&.\-]*$/.test(next) &&
    !next.startsWith("/dang-nhap")
    ? next
    : role !== ROLE.customer
      ? "/admin"
      : "/";
}
export function AuthForm({ registration = false }: { registration?: boolean }) {
  const { signedIn } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const purchase = (location.state as { purchase?: PurchaseIntent } | null)
    ?.purchase;
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [oauth, setOauth] = useState<"google" | "facebook" | null>(null);
  const providers = useRemote<Record<string, boolean>>(
    registration ? null : "/auth/oauth/config",
  );
  useEffect(() => {
    setNotice("");
    setErrors({});
  }, [registration]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setErrors({});
    const b = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (registration) {
        await api("/auth/dang-ky", "POST", b);
        navigate(
          `/dang-nhap?tao=1&redirect=${encodeURIComponent(params.get("redirect") ?? "/")}`,
          { state: location.state },
        );
      } else {
        const u = await api<User>("/auth/dang-nhap", "POST", b);
        await signedIn(u, safeNext(params.get("redirect"), u.VaiTro), purchase);
      }
    } catch (e) {
      setNotice(errorText(e));
      setErrors(errorFields(e));
    } finally {
      setBusy(false);
    }
  }
  async function mock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!oauth) return;
    setNotice("");
    setErrors({});
    setBusy(true);
    try {
      const u = await api<User>(
        `/auth/oauth/${oauth}/mock`,
        "POST",
        Object.fromEntries(new FormData(event.currentTarget)),
      );
      setOauth(null);
      await signedIn(u, safeNext(params.get("redirect"), u.VaiTro), purchase);
    } catch (e) {
      setNotice(errorText(e));
      setErrors(errorFields(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page auth-page">
      <PageHead title={registration ? "Tạo tài khoản" : "Đăng nhập"} />
      <div className="auth-layout">
        <form className="panel stack" onSubmit={submit} noValidate>
          {params.has("tao") && (
            <Notice>Đăng ký thành công. Bạn có thể đăng nhập.</Notice>
          )}
          {notice && !oauth && <Notice error>{notice}</Notice>}
          {registration && (
            <Field label="Họ và tên" error={errors.hoTen}>
              <input
                name="hoTen"
                autoComplete="name"
                required
                maxLength={100}
              />
            </Field>
          )}
          <Field label="Email" error={errors.email}>
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={100}
            />
          </Field>
          {registration && (
            <Field label="Số điện thoại" error={errors.soDienThoai}>
              <input
                name="soDienThoai"
                type="tel"
                autoComplete="tel"
                required
                maxLength={15}
              />
            </Field>
          )}
          <Field label="Mật khẩu" error={errors.matKhau}>
            <input
              name="matKhau"
              type="password"
              autoComplete={registration ? "new-password" : "current-password"}
              required
              maxLength={72}
            />
          </Field>
          {registration && (
            <Field label="Nhập lại mật khẩu" error={errors.nhapLai}>
              <input
                name="nhapLai"
                type="password"
                autoComplete="new-password"
                required
                maxLength={72}
              />
            </Field>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Đang xử lý…" : registration ? "Đăng ký" : "Đăng nhập"}
          </button>
          {!registration && (
            <div className="oauth-row">
              {(["google", "facebook"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className="outline"
                  onClick={() => {
                    if (providers.data?.[p]) {
                      try {
                        if (purchase)
                          sessionStorage.setItem(
                            OAUTH_PURCHASE_KEY,
                            JSON.stringify(purchase),
                          );
                        else sessionStorage.removeItem(OAUTH_PURCHASE_KEY);
                      } catch {
                        // OAuth can continue when browser storage is unavailable.
                      }
                      window.location.assign(`/api/auth/oauth/${p}/start`);
                    } else {
                      setOauth(p);
                      setErrors({});
                      setNotice("");
                    }
                  }}
                >
                  Tiếp tục với {p === "google" ? "Google" : "Facebook"}
                </button>
              ))}
            </div>
          )}
          <p className="form-footer">
            {registration ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
            <Link
              to={`${registration ? "/dang-nhap" : "/dang-ky"}?redirect=${encodeURIComponent(params.get("redirect") ?? "")}`}
              state={location.state}
            >
              {registration ? "Đăng nhập" : "Đăng ký ngay"}
            </Link>
          </p>
        </form>
        <div className="auth-art">
          <img src="/images/vnwatch-hero.webp" alt="" loading="lazy" />
          <div>
            <strong>VNWatch</strong>
            <p>Lưu giỏ hàng và theo dõi đơn hàng của bạn.</p>
          </div>
        </div>
      </div>
      {oauth && (
        <Modal
          title={`Xác thực ${oauth === "google" ? "Google" : "Facebook"} thử nghiệm`}
          close={() => {
            if (!busy) setOauth(null);
          }}
        >
          <p>
            Dùng thông tin thử nghiệm để mô phỏng nhận hồ sơ từ nhà cung cấp.
          </p>
          <form className="stack" onSubmit={mock}>
            <Field label="Họ tên" error={errors.hoTen}>
              <input name="hoTen" required />
            </Field>
            <Field label="Email" error={errors.email}>
              <input name="email" type="email" required />
            </Field>
            {notice && <Notice error>{notice}</Notice>}
            <button className="primary" disabled={busy}>
              Tiếp tục
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
export function AccountPage() {
  const { user, replaceUser, announce } = useShop();
  const [message, setMessage] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false);
  if (!user) return null;
  async function save(event: FormEvent<HTMLFormElement>, password = false) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage("");
    setErrors({});
    setBusy(true);
    try {
      const b = Object.fromEntries(new FormData(form));
      if (password) {
        await api("/auth/doi-mat-khau", "POST", b);
        form.reset();
        announce("Đã đổi mật khẩu.");
      } else {
        replaceUser(await api<User>("/auth/me", "PATCH", b));
        announce("Đã lưu thông tin tài khoản.");
      }
    } catch (e) {
      setMessage(errorText(e));
      setErrors(errorFields(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page">
      <PageHead title="Tài khoản của tôi" description={user.Email}>
        <Link className="outline" to="/tai-khoan/don-hang">
          Đơn hàng của tôi
        </Link>
      </PageHead>
      {message && <Notice error>{message}</Notice>}
      <div className="two-col">
        <form className="panel stack" onSubmit={(e) => void save(e)}>
          <h2>Thông tin giao hàng</h2>
          <Field label="Họ tên" error={errors.hoTen}>
            <input name="hoTen" defaultValue={user.HoTen} required />
          </Field>
          <Field label="Số điện thoại" error={errors.soDienThoai}>
            <input
              name="soDienThoai"
              defaultValue={user.SoDienThoai ?? ""}
              type="tel"
              required
            />
          </Field>
          <Field label="Địa chỉ mặc định" error={errors.diaChi}>
            <textarea
              name="diaChi"
              rows={3}
              defaultValue={user.DiaChiMacDinh ?? ""}
            />
          </Field>
          <button className="primary" disabled={busy}>
            Lưu thay đổi
          </button>
        </form>
        <form className="panel stack" onSubmit={(e) => void save(e, true)}>
          <h2>Đổi mật khẩu</h2>
          <Field label="Mật khẩu hiện tại" error={errors.matKhauCu}>
            <input
              name="matKhauCu"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>
          <Field label="Mật khẩu mới" error={errors.matKhauMoi}>
            <input
              name="matKhauMoi"
              type="password"
              autoComplete="new-password"
              required
            />
          </Field>
          <button className="outline" disabled={busy}>
            Đổi mật khẩu
          </button>
        </form>
      </div>
    </section>
  );
}

function Quantity({
  current,
  disabled,
  change,
}: {
  current: number;
  disabled: boolean;
  change: (n: number) => void;
}) {
  const [value, setValue] = useState(String(current));
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => setValue(String(current)), [current]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label="Giảm số lượng"
        disabled={disabled || current <= 1}
        onClick={() => change(current - 1)}
      >
        <Minus size={16} />
      </button>
      <input
        type="number"
        min={1}
        max={999}
        aria-label="Số lượng trong giỏ"
        disabled={disabled}
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          clearTimeout(timer.current);
          const n = Number(next);
          if (Number.isInteger(n) && n >= 1 && n <= 999 && n !== current)
            timer.current = setTimeout(() => change(n), 320);
        }}
        onBlur={() => {
          if (
            !Number.isInteger(Number(value)) ||
            Number(value) < 1 ||
            Number(value) > 999
          )
            setValue(String(current));
        }}
      />
      <button
        type="button"
        aria-label="Tăng số lượng"
        disabled={disabled}
        onClick={() => change(current + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
export function GioHangForm() {
  const { cart, cartError, cartBusy, change, user, ready, refresh } = useShop();
  const navigate = useNavigate();
  useEffect(() => {
    if (ready) void refresh();
  }, [ready]);
  return (
    <section className="wrap page">
      <PageHead
        title="Giỏ hàng"
        back="/tim-kiem"
        description={
          cart.soLuong ? `${cart.soLuong} sản phẩm đã chọn` : undefined
        }
      />
      {cartError && <Notice error>{cartError}</Notice>}
      {!ready ? (
        <Busy />
      ) : !cart.items.length ? (
        <div className="empty">
          <ShoppingBag size={35} />
          <h2>{M.GIO_TRONG}</h2>
          <Link className="primary" to="/tim-kiem">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="panel cart-list">
            {cart.items.map((item) => (
              <article className="cart-item" key={item.maSP}>
                <Link className="cart-thumb" to={`/san-pham/${item.maSP}`}>
                  {item.hinhAnh && (
                    <img src={item.hinhAnh} alt="" loading="lazy" />
                  )}
                </Link>
                <div>
                  <Link to={`/san-pham/${item.maSP}`}>
                    <strong>{item.tenSP}</strong>
                  </Link>
                  <p className="muted">{formatVND(item.giaBan)}</p>
                  {item.canhBao && (
                    <p className="field-error">{item.canhBao}</p>
                  )}
                  <Quantity
                    current={item.soLuong}
                    disabled={cartBusy}
                    change={(n) => void change(item.maSP, n, "set")}
                  />
                </div>
                <div className="cart-end">
                  <strong>{formatVND(item.thanhTien)}</strong>
                  <button
                    type="button"
                    className="text-button"
                    disabled={cartBusy}
                    onClick={() => void change(item.maSP, 0, "remove")}
                  >
                    Xóa
                  </button>
                </div>
              </article>
            ))}
            <Link className="text-button" to="/tim-kiem">
              Tiếp tục mua sắm
            </Link>
          </div>
          <aside className="panel order-summary">
            <h2>Tóm tắt đơn hàng</h2>
            <div className="sum-row">
              <span>Tạm tính</span>
              <strong>{formatVND(cart.tamTinh)}</strong>
            </div>
            <div className="sum-row">
              <span>Vận chuyển</span>
              <span>Miễn phí</span>
            </div>
            <button
              className="primary full"
              disabled={cartBusy || cart.items.some((i) => !i.hopLe)}
              onClick={() =>
                navigate(user ? "/dat-hang" : "/dang-nhap?redirect=/dat-hang")
              }
            >
              Đặt hàng
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}
type CheckoutInfo = {
  gioHang: CartView;
  taiKhoan: {
    HoTen: string;
    SoDienThoai: string | null;
    DiaChiMacDinh: string | null;
  };
};
export function DatHangForm() {
  const [params] = useSearchParams();
  const maDH = params.get("don");
  return maDH ? (
    <ChonLaiThanhToan key={maDH} maDH={maDH} />
  ) : (
    <TaoDonHang key={params.toString()} />
  );
}
function ChonLaiThanhToan({ maDH }: { maDH: string }) {
  const id = encodeURIComponent(maDH);
  const order = useRemote<Order>(`/don-hang/cua-toi/${id}`);
  const [method, setMethod] = useState<(typeof METHODS)[number]>("COD");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const current = order.data;
  const payment = current?.thanhtoan[0];
  const canChoose =
    current?.TrangThai === ORDER[0] &&
    !current.vietQrThuCong &&
    payment?.TrangThai === PAYMENT.unpaid &&
    payment.PhuongThuc !== "COD";
  async function choose(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/dat-hang/${id}/phuong-thuc`, "PATCH", { phuongThuc: method });
      navigate(
        `/dat-hang/${method === "COD" ? "thanh-cong" : "thanh-toan"}/${id}`,
        { replace: true },
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page narrow">
      <PageHead
        title="Đặt hàng"
        description="Chọn lại phương thức thanh toán"
        back="/tai-khoan/don-hang"
      />
      {order.busy && <Busy />}
      {(error || order.error) && <Notice error>{error || order.error}</Notice>}
      {current && (
        <div className="panel stack">
          <OrderDetails order={current} />
          {current.vietQrThuCong && <Notice>{M.VIETQR_CAN_LIEN_HE}</Notice>}
          {canChoose && (
            <form className="stack" onSubmit={choose}>
              <Field label="Phương thức thanh toán">
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as typeof method)}
                  disabled={busy}
                >
                  <option value="COD">Thanh toán khi nhận hàng</option>
                  <option value="VIETQR">{M.THANH_TOAN_VIETQR}</option>
                  <option value="VNPAY">VNPAY Sandbox</option>
                </select>
              </Field>
              <div className="actions">
                <button className="primary" disabled={busy}>
                  Xác nhận phương thức
                </button>
                <CancelOrder
                  order={current}
                  disabled={busy}
                  onCancelled={() =>
                    navigate(`/tai-khoan/don-hang/${id}`, { replace: true })
                  }
                />
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
function TaoDonHang() {
  const [params] = useSearchParams();
  const direct = params.has("maSP") || params.has("soLuong");
  const loaded = useRemote<CheckoutInfo>(
    "/dat-hang/thong-tin" +
      (direct
        ? `?${new URLSearchParams({
            maSP: params.get("maSP") ?? "",
            soLuong: params.get("soLuong") ?? "",
          })}`
        : ""),
  );
  const { refresh, user, change, cartBusy } = useShop();
  const navigate = useNavigate();
  const [method, setMethod] = useState("COD"),
    [coupon, setCoupon] = useState(""),
    [applied, setApplied] = useState(""),
    [discount, setDiscount] = useState(0);
  const [busy, setBusy] = useState(false),
    [couponBusy, setCouponBusy] = useState(false),
    [error, setError] = useState(""),
    [couponMessage, setCouponMessage] = useState(""),
    [couponError, setCouponError] = useState(false),
    [errors, setErrors] = useState<Record<string, string>>({});
  const quantityUpdating = useRef(false);
  const data = loaded.data;
  const directItem = direct ? data?.gioHang.items[0] : undefined;
  const muaNgay = directItem
    ? { maSP: directItem.maSP, soLuong: directItem.soLuong }
    : undefined;
  async function updateQuantity(
    maSP: string,
    current: number,
    input: HTMLInputElement,
  ) {
    const amount = input.valueAsNumber;
    if (
      !data ||
      busy ||
      couponBusy ||
      cartBusy ||
      quantityUpdating.current ||
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > 999 ||
      amount === current
    ) {
      input.value = String(current);
      return;
    }
    quantityUpdating.current = true;
    setError("");
    try {
      if (muaNgay) {
        const updated = await api<CheckoutInfo>(
          `/dat-hang/thong-tin?${new URLSearchParams({ maSP, soLuong: String(amount) })}`,
        );
        loaded.setData(updated);
      } else {
        const updated = await change(maSP, amount, "set", setError);
        if (!updated) {
          input.value = String(current);
          return;
        }
        loaded.setData({ ...data, gioHang: updated });
      }
      if (applied) {
        setApplied("");
        setDiscount(0);
        setCouponMessage(
          "Số lượng đã thay đổi. Vui lòng áp dụng lại mã giảm giá.",
        );
        setCouponError(false);
      }
    } catch (e) {
      input.value = String(current);
      setError(errorText(e));
    } finally {
      quantityUpdating.current = false;
    }
  }
  async function apDung() {
    if (cartBusy || quantityUpdating.current) return;
    setCouponMessage("");
    setCouponError(false);
    setCouponBusy(true);
    try {
      const result = await api<{ tienGiam: number }>(
        "/dat-hang/ma-giam-gia",
        "POST",
        { maCode: coupon, muaNgay },
      );
      setApplied(coupon.trim().toUpperCase());
      setDiscount(result.tienGiam);
      setCouponMessage("Đã áp dụng mã giảm giá.");
    } catch (e) {
      setApplied("");
      setDiscount(0);
      setCouponMessage(errorText(e));
      setCouponError(true);
    } finally {
      setCouponBusy(false);
    }
  }
  async function xacNhanDatHang(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || busy || cartBusy || quantityUpdating.current) return;
    setBusy(true);
    setError("");
    setErrors({});
    const b = {
      ...Object.fromEntries(new FormData(event.currentTarget)),
      maCode: applied || undefined,
      phuongThuc: method,
      tongDaXem: data.gioHang.tamTinh - discount,
      muaNgay,
    };
    const storedKey = `vnwatch.pending-order.${user?.MaTK}`,
      json = JSON.stringify(b);
    let key = crypto.randomUUID();
    try {
      const old = JSON.parse(sessionStorage.getItem(storedKey) ?? "null");
      if (old?.body === json && typeof old.key === "string") key = old.key;
      sessionStorage.setItem(storedKey, JSON.stringify({ key, body: json }));
    } catch {
      /* Browser storage can be disabled. */
    }
    try {
      const order = await api<Order>("/dat-hang", "POST", b, {
        headers: { "Idempotency-Key": key },
      });
      sessionStorage.removeItem(storedKey);
      void refresh();
      navigate(
        `/dat-hang/${method === "COD" ? "thanh-cong" : "thanh-toan"}/${order.MaDH}`,
        { replace: true },
      );
    } catch (e) {
      if (e instanceof ApiError && e.status >= 400 && e.status < 500)
        sessionStorage.removeItem(storedKey);
      setError(errorText(e));
      setErrors(errorFields(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page">
      <PageHead
        title="Đặt hàng"
        back="/gio-hang"
        description="Kiểm tra thông tin nhận hàng và chọn phương thức thanh toán."
      />
      {loaded.busy && <Busy />}
      {loaded.error && <Notice error>{loaded.error}</Notice>}
      {data && !data.gioHang.items.length && (
        <div className="empty">
          <h2>{M.GIO_TRONG}</h2>
          <Link className="outline" to="/tim-kiem">
            Tiếp tục mua sắm
          </Link>
        </div>
      )}
      {data && data.gioHang.items.length > 0 && (
        <form className="checkout-grid" onSubmit={xacNhanDatHang} noValidate>
          <div className="panel stack">
            <h2>Thông tin nhận hàng</h2>
            <Field label="Họ tên người nhận" error={errors.hoTen}>
              <input
                name="hoTen"
                autoComplete="name"
                defaultValue={data.taiKhoan.HoTen}
                required
                maxLength={100}
              />
            </Field>
            <Field label="Số điện thoại" error={errors.soDienThoai}>
              <input
                name="soDienThoai"
                type="tel"
                autoComplete="tel"
                defaultValue={data.taiKhoan.SoDienThoai ?? ""}
                required
                maxLength={15}
              />
            </Field>
            <Field label="Địa chỉ giao hàng" error={errors.diaChi}>
              <textarea
                name="diaChi"
                autoComplete="street-address"
                defaultValue={data.taiKhoan.DiaChiMacDinh ?? ""}
                required
                rows={3}
                maxLength={255}
              />
            </Field>
            <Field label="Ghi chú đơn hàng">
              <textarea name="ghiChu" rows={2} maxLength={255} />
            </Field>
            <fieldset className="payments">
              <legend>Phương thức thanh toán</legend>
              {[
                ["COD", "Thanh toán khi nhận hàng"],
                ["VIETQR", M.THANH_TOAN_VIETQR],
                ["VNPAY", "VNPAY Sandbox"],
              ].map(([value, label]) => (
                <label
                  className={method === value ? "selected" : ""}
                  key={value}
                >
                  <input
                    type="radio"
                    name="method"
                    checked={method === value}
                    onChange={() => setMethod(value)}
                  />
                  {value === "COD" ? (
                    <Truck size={20} />
                  ) : (
                    <CreditCard size={20} />
                  )}{" "}
                  {label}
                </label>
              ))}
            </fieldset>
            <Link className="text-button" to="/gio-hang">
              Quay lại giỏ hàng
            </Link>
          </div>
          <aside className="panel order-summary stack">
            <h2>Đơn hàng của bạn</h2>
            {data.gioHang.items.map((i) => (
              <div className="checkout-line" key={i.maSP}>
                <div className="sum-row">
                  <span>{i.tenSP}</span>
                  <strong>{formatVND(i.thanhTien)}</strong>
                </div>
                <Field label={`Số lượng ${i.tenSP}`}>
                  <input
                    key={i.soLuong}
                    type="number"
                    min={1}
                    max={999}
                    defaultValue={i.soLuong}
                    disabled={busy || cartBusy || couponBusy}
                    onBlur={(event) =>
                      void updateQuantity(
                        i.maSP,
                        i.soLuong,
                        event.currentTarget,
                      )
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.blur();
                      }
                    }}
                  />
                </Field>
              </div>
            ))}
            <div className="sum-row">
              <span>Tạm tính</span>
              <span>{formatVND(data.gioHang.tamTinh)}</span>
            </div>
            <div className="coupon">
              <Field label="Mã giảm giá">
                <input
                  value={coupon}
                  onChange={(e) => {
                    setCoupon(e.target.value);
                    setDiscount(0);
                    setApplied("");
                    setCouponMessage("");
                  }}
                  placeholder="Nhập mã nếu có"
                  maxLength={30}
                />
              </Field>
              <button
                type="button"
                className="outline"
                onClick={() => void apDung()}
                disabled={busy || cartBusy || couponBusy || !coupon.trim()}
              >
                Áp dụng
              </button>
            </div>
            {couponMessage && (
              <Notice error={couponError}>{couponMessage}</Notice>
            )}
            <div className="sum-row">
              <span>Giảm giá</span>
              <span>{formatVND(discount)}</span>
            </div>
            <div className="sum-row">
              <span>Vận chuyển</span>
              <span>Miễn phí</span>
            </div>
            <div className="sum-row total">
              <span>Tổng thanh toán</span>
              <strong>{formatVND(data.gioHang.tamTinh - discount)}</strong>
            </div>
            {error && <Notice error>{error}</Notice>}
            <button
              className="primary full"
              disabled={
                busy ||
                cartBusy ||
                couponBusy ||
                data.gioHang.items.some((i) => !i.hopLe)
              }
            >
              {busy ? "Đang đặt hàng…" : "Xác nhận đặt hàng"}
            </button>
          </aside>
        </form>
      )}
    </section>
  );
}
function CancelOrder({
  order,
  paymentOnly = false,
  disabled = false,
  onCancelled,
}: {
  order: Order;
  paymentOnly?: boolean;
  disabled?: boolean;
  onCancelled: (order: Order) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { announce } = useShop();
  const label = paymentOnly ? "Hủy thanh toán" : "Hủy đơn hàng";
  const paid = order.thanhtoan[0]?.TrangThai === PAYMENT.paid;
  async function cancel() {
    setBusy(true);
    setError("");
    try {
      const updated = paymentOnly
        ? await api<Order>(`/dat-hang/${order.MaDH}/phuong-thuc`, "PATCH", {
            phuongThuc: null,
          })
        : await api<Order>(`/don-hang/cua-toi/${order.MaDH}/huy`, "POST");
      setOpen(false);
      announce(
        paymentOnly
          ? M.THANH_TOAN_DA_HUY
          : updated.thanhtoan[0]?.TrangThai === PAYMENT.refund
            ? M.DON_HOAN_TIEN_MO_PHONG
            : M.DON_HUY_THANH_CONG,
      );
      onCancelled(updated);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {order.TrangThai === ORDER[0] && order.vietQrThuCong && (
        <p className="muted small">{M.VIETQR_CAN_LIEN_HE}</p>
      )}
      {order.TrangThai === ORDER[0] && !order.vietQrThuCong && (
        <button
          type="button"
          className="outline"
          disabled={disabled}
          onClick={() => {
            setError("");
            setOpen(true);
          }}
        >
          {label}
        </button>
      )}
      {open && (
        <Modal
          title={label}
          close={() => {
            if (!busy) setOpen(false);
          }}
        >
          <p>
            {paymentOnly
              ? `Bạn có muốn hủy lần thanh toán này để chọn phương thức khác cho đơn ${order.MaDH}?`
              : `Bạn có xác nhận hủy đơn ${order.MaDH}?`}
          </p>
          {paid && (
            <p>
              Khoản thanh toán trực tuyến sẽ được hoàn theo chế độ thanh toán
              của VNWatch.
            </p>
          )}
          {error && <Notice error>{error}</Notice>}
          <div className="actions">
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => void cancel()}
            >
              Xác nhận hủy
            </button>
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Giữ đơn hàng
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function OrderDetails({
  order,
  privateView = false,
}: {
  order: Order;
  privateView?: boolean;
}) {
  const pay = order.thanhtoan[0];
  return (
    <div className="stack">
      <div className="order-meta">
        <strong>{order.MaDH}</strong>
        <span className="pill">{orderStatus(order)}</span>
        <span className="muted">{formatDate(order.NgayDat, true)}</span>
      </div>
      <div className="two-col order-data">
        <div>
          <h3>Nhận hàng</h3>
          <p>
            {order.HoTenNhan} · {order.SoDienThoaiNhan}
          </p>
          <p>{order.DiaChiNhan}</p>
        </div>
        <div>
          <h3>Thanh toán</h3>
          <p>
            {pay?.PhuongThuc ?? "–"} · {pay?.TrangThai ?? "–"}
          </p>
          <strong>{formatVND(order.TongThanhToan)}</strong>
          {order.vietQrThuCong &&
            pay?.TrangThai === PAYMENT.paid &&
            pay.MaGiaoDich?.startsWith("BANK:") && (
              <p>
                Mã giao dịch ngân hàng:{" "}
                {pay.MaGiaoDich.replace(/^BANK:\d{6}:/, "")}
              </p>
            )}
        </div>
      </div>
      {order.chitietdonhang && (
        <div className="order-lines">
          {order.chitietdonhang.map((line) => (
            <div className="sum-row" key={line.MaSP}>
              <span>
                {line.sanpham.TenSP} × {line.SoLuong}
              </span>
              <strong>{formatVND(line.ThanhTien)}</strong>
            </div>
          ))}
        </div>
      )}
      {order.lichsudonhang && (
        <div>
          <h3>Tiến độ xử lý</h3>
          <ol className="timeline">
            {order.lichsudonhang.map((event) => (
              <li key={event.MaLS}>
                <div>
                  <strong>{event.TrangThaiMoi}</strong>
                  <small>{formatDate(event.ThoiGian)}</small>
                </div>
                {event.GhiChu && <p>{event.GhiChu}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {privateView &&
        pay?.PhuongThuc !== "COD" &&
        pay?.TrangThai === PAYMENT.unpaid &&
        order.TrangThai !== ORDER[5] && (
          <Link className="primary" to={`/dat-hang/thanh-toan/${order.MaDH}`}>
            Thanh toán lại ngay
          </Link>
        )}
    </div>
  );
}
export function OrderList() {
  const { maDH } = useParams();
  const list = useRemote<Order[]>(maDH ? null : "/don-hang/cua-toi", 5000);
  const detail = useRemote<Order>(
    maDH ? `/don-hang/cua-toi/${maDH}` : null,
    5000,
  );
  return (
    <section className="wrap page">
      <PageHead
        title={maDH ? "Chi tiết đơn hàng" : "Đơn hàng của tôi"}
        back={maDH ? "/tai-khoan/don-hang" : "/tim-kiem"}
      />
      {list.busy || detail.busy ? <Busy /> : null}
      {(list.error || detail.error) && (
        <Notice error>{list.error || detail.error}</Notice>
      )}
      {detail.data && (
        <div className="panel">
          <OrderDetails order={detail.data} privateView />
          <CancelOrder order={detail.data} onCancelled={detail.setData} />
        </div>
      )}
      {list.data &&
        (list.data.length ? (
          <div className="order-list">
            {list.data.map((o) => (
              <div className="order-list-row" key={o.MaDH}>
                <Link to={`/tai-khoan/don-hang/${o.MaDH}`}>
                  <strong>{o.MaDH}</strong>
                  <span>{formatDate(o.NgayDat, true)}</span>
                  <span className="pill">{orderStatus(o)}</span>
                  <span>{formatVND(o.TongThanhToan)}</span>
                </Link>
                {o.TrangThai === ORDER[0] && (
                  <CancelOrder
                    order={o}
                    onCancelled={(updated) =>
                      list.setData(
                        (rows) =>
                          rows?.map((row) =>
                            row.MaDH === updated.MaDH ? updated : row,
                          ) ?? null,
                      )
                    }
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>Bạn chưa đặt đơn nào</h2>
            <Link className="outline" to="/tim-kiem">
              Xem sản phẩm
            </Link>
          </div>
        ))}
    </section>
  );
}
export function OrderSuccess() {
  const { maDH } = useParams();
  const order = useRemote<Order>(`/don-hang/cua-toi/${maDH}`, 5000);
  return (
    <section className="wrap page narrow">
      <PageHead title={M.DAT_HANG_THANH_CONG} back="/gio-hang" />
      <div className="panel success">
        <CheckCircle2 size={48} />
        <h2>VNWatch đã nhận đơn {maDH}</h2>
        <p>
          Bạn có thể dùng mã đơn và số điện thoại nhận hàng để tra cứu tiến độ.
        </p>
      </div>
      {order.busy ? (
        <Busy />
      ) : order.error ? (
        <Notice error>{order.error}</Notice>
      ) : (
        order.data && (
          <div className="panel">
            <OrderDetails order={order.data} />
          </div>
        )
      )}
      <div className="actions">
        <Link className="primary" to="/tim-kiem">
          Tiếp tục mua sắm
        </Link>
        <Link className="outline" to="/tai-khoan/don-hang">
          Đơn hàng của tôi
        </Link>
      </div>
    </section>
  );
}
export function PaymentPage() {
  const { maDH } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const order = useRemote<Order>(`/don-hang/cua-toi/${maDH}`, 3000);
  const load = useRemote<{ order: Order; payment: PayInfo | null }>(
    `/dat-hang/${maDH}/thanh-toan`,
  );
  const payment = load.data?.payment;
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [failed, setFailed] = useState(params.get("ketQua") === "that-bai");
  const current = order.data ?? load.data?.order;
  const paid = current?.thanhtoan[0]?.TrangThai === PAYMENT.paid;
  useEffect(() => {
    if (paid) navigate(`/dat-hang/thanh-cong/${maDH}`, { replace: true });
  }, [paid, maDH, navigate]);
  async function simulate() {
    if (!payment) return;
    setBusy(true);
    setError("");
    try {
      await api(`/mock-vietqr/${maDH}`, "POST", {
        ref: payment.ref,
        success: true,
      });
      navigate(`/dat-hang/thanh-cong/${maDH}`, { replace: true });
    } catch (e) {
      setError(errorText(e));
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page narrow">
      <PageHead
        title="Thanh toán đơn hàng"
        description={maDH}
        back="/gio-hang"
      />
      {(order.busy || load.busy) && !current && <Busy />}
      {(error || load.error || order.error || failed) && (
        <Notice error>
          {error ||
            load.error ||
            order.error ||
            "Giao dịch chưa hoàn tất. Đơn vẫn đang chờ thanh toán."}
        </Notice>
      )}
      {current && (
        <div className="panel stack payment-panel">
          <p className="pay-amount">
            <span>Tổng thanh toán</span>
            <strong>{formatVND(current.TongThanhToan)}</strong>
          </p>
          <p className="pill">
            {current.TrangThai === ORDER[5]
              ? ORDER[5]
              : current.thanhtoan[0]?.TrangThai}
          </p>
          {paid ? (
            <Link className="primary" to={`/dat-hang/thanh-cong/${maDH}`}>
              Xem xác nhận đơn
            </Link>
          ) : (
            current.TrangThai !== ORDER[5] &&
            current.thanhtoan[0]?.PhuongThuc !== "COD" && (
              <>
                {payment && payment.method === "VIETQR" && (
                  <>
                    <img
                      className="qr"
                      src={payment.qr}
                      alt={M.THANH_TOAN_VIETQR}
                    />
                    {payment.manual ? (
                      <>
                        <div className="order-data">
                          <p>
                            Ngân hàng: <strong>{payment.bankName}</strong>
                          </p>
                          <p>
                            Chủ tài khoản:{" "}
                            <strong>{payment.accountName}</strong>
                          </p>
                          <p>
                            Số tài khoản:{" "}
                            <strong>{payment.accountNumber}</strong>
                          </p>
                          <p>
                            Nội dung chuyển khoản: <strong>{maDH}</strong>
                          </p>
                        </div>
                        <p className="muted">{M.VIETQR_HUONG_DAN}</p>
                      </>
                    ) : (
                      <>
                        <p className="muted">
                          Đây là giao dịch thử nghiệm. Nội dung chuyển khoản là
                          mã đơn {maDH}.
                        </p>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() => void simulate()}
                        >
                          Mô phỏng đã chuyển khoản
                        </button>
                      </>
                    )}
                  </>
                )}
                {payment &&
                  payment.method === "VNPAY" &&
                  payment.url &&
                  (payment.mock ? (
                    <Link className="primary" to={payment.url}>
                      Mở VNPAY Sandbox
                    </Link>
                  ) : (
                    <a className="primary" href={payment.url}>
                      Mở VNPAY Sandbox
                    </a>
                  ))}
                {!payment && !load.busy && !load.error && (
                  <Link className="outline" to={`/dat-hang?don=${maDH}`}>
                    Chọn phương thức thanh toán
                  </Link>
                )}
                {!busy &&
                  payment &&
                  !payment.manual &&
                  !current.vietQrThuCong && (
                    <CancelOrder
                      order={current}
                      paymentOnly
                      onCancelled={() =>
                        navigate(`/dat-hang?don=${maDH}`, { replace: true })
                      }
                    />
                  )}
              </>
            )
          )}
          <Link className="text-button" to="/tai-khoan/don-hang">
            Về đơn hàng của tôi
          </Link>
        </div>
      )}
    </section>
  );
}
export function VnpayReturn() {
  const [params] = useSearchParams();
  const result = useRemote<{ maDH: string; paid: boolean; success: boolean }>(
    `/thanh-toan/vnpay/tro-ve?${params}`,
  );
  if (result.data) {
    const { maDH, paid, success } = result.data;
    return (
      <Navigate
        replace
        to={`/dat-hang/${paid ? "thanh-cong" : "thanh-toan"}/${maDH}${success ? "" : "?ketQua=that-bai"}`}
      />
    );
  }
  return (
    <section className="wrap page narrow">
      <PageHead title="Kết quả thanh toán VNPAY" back="/gio-hang" />
      {result.busy ? (
        <Busy />
      ) : (
        result.error && <Notice error>{result.error}</Notice>
      )}
      <Link className="outline" to="/tai-khoan/don-hang">
        Về đơn hàng của tôi
      </Link>
    </section>
  );
}

export function MockVnpay() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(success: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ maDH: string; paid: boolean }>(
        "/mock-vnpay/ket-qua",
        "POST",
        { params: Object.fromEntries(params), success },
      );
      navigate(
        `/dat-hang/${result.paid ? "thanh-cong" : "thanh-toan"}/${result.maDH}${result.paid ? "" : "?ketQua=that-bai"}`,
        { replace: true },
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page narrow">
      <PageHead
        title="VNPAY Sandbox"
        description="Cổng thanh toán giả lập của VNWatch."
      />
      <div className="panel stack">
        <p className="pay-amount">
          <span>Số tiền thử nghiệm</span>
          <strong>
            {formatVND(Number(params.get("vnp_Amount") ?? 0) / 100)}
          </strong>
        </p>
        {error && <Notice error>{error}</Notice>}
        <div className="actions">
          <button
            className="primary"
            disabled={busy}
            onClick={() => void submit(true)}
          >
            Mô phỏng thanh toán thành công
          </button>
          <button
            className="outline"
            disabled={busy}
            onClick={() => void submit(false)}
          >
            Hủy giao dịch
          </button>
        </div>
      </div>
    </section>
  );
}
export function Lookup({ warranty = false }: { warranty?: boolean }) {
  const [data, setData] = useState<Order | Warranty[] | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({});
  useEffect(() => {
    setData(null);
    setError("");
    setFields({});
  }, [warranty]);
  async function find(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setFields({});
    setData(null);
    try {
      setData(
        await api<Order | Warranty[]>(
          `/tra-cuu/${warranty ? "bao-hanh" : "don-hang"}`,
          "POST",
          Object.fromEntries(new FormData(event.currentTarget)),
        ),
      );
    } catch (e) {
      setError(errorText(e));
      setFields(errorFields(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="wrap page narrow">
      <PageHead
        title={warranty ? "Tra cứu bảo hành" : "Tra cứu đơn hàng"}
        description="Nhập số điện thoại bạn đã dùng khi đặt hàng."
      />
      <form className="panel stack" onSubmit={find} noValidate>
        <Field
          label={warranty ? "Mã phiếu hoặc mã đơn" : "Mã đơn hàng"}
          error={fields[warranty ? "maPhieu" : "maDH"]}
        >
          <input
            name={warranty ? "maPhieu" : "maDH"}
            required
            maxLength={20}
            placeholder={
              warranty ? "Ví dụ: nhập mã phiếu" : "Ví dụ: DHSEED0001"
            }
          />
        </Field>
        <Field label="Số điện thoại nhận hàng" error={fields.soDienThoai}>
          <input
            name="soDienThoai"
            type="tel"
            autoComplete="tel"
            required
            maxLength={15}
          />
        </Field>
        {error && <Notice error>{error}</Notice>}
        <button className="primary" disabled={busy}>
          {busy ? "Đang tra cứu…" : "Tra cứu"}
        </button>
      </form>
      {data && (
        <div className="panel">
          {Array.isArray(data) ? (
            <div className="stack">
              {data.map((item) => (
                <article key={item.MaBH} className="warranty-item">
                  <strong>{item.sanpham.TenSP}</strong>
                  <span className="pill">{item.TrangThai}</span>
                  <p>
                    {item.MaPhieu} · {formatDate(item.NgayBatDau)} –{" "}
                    {formatDate(item.NgayHetHan)}
                  </p>
                  {item.GhiChu && <p>{item.GhiChu}</p>}
                </article>
              ))}
            </div>
          ) : (
            <OrderDetails order={data} />
          )}
        </div>
      )}
    </section>
  );
}
export function PolicyPage() {
  const location = useLocation();
  const policy = useRemote<FAQ[]>("/chinh-sach");
  const labels: Record<string, string> = {
    "/chinh-sach-doi-tra": "Chính sách đổi trả",
    "/chinh-sach-bao-hanh": "Chính sách bảo hành",
    "/bao-mat-thong-tin": "Bảo mật thông tin",
    "/lien-he": "Liên hệ VNWatch",
  };
  const items = policy.data?.filter((item) => item.path === location.pathname);
  return (
    <section className="wrap page narrow">
      <PageHead title={labels[location.pathname] ?? "Thông tin VNWatch"} />
      {policy.busy ? (
        <Busy />
      ) : policy.error ? (
        <Notice error>{policy.error}</Notice>
      ) : (
        <article className="panel stack">
          {items?.map((item) => (
            <div key={item.key}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </div>
          ))}
          {location.pathname === "/chinh-sach-bao-hanh" && (
            <Link className="outline" to="/tra-cuu-bao-hanh">
              Tra cứu bảo hành
            </Link>
          )}
        </article>
      )}
    </section>
  );
}
