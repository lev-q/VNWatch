import { expect, test } from "@playwright/test";
import { M } from "../packages/shared/src/index";

test("Rê chuột mở menu và bấm tên đi đến trang thương hiệu", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  const brands = nav.getByRole("link", { name: "Thương hiệu", exact: true });
  await brands.hover();
  await expect(
    nav.getByRole("link", { name: "Mido", exact: true }),
  ).toBeVisible();
  await brands.click();
  await expect(page).toHaveURL(/thuong-hieu$/);
  await expect(
    page.getByRole("heading", { name: "Thương hiệu đồng hồ" }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Tìm thương hiệu" }).fill("Hamilton");
  await page
    .locator(".brand-index")
    .getByRole("link", { name: /Hamilton/ })
    .click();
  await expect(page.getByRole("heading", { name: "Hamilton" })).toBeVisible();
  await expect(page.locator(".product-card").first()).toContainText("Hamilton");
});

test("Lọc trong danh mục, lưu lựa chọn và so sánh hai sản phẩm", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  await nav.getByRole("link", { name: "Đồng hồ Nam", exact: true }).hover();
  await nav.getByRole("link", { name: "Tissot", exact: true }).click();
  await expect(page).toHaveURL(/danh-muc\/\d+\?thuongHieu=Tissot$/);
  await expect(page.locator(".product-card").first()).toContainText("Tissot");
  await page.getByText("Lọc nâng cao", { exact: true }).click();
  await page
    .getByRole("combobox", { name: "Xuất xứ thương hiệu", exact: true })
    .selectOption("Thụy Sĩ");
  await expect(page.locator(".product-card").first()).toContainText("Tissot");
  const catalogUrl = page.url();
  for (const index of [0, 1]) {
    await page.locator(".product-card .product-title").nth(index).click();
    await page.getByRole("button", { name: /^So sánh/ }).click();
    if (index === 0) await page.goto(catalogUrl);
  }
  await page.getByRole("link", { name: "So sánh, 2 sản phẩm" }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("columnheader")).toHaveCount(3);
  await page.reload();
  await expect(page.getByRole("columnheader")).toHaveCount(3);
  await page.getByRole("button", { name: "Bỏ tất cả" }).click();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("Thẻ sản phẩm yêu cầu đăng nhập trước khi thêm vào giỏ hoặc mua ngay", async ({
  page,
}) => {
  await page.goto("/tim-kiem?q=CS-001");
  const card = page.locator(".product-card");
  await expect(card.getByRole("button", { name: /^So sánh/ })).toHaveCount(0);
  await card.getByRole("button", { name: "Thêm vào giỏ hàng" }).click();
  await expect(page).toHaveURL(/dang-nhap\?redirect=%2Fgio-hang$/);
  await expect(page.getByText(M.GIO_CAN_DANG_NHAP)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 0 sản phẩm" }),
  ).toBeVisible();

  await page.goto("/tim-kiem?q=CS-001");
  await card.getByRole("button", { name: "Mua ngay" }).click();
  await expect(page).toHaveURL(/dang-nhap\?redirect=%2Fdat-hang$/);
  expect(
    await page.evaluate(() => localStorage.getItem("vnwatch_cart_v1")),
  ).toBeNull();

  await page.goto("/tim-kiem?q=CS-001");
  await card.getByRole("button", { name: "Thêm vào giỏ hàng" }).click();
  const user = { MaTK: 1, HoTen: "Khách kiểm thử", VaiTro: "KhachHang" };
  const empty = { items: [], soLuong: 0, tamTinh: 0 };
  let added = 0;
  await page.route("**/api/auth/dang-nhap", (route) =>
    route.fulfill({ json: user }),
  );
  await page.route("**/api/gio-hang", (route) => {
    if (route.request().method() === "POST") {
      expect(route.request().postDataJSON()).toEqual({
        maSP: "CS-001",
        soLuong: 1,
      });
      added++;
    }
    return route.fulfill({ json: { ...empty, soLuong: added } });
  });
  await page.getByLabel("Email", { exact: true }).fill("test@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("MatKhau123!");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/gio-hang$/);
  await expect(page.getByText(M.GIO_THEM_THANH_CONG)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 1 sản phẩm" }),
  ).toBeVisible();
  expect(added).toBe(1);
  await page.getByRole("button", { name: /Quay lại/ }).click();
  await expect(page).toHaveURL(/tim-kiem\?q=CS-001$/);
});

test("Thẻ chặn mua khi hết hàng và hiển thị lỗi từ máy chủ", async ({
  page,
}) => {
  await page.goto("/tim-kiem?q=GM-001");
  const card = page.locator(".product-card");
  await expect(card.getByText("Hết hàng", { exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: "Mua ngay" })).toBeDisabled();
  await expect(
    card.getByRole("button", { name: "Thêm vào giỏ hàng" }),
  ).toBeDisabled();

  await page.route("**/api/auth/me", (route) =>
    route.fulfill({
      json: { MaTK: 1, HoTen: "Khách kiểm thử", VaiTro: "KhachHang" },
    }),
  );
  await page.route("**/api/gio-hang", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 409, json: { message: M.GIO_VUOT_TON_KHO } })
      : route.fulfill({ json: { items: [], soLuong: 0, tamTinh: 0 } }),
  );
  await page.route("**/api/gio-hang/kiem-tra", (route) =>
    route.fulfill({ status: 409, json: { message: M.GIO_VUOT_TON_KHO } }),
  );
  await page.goto("/tim-kiem?q=CS-001");
  await card.getByRole("button", { name: "Mua ngay" }).click();
  await expect(card.getByRole("alert")).toHaveText(M.GIO_VUOT_TON_KHO);
  await expect(page).toHaveURL(/tim-kiem\?q=CS-001$/);
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 0 sản phẩm" }),
  ).toBeVisible();
});

test.describe("Điều hướng trên điện thoại", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("Chạm nút để mở nhóm rồi chọn trang treo tường", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Mở menu", exact: true }).tap();
    const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
    await nav.getByRole("button", { name: "Menu Đồng hồ Treo tường" }).tap();
    await nav.getByRole("link", { name: "Dưới 2 triệu", exact: true }).tap();
    await expect(
      page.getByRole("heading", { name: "Đồng hồ Treo tường" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/max=1999999/);
    await expect(page.locator(".product-card").first()).toContainText("Rhythm");
    await expect(nav).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  });
});
