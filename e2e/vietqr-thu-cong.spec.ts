import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { M, ORDER, PAYMENT } from "../packages/shared/src/index";

test("Khách quét VietQR, Admin đối soát và xác nhận nhận tiền", async ({
  page,
  browser,
}) => {
  const email = `qa-manual-${randomUUID().slice(0, 8)}@vnwatch.test`;
  const register = await page.request.post("/api/auth/dang-ky", {
    data: {
      hoTen: "Khách kiểm thử VietQR",
      email,
      soDienThoai: "0987654321",
      matKhau: "Khach@123",
      nhapLai: "Khach@123",
    },
  });
  expect(register.status()).toBe(201);
  await page.goto("/san-pham/CS-001");
  await page
    .locator(".product-description")
    .getByRole("button", { name: "Mua ngay", exact: true })
    .click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Khach@123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/dat-hang\?maSP=CS-001/);
  await page.getByLabel("Địa chỉ giao hàng").fill("298 Cầu Diễn, Hà Nội");
  await page.getByLabel(M.THANH_TOAN_VIETQR).check();
  await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();
  await expect(page).toHaveURL(/thanh-toan\/DH/);
  const id = page.url().split("/").at(-1)!;
  await expect(
    page.getByRole("img", { name: M.THANH_TOAN_VIETQR }),
  ).toBeVisible();
  await expect(page.getByText("MB Bank", { exact: true })).toBeVisible();
  await expect(page.getByText("123456789012", { exact: true })).toBeVisible();
  await expect(page.getByText(M.VIETQR_HUONG_DAN)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mô phỏng đã chuyển khoản" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Hủy thanh toán", exact: true }),
  ).toHaveCount(0);
  await page.screenshot({
    path: "storage/qa-manual-payment/customer-qr.png",
    fullPage: true,
  });

  const staffContext = await browser.newContext();
  const staff = await staffContext.newPage();
  const base = new URL(page.url()).origin;
  await staff.goto(`${base}/dang-nhap`);
  await staff.getByLabel("Email", { exact: true }).fill("nhanvien@vnwatch.vn");
  await staff.getByLabel("Mật khẩu", { exact: true }).fill("NhanVien@123");
  await staff.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(staff).toHaveURL(/\/admin(?:\/don-hang)?$/);
  await staff.goto(`${base}/admin/don-hang`);
  await staff.getByLabel("Mã đơn hoặc số điện thoại").fill(id);
  await staff.getByRole("button", { name: id, exact: true }).click();
  await expect(
    staff.getByRole("dialog").getByText("VIETQR · Chưa thanh toán"),
  ).toBeVisible();
  await expect(
    staff.getByRole("button", { name: M.VIETQR_XAC_NHAN, exact: true }),
  ).toHaveCount(0);
  await staffContext.close();

  const adminContext = await browser.newContext();
  try {
    const admin = await adminContext.newPage();
    await admin.goto(`${base}/dang-nhap`);
    await admin.getByLabel("Email", { exact: true }).fill("admin@vnwatch.vn");
    await admin.getByLabel("Mật khẩu", { exact: true }).fill("Admin@123");
    await admin.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(admin).toHaveURL(/admin$/);
    await admin.getByRole("link", { name: "Đơn hàng", exact: true }).click();
    await admin.getByLabel("Mã đơn hoặc số điện thoại").fill(id);
    await admin.getByRole("button", { name: id, exact: true }).click();
    await expect(admin.getByLabel("Số tiền đã nhận")).toHaveCount(0);
    await expect(admin.getByLabel("Mã giao dịch ngân hàng")).toHaveCount(0);
    await expect(admin.getByRole("checkbox")).toHaveCount(0);
    await admin
      .getByRole("button", { name: M.VIETQR_XAC_NHAN, exact: true })
      .click();
    await expect(
      admin.getByRole("dialog").getByText("VIETQR · Đã thanh toán"),
    ).toBeVisible();
    await expect(
      admin.getByRole("button", { name: M.VIETQR_XAC_NHAN, exact: true }),
    ).toHaveCount(0);
    await admin.screenshot({
      path: "storage/qa-manual-payment/admin-confirmed.png",
      fullPage: true,
    });
    await expect(page).toHaveURL(new RegExp(`/thanh-cong/${id}$`), {
      timeout: 10000,
    });
    await expect(page.getByText("VIETQR · Đã thanh toán")).toBeVisible();
    const confirmed = await (
      await page.request.get(`/api/don-hang/cua-toi/${id}`)
    ).json();
    expect(confirmed.TrangThai).toBe(ORDER[0]);
    expect(confirmed.lichsudonhang.at(-1).GhiChu).toBe(
      M.VIETQR_XAC_NHAN_THANH_CONG,
    );
    expect(confirmed.thanhtoan[0].TrangThai).toBe(PAYMENT.paid);
    await admin
      .getByRole("combobox", { name: "Trạng thái tiếp theo" })
      .selectOption(ORDER[1]);
    await admin
      .getByRole("button", { name: "Lưu trạng thái", exact: true })
      .click();
    await expect(
      admin.getByRole("dialog").locator(".order-meta .pill"),
    ).toHaveText(ORDER[1]);
  } finally {
    await adminContext.close();
  }
});
