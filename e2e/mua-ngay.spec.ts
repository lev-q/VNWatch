import { expect, test, type Page } from "@playwright/test";
import { M } from "../packages/shared/src/index";

async function setup(page: Page, signedIn: boolean) {
  const user = { MaTK: 999, HoTen: "Khách kiểm thử", VaiTro: "KhachHang" };
  const product = {
    MaSP: "CS-001",
    TenSP: "Đồng hồ kiểm thử",
    ThuongHieu: "Casio",
    GiaBan: 1950000,
    GiaGoc: 2000000,
    SoLuongTon: 10,
    TrangThai: "Đang kinh doanh",
    HinhAnh: null,
    ThongSoChiTiet: null,
  };
  const line = (soLuong: number) => ({
    maSP: product.MaSP,
    tenSP: product.TenSP,
    soLuong,
    giaBan: product.GiaBan,
    thanhTien: product.GiaBan * soLuong,
    soLuongTon: 10,
    hopLe: true,
    hinhAnh: null,
  });
  const cart = { items: [line(2)], soLuong: 2, tamTinh: 3900000 };
  const cartWrites: string[] = [];
  const orders: Record<string, unknown>[] = [];
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: signedIn ? user : null }),
  );
  await page.route("**/api/auth/dang-nhap", (route) =>
    route.fulfill({ json: user }),
  );
  await page.route("**/api/auth/oauth/config", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route("**/api/san-pham/CS-001", (route) =>
    route.fulfill({ json: product }),
  );
  await page.route("**/api/san-pham?*", (route) =>
    route.fulfill({
      json: { data: [product], total: 1, soTrang: 1, trang: 1 },
    }),
  );
  await page.route("**/api/gio-hang", (route) => {
    if (route.request().method() !== "GET")
      cartWrites.push(route.request().method());
    return route.fulfill({ json: cart });
  });
  await page.route("**/api/gio-hang/kiem-tra", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route("**/api/dat-hang/thong-tin?*", (route) => {
    const soLuong = Number(
      new URL(route.request().url()).searchParams.get("soLuong"),
    );
    return soLuong > 10
      ? route.fulfill({ status: 409, json: { message: M.GIO_VUOT_TON_KHO } })
      : route.fulfill({
          json: {
            gioHang: {
              items: [line(soLuong)],
              soLuong,
              tamTinh: soLuong * product.GiaBan,
            },
            taiKhoan: {
              HoTen: user.HoTen,
              SoDienThoai: "0987654321",
              DiaChiMacDinh: "298 Cầu Diễn, Hà Nội",
            },
          },
        });
  });
  await page.route("**/api/dat-hang/ma-giam-gia", (route) =>
    route.fulfill({ json: { tienGiam: 195000 } }),
  );
  await page.route("**/api/dat-hang", (route) => {
    orders.push(route.request().postDataJSON());
    return route.fulfill({ status: 201, json: { MaDH: "DHQA000001" } });
  });
  return { cartWrites, orders };
}

test("Mua ngay ở chi tiết giữ giỏ, sửa số lượng và xác nhận đúng sản phẩm", async ({
  page,
}) => {
  const { cartWrites, orders } = await setup(page, true);
  await page.goto("/san-pham/CS-001");
  await expect(
    page.getByText("Dữ liệu sản phẩm và giao dịch phục vụ đồ án."),
  ).toHaveCount(0);
  await page.getByRole("spinbutton", { name: "Số lượng đặt mua" }).fill("3");
  await page
    .locator(".product-description")
    .getByRole("button", { name: "Mua ngay", exact: true })
    .click();
  await expect(page).toHaveURL(/dat-hang\?maSP=CS-001&soLuong=3$/);
  const quantity = page.getByRole("spinbutton", {
    name: "Số lượng Đồng hồ kiểm thử",
  });
  await expect(quantity).toHaveValue("3");
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 2 sản phẩm" }),
  ).toBeVisible();
  await expect(page.getByLabel(M.THANH_TOAN_VIETQR)).toBeVisible();
  await quantity.fill("999");
  await quantity.press("Enter");
  await expect(page.getByText(M.GIO_VUOT_TON_KHO)).toBeVisible();
  await expect(quantity).toHaveValue("3");
  await quantity.fill("1");
  await quantity.press("Enter");
  await expect(page.locator(".checkout-line strong")).toHaveText("1.950.000 đ");
  await page.getByLabel("Mã giảm giá").fill("VNWATCH10");
  await page.getByRole("button", { name: "Áp dụng", exact: true }).click();
  await expect(page.getByText("Đã áp dụng mã giảm giá.")).toBeVisible();
  await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();
  await expect(page).toHaveURL(/thanh-cong\/DHQA000001$/);
  expect(cartWrites).toEqual([]);
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({
    muaNgay: { maSP: "CS-001", soLuong: 1 },
    maCode: "VNWATCH10",
    tongDaXem: 1755000,
  });
});

test("Mua ngay từ thẻ tiếp tục sau đăng nhập và quay lại không thêm vào giỏ", async ({
  page,
}) => {
  const { cartWrites, orders } = await setup(page, false);
  await page.goto("/tim-kiem?q=CS-001");
  await page
    .locator(".product-card")
    .getByRole("button", { name: "Mua ngay", exact: true })
    .click();
  await expect(page).toHaveURL(/dang-nhap/);
  await page.getByLabel("Email", { exact: true }).fill("qa@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Khach@123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/dat-hang\?maSP=CS-001&soLuong=1$/);
  await expect(
    page.getByRole("spinbutton", { name: "Số lượng Đồng hồ kiểm thử" }),
  ).toHaveValue("1");
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 2 sản phẩm" }),
  ).toBeVisible();
  await expect(page.getByText(M.GIO_THEM_THANH_CONG)).toHaveCount(0);
  await page.getByRole("button", { name: /Quay lại/ }).click();
  await expect(page).toHaveURL(/tim-kiem\?q=CS-001$/);
  expect(cartWrites).toEqual([]);
  expect(orders).toEqual([]);
});
