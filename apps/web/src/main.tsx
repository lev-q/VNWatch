import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  Footer,
  Header,
  Home,
  Catalog,
  ChiTietSanPhamForm,
} from "./boundary/Storefront";
import {
  AccountPage,
  AuthForm,
  DatHangForm,
  GioHangForm,
  Lookup,
  MockVnpay,
  OrderList,
  OrderSuccess,
  PaymentPage,
  PolicyPage,
  RequireAuth,
  VnpayReturn,
} from "./boundary/Shopping";
import { Admin } from "./boundary/Admin";
import { ChatbotUI } from "./boundary/ChatbotUI";
import { BrandDirectory } from "./boundary/CatalogDirectory";
import { Journal } from "./boundary/Journal";
import { ComparePage, CompareProvider } from "./compare";
import { PageHead } from "./components";
import { ShopProvider, useShop } from "./shop";
import "./styles.css";

function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">
        Đến nội dung chính
      </a>
      <Header />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      <ChatbotUI />
    </>
  );
}
function Routed() {
  const { pathname, hash } = useLocation();
  const { toast, announce } = useShop();
  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() =>
        document.getElementById(hash.slice(1))?.scrollIntoView(),
      );
    } else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="tim-kiem" element={<Catalog />} />
          <Route path="danh-muc/:maDM" element={<Catalog />} />
          <Route path="thuong-hieu" element={<BrandDirectory />} />
          <Route path="thuong-hieu/:ten" element={<Catalog />} />
          <Route path="so-sanh" element={<ComparePage />} />
          <Route path="tin-tuc" element={<Journal />} />
          <Route path="tin-tuc/:slug" element={<Journal />} />
          <Route path="san-pham/:maSP" element={<ChiTietSanPhamForm />} />
          <Route path="dang-nhap" element={<AuthForm />} />
          <Route path="dang-ky" element={<AuthForm registration />} />
          <Route path="gio-hang" element={<GioHangForm />} />
          <Route
            path="dat-hang"
            element={
              <RequireAuth>
                <DatHangForm />
              </RequireAuth>
            }
          />
          <Route
            path="dat-hang/thanh-toan/:maDH"
            element={
              <RequireAuth>
                <PaymentPage />
              </RequireAuth>
            }
          />
          <Route
            path="dat-hang/thanh-cong/:maDH"
            element={
              <RequireAuth>
                <OrderSuccess />
              </RequireAuth>
            }
          />
          <Route
            path="dat-hang/vnpay-tro-ve"
            element={
              <RequireAuth>
                <VnpayReturn />
              </RequireAuth>
            }
          />
          <Route
            path="mock-vnpay"
            element={
              <RequireAuth>
                <MockVnpay />
              </RequireAuth>
            }
          />
          <Route
            path="tai-khoan"
            element={
              <RequireAuth>
                <AccountPage />
              </RequireAuth>
            }
          />
          <Route
            path="tai-khoan/don-hang"
            element={
              <RequireAuth>
                <OrderList />
              </RequireAuth>
            }
          />
          <Route
            path="tai-khoan/don-hang/:maDH"
            element={
              <RequireAuth>
                <OrderList />
              </RequireAuth>
            }
          />
          <Route path="tra-cuu-don-hang" element={<Lookup />} />
          <Route path="tra-cuu-bao-hanh" element={<Lookup warranty />} />
          {[
            "chinh-sach-doi-tra",
            "chinh-sach-bao-hanh",
            "bao-mat-thong-tin",
            "lien-he",
          ].map((path) => (
            <Route key={path} path={path} element={<PolicyPage />} />
          ))}
          <Route
            path="*"
            element={
              <section className="wrap page">
                <PageHead title="Không tìm thấy trang" />
                <Link className="primary" to="/">
                  Về trang chủ
                </Link>
              </section>
            }
          />
        </Route>
        <Route path="admin/*" element={<Admin />} />
      </Routes>
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button
            className="icon"
            aria-label="Ẩn thông báo"
            onClick={() => announce("")}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <ShopProvider>
      <CompareProvider>
        <Routed />
      </CompareProvider>
    </ShopProvider>
  </BrowserRouter>,
);
