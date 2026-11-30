import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { M, ROLE } from "@vnwatch/shared";
import { ApiError, api, errorText } from "./api";
import { Modal, Notice } from "./components";
import type { CartLine, CartView, User } from "./types";

const key = "vnwatch_cart_v1";
export const OAUTH_PURCHASE_KEY = "vnwatch.oauth-purchase";
const empty: CartView = { items: [], soLuong: 0, tamTinh: 0 };
export type PurchaseIntent = {
  maSP: string;
  soLuong: number;
  destination: "/gio-hang" | "/dat-hang";
  backTo: string;
};
function purchaseDestination(intent: PurchaseIntent) {
  return intent.destination === "/dat-hang"
    ? `/dat-hang?${new URLSearchParams({ maSP: intent.maSP, soLuong: String(intent.soLuong) })}`
    : intent.destination;
}
function tempCart(): CartLine[] {
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? "null");
    return p?.version === 1 && Array.isArray(p.items)
      ? p.items
          .filter(
            (r: CartLine) =>
              typeof r.maSP === "string" &&
              Number.isInteger(r.soLuong) &&
              r.soLuong > 0 &&
              r.soLuong <= 999,
          )
          .slice(0, 50)
      : [];
  } catch {
    return [];
  }
}
interface Shop {
  user: User | null;
  ready: boolean;
  cart: CartView;
  cartBusy: boolean;
  cartError: string;
  toast: string;
  change: (
    maSP: string,
    amount: number,
    mode: "add" | "set" | "remove",
    onError?: (message: string) => void,
  ) => Promise<CartView | false>;
  purchase: (
    maSP: string,
    amount: number,
    destination: PurchaseIntent["destination"],
    stayOnPage?: boolean,
    onError?: (message: string) => void,
  ) => Promise<void>;
  refresh: () => Promise<void>;
  signedIn: (
    user: User,
    destination: string,
    purchase?: PurchaseIntent,
  ) => Promise<void>;
  signOut: () => Promise<void>;
  replaceUser: (u: User) => void;
  announce: (s: string) => void;
}
const Context = createContext<Shop | null>(null);
export function useShop() {
  const value = useContext(Context);
  if (!value) throw new Error("Shop context missing");
  return value;
}
export function ShopProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<CartView>(empty);
  const [toast, setToast] = useState("");
  const [cartBusy, setCartBusy] = useState(false);
  const [cartError, setCartError] = useState("");
  const [sync, setSync] = useState<{
    user: User;
    destination: string;
    purchase?: PurchaseIntent;
    rows: CartLine[];
  } | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    void api<User | null>("/auth/me", "GET", undefined, {
      signal: abort.signal,
    })
      .then(async (row) => {
        if (abort.signal.aborted) return;
        if (row && location.pathname === "/") {
          let purchase: PurchaseIntent | undefined;
          try {
            const saved = sessionStorage.getItem(OAUTH_PURCHASE_KEY);
            sessionStorage.removeItem(OAUTH_PURCHASE_KEY);
            if (saved) purchase = JSON.parse(saved);
          } catch {
            // Continue signing in when browser storage is unavailable.
          }
          if (purchase) {
            await signedIn(row, purchase.destination, purchase);
            return;
          }
        }
        setUser(row);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!abort.signal.aborted) setReady(true);
      });
    return () => abort.abort();
  }, []);
  async function refresh() {
    try {
      setCartError("");
      setCart(user ? await api<CartView>("/gio-hang") : empty);
    } catch (e) {
      setCartError(errorText(e));
    }
  }
  useEffect(() => {
    if (ready) void refresh();
  }, [user?.MaTK, ready]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4700);
    return () => clearTimeout(timer);
  }, [toast]);
  function loginForCart(purchase?: PurchaseIntent) {
    const destination =
      purchase?.destination ??
      location.pathname + location.search + location.hash;
    setToast(M.GIO_CAN_DANG_NHAP);
    navigate(`/dang-nhap?redirect=${encodeURIComponent(destination)}`, {
      state: purchase ? { purchase } : undefined,
    });
  }
  async function change(
    maSP: string,
    amount: number,
    mode: "add" | "set" | "remove",
    onError?: (message: string) => void,
    purchase?: PurchaseIntent,
  ) {
    if (!ready || cartBusy) return false;
    if (!user) {
      loginForCart(purchase);
      return false;
    }
    setCartBusy(true);
    setCartError("");
    const before = cart;
    try {
      const line = cart.items.find((item) => item.maSP === maSP);
      if (line && mode !== "add") {
        const items =
          mode === "remove"
            ? cart.items.filter((i) => i.maSP !== maSP)
            : cart.items.map((i) =>
                i.maSP === maSP
                  ? { ...i, soLuong: amount, thanhTien: i.giaBan * amount }
                  : i,
              );
        setCart({
          items,
          soLuong: items.reduce((s, i) => s + i.soLuong, 0),
          tamTinh: items.reduce((s, i) => s + i.thanhTien, 0),
        });
      }
      const updated = await api<CartView>(
        mode === "add" ? "/gio-hang" : `/gio-hang/${maSP}`,
        mode === "add" ? "POST" : mode === "set" ? "PATCH" : "DELETE",
        mode === "remove" ? undefined : { maSP, soLuong: amount },
      );
      setCart(updated);
      return updated;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setUser(null);
        setCart(empty);
        loginForCart(purchase);
        return false;
      }
      const message = errorText(e);
      setCart(before);
      setCartError(message);
      onError?.(message);
      return false;
    } finally {
      setCartBusy(false);
    }
  }
  async function purchase(
    maSP: string,
    soLuong: number,
    destination: PurchaseIntent["destination"],
    stayOnPage = false,
    onError?: (message: string) => void,
  ) {
    const backTo = location.pathname + location.search + location.hash;
    const intent = { maSP, soLuong, destination, backTo };
    if (destination === "/dat-hang") {
      if (!ready || cartBusy) return;
      if (!user) {
        loginForCart(intent);
        return;
      }
      setCartBusy(true);
      setCartError("");
      setToast("");
      try {
        await api("/gio-hang/kiem-tra", "POST", { maSP, soLuong });
        navigate(purchaseDestination(intent), { state: { backTo } });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          setUser(null);
          setCart(empty);
          loginForCart(intent);
        } else {
          const message = errorText(e);
          setCartError(message);
          onError?.(message);
        }
      } finally {
        setCartBusy(false);
      }
      return;
    }
    if (!(await change(maSP, soLuong, "add", onError, intent))) return;
    setToast(M.GIO_THEM_THANH_CONG);
    if (!stayOnPage) navigate(destination, { state: { backTo } });
  }
  async function completeSignIn(
    row: User,
    destination: string,
    purchase?: PurchaseIntent,
  ) {
    if (purchase) {
      try {
        const { maSP, soLuong } = purchase;
        if (purchase.destination === "/dat-hang") {
          await api("/gio-hang/kiem-tra", "POST", { maSP, soLuong });
          setToast("");
          destination = purchaseDestination(purchase);
        } else {
          setCart(await api<CartView>("/gio-hang", "POST", { maSP, soLuong }));
          setToast(M.GIO_THEM_THANH_CONG);
        }
      } catch (error) {
        setToast(errorText(error));
        destination =
          purchase.destination === "/dat-hang"
            ? `/san-pham/${encodeURIComponent(purchase.maSP)}`
            : "/gio-hang";
      }
    }
    setUser(row);
    navigate(destination, {
      replace: true,
      state: { backTo: purchase?.backTo },
    });
  }
  async function signedIn(
    row: User,
    destination: string,
    purchase?: PurchaseIntent,
  ) {
    if (row.VaiTro === ROLE.admin) {
      await completeSignIn(row, "/admin");
      return;
    }
    const rows = tempCart();
    if (rows.length) setSync({ user: row, destination, purchase, rows });
    else await completeSignIn(row, destination, purchase);
  }
  async function finishSync(merge: boolean) {
    if (!sync) return;
    setCartBusy(true);
    setCartError("");
    try {
      if (merge) {
        const result = await api<CartView>("/gio-hang/dong-bo", "POST", {
          items: sync.rows,
        });
        setCart(result);
        setToast(
          result.warnings?.length
            ? result.warnings.join(" ")
            : "Đã đồng bộ giỏ hàng.",
        );
      }
      localStorage.removeItem(key);
      await completeSignIn(sync.user, sync.destination, sync.purchase);
      setSync(null);
    } catch (e) {
      setCartError(errorText(e));
    } finally {
      setCartBusy(false);
    }
  }
  async function signOut() {
    await api("/auth/dang-xuat", "POST", {});
    setUser(null);
    setCart(empty);
    navigate("/");
  }
  const value: Shop = {
    user,
    ready,
    cart,
    cartBusy,
    cartError,
    toast,
    change,
    purchase,
    refresh,
    signedIn,
    signOut,
    replaceUser: setUser,
    announce: setToast,
  };
  return (
    <Context.Provider value={value}>
      {children}
      {sync && (
        <Modal
          title="Đồng bộ giỏ hàng"
          close={() => {
            if (!cartBusy) void finishSync(false);
          }}
        >
          <p>Bạn có muốn đồng bộ giỏ hàng tạm vào tài khoản?</p>
          {cartError && <Notice error>{cartError}</Notice>}
          <div className="actions">
            <button
              type="button"
              className="primary"
              disabled={cartBusy}
              onClick={() => void finishSync(true)}
            >
              Đồng bộ
            </button>
            <button
              type="button"
              className="outline"
              disabled={cartBusy}
              onClick={() => void finishSync(false)}
            >
              Không đồng bộ
            </button>
          </div>
        </Modal>
      )}
    </Context.Provider>
  );
}
