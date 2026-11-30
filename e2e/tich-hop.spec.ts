import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { M } from "../packages/shared/src/index";

test("Khách tìm đồng hồ, đăng nhập để thêm vào giỏ, trả VietQR và tra cứu đơn", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Dấu ấn thời gian." }),
  ).toBeVisible();
  const search = page.getByRole("textbox", { name: "Tìm đồng hồ" });
  await search.fill("khong-co-xyz");
  await search.press("Enter");
  await expect(page.getByText(M.TIM_KIEM_KHONG_THAY)).toBeVisible();
  await page.getByRole("button", { name: "Tìm bằng hình ảnh" }).click();
  await page.getByLabel("Ảnh đồng hồ").setInputFiles({
    name: "invalid.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("invalid"),
  });
  await page.getByRole("button", { name: "Tìm đồng hồ tương đồng" }).click();
  await expect(page.getByRole("dialog").getByText(M.ANH_LOI)).toBeVisible();
  await page
    .getByLabel("Ảnh đồng hồ")
    .setInputFiles(
      resolve(
        process.env.VNWATCH_E2E_STORAGE ?? "storage",
        "uploads/products/SK-001/1.webp",
      ),
    );
  await page.getByRole("button", { name: "Tìm đồng hồ tương đồng" }).click();
  await expect(
    page.getByRole("heading", { name: "Kết quả tìm bằng hình ảnh" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Seiko 5 Sports Automatic", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Seiko 5 Sports Automatic" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Phóng to ảnh đồng hồ" }).click();
  await expect(
    page.getByRole("dialog", { name: "Ảnh sản phẩm" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const addProduct = page
    .locator(".product-description")
    .getByRole("button", { name: "Thêm vào giỏ hàng" });
  await addProduct.click();
  await expect(page).toHaveURL(/dang-nhap/);
  await page.getByLabel("Email", { exact: true }).fill("khach2@vnwatch.vn");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Khach@123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/gio-hang$/);
  await expect(page.getByLabel("Số lượng trong giỏ")).toHaveValue("1");
  await page.getByRole("button", { name: /Quay lại/ }).click();
  await expect(page).toHaveURL(/san-pham\/SK-001$/);
  await page
    .locator(".product-description")
    .getByRole("button", { name: "Mua ngay" })
    .click();
  await expect(page).toHaveURL(/dat-hang\?maSP=SK-001&soLuong=1$/);
  const quantity = page.getByRole("spinbutton", {
    name: "Số lượng Seiko 5 Sports Automatic",
  });
  await expect(quantity).toHaveValue("1");
  await quantity.fill("999");
  await quantity.press("Enter");
  await expect(page.getByText(M.GIO_VUOT_TON_KHO)).toBeVisible();
  await expect(quantity).toHaveValue("1");
  await quantity.fill("3");
  await quantity.press("Enter");
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 1 sản phẩm" }),
  ).toBeVisible();
  await expect(page.getByText("19.440.000 đ").first()).toBeVisible();
  const before = (
    await (await page.request.get("/api/don-hang/cua-toi")).json()
  ).length;
  await page.getByRole("link", { name: "Quay lại giỏ hàng" }).click();
  await expect(page).toHaveURL(/gio-hang$/);
  await expect(
    page.getByRole("heading", { name: "Giỏ hàng", exact: true }),
  ).toBeVisible();
  expect(
    (await (await page.request.get("/api/don-hang/cua-toi")).json()).length,
  ).toBe(before);
  expect((await (await page.request.get("/api/gio-hang")).json()).soLuong).toBe(
    1,
  );
  await page.getByRole("button", { name: "Đặt hàng", exact: true }).click();

  await page
    .getByLabel("Địa chỉ giao hàng")
    .fill("298 Cầu Diễn, Bắc Từ Liêm, Hà Nội");
  await page.getByLabel("Mã giảm giá").fill("VNWATCH10");
  await page.getByRole("button", { name: "Áp dụng" }).click();
  await expect(page.getByText("Đã áp dụng mã giảm giá.")).toBeVisible();
  await page.getByLabel(M.THANH_TOAN_VIETQR).check();
  await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();
  await expect(page).toHaveURL(/thanh-toan\/DH/);
  await expect(
    page.getByRole("img", { name: M.THANH_TOAN_VIETQR }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Hủy thanh toán" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Kiểm tra trạng thái" }),
  ).toHaveCount(0);
  const paymentPath = new URL(page.url()).pathname;
  await page.getByRole("button", { name: "Hủy thanh toán" }).click();
  await page
    .getByRole("dialog", { name: "Hủy thanh toán" })
    .getByRole("button", { name: "Xác nhận hủy" })
    .click();
  await expect(page).toHaveURL(/dat-hang\?don=DH/);
  await page
    .getByRole("combobox", { name: "Phương thức thanh toán", exact: true })
    .selectOption("VIETQR");
  await page.getByRole("button", { name: "Xác nhận phương thức" }).click();
  await expect(page).toHaveURL(new RegExp(`${paymentPath}$`));
  await page.getByRole("button", { name: "Mô phỏng đã chuyển khoản" }).click();
  await expect(
    page.getByRole("heading", { name: M.DAT_HANG_THANH_CONG }),
  ).toBeVisible();
  const id = page.url().split("/").at(-1)!;
  await page.goto("/tra-cuu-don-hang");
  await page.getByLabel("Mã đơn hàng").fill(id);
  await page.getByLabel("Số điện thoại nhận hàng").fill("0987654321");
  await page.getByRole("button", { name: "Tra cứu", exact: true }).click();
  await expect(page.getByText("VIETQR · Đã thanh toán")).toBeVisible();
  await expect(page.getByText("Chờ xác nhận").first()).toBeVisible();
  await page.goto(`/tai-khoan/don-hang/${id}`);
  await page.getByRole("button", { name: "Hủy đơn hàng" }).click();
  const cancel = page.getByRole("dialog", { name: "Hủy đơn hàng" });
  await expect(cancel.getByText(/sẽ được hoàn/)).toBeVisible();
  await cancel.getByRole("button", { name: "Xác nhận hủy" }).click();
  await expect(
    page.getByText("VIETQR · Đã hoàn tiền", { exact: true }),
  ).toBeVisible();

  const stock = async () =>
    (await (await page.request.get("/api/san-pham/SK-001")).json()).SoLuongTon;
  const beforeCancel = await stock();
  expect(
    (
      await page.request.post("/api/gio-hang", {
        data: { maSP: "SK-001", soLuong: 1 },
      })
    ).status(),
  ).toBe(201);
  const response = await page.request.post("/api/dat-hang", {
    headers: { "Idempotency-Key": randomUUID() },
    data: {
      hoTen: "Khách kiểm thử",
      soDienThoai: "0987654321",
      diaChi: "298 Cầu Diễn, Hà Nội",
      phuongThuc: "VIETQR",
    },
  });
  expect(response.status()).toBe(201);
  const pending = (await response.json()).MaDH;
  expect(await stock()).toBe(beforeCancel - 1);
  await page.goto(`/dat-hang/thanh-toan/${pending}`);
  await page
    .getByRole("button", { name: "Hủy thanh toán", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Hủy thanh toán" })
    .getByRole("button", { name: "Xác nhận hủy" })
    .click();
  await expect(page).toHaveURL(new RegExp(`dat-hang\\?don=${pending}$`));
  expect(await stock()).toBe(beforeCancel - 1);
  await page.getByRole("button", { name: "Hủy đơn hàng", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Hủy đơn hàng" })
    .getByRole("button", { name: "Xác nhận hủy" })
    .click();
  await expect(page).toHaveURL(new RegExp(`tai-khoan/don-hang/${pending}$`));
  await expect(page.locator(".order-meta .pill")).toHaveText("Hủy");
  expect(await stock()).toBe(beforeCancel);
});

test("Chatbot gợi ý đồng hồ và trang quản trị giữ quyền", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Mở trợ lý VNWatch" }).click();
  await page
    .getByRole("textbox", { name: "Nhập câu hỏi" })
    .fill("Tư vấn đồng hồ nam automatic dưới 7 triệu");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(
    page.getByText("Các mẫu dưới đây còn hàng", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Orient Bambino|Seiko 5 Sports/ }).first(),
  ).toBeVisible();
  const chat = page.getByRole("complementary", { name: "Trợ lý VNWatch" });
  const input = chat.getByRole("textbox", { name: "Nhập câu hỏi" });
  await input.fill("Cho tôi các mẫu đồng hồ trên 30 triệu");
  await chat.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(chat.getByText(/trên 30\.000\.000 đ/).last()).toBeVisible();
  await input.fill("Tôi muốn mua dây đồng hồ");
  await chat.getByRole("button", { name: "Gửi câu hỏi" }).click();
  const straps = chat
    .locator(".bubble.bot")
    .filter({ hasText: "dây đeo còn hàng" });
  await expect(straps.locator(".chat-product").first()).toContainText(
    "Dây đeo",
  );
  await expect(straps).not.toContainText("30.000.000");
  const before = await page.evaluate(() =>
    localStorage.getItem("vnwatch.chat.guest"),
  );
  await chat.getByRole("button", { name: "Đoạn chat mới" }).click();
  await expect(
    chat.getByRole("button", { name: "Tìm dây đeo đồng hồ" }),
  ).toBeEnabled();
  expect(
    await page.evaluate(() => localStorage.getItem("vnwatch.chat.guest")),
  ).not.toBe(before);
  await expect(chat.locator(".chat-product")).toHaveCount(0);
  await expect(
    chat.getByText("Tôi muốn mua dây đồng hồ", { exact: true }),
  ).toHaveCount(0);
  await chat.getByRole("button", { name: "Đóng khung chat" }).click();
  await expect(chat).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto("/admin/san-pham");
  await expect(page).toHaveURL(/dang-nhap/);
  await page.evaluate(() =>
    localStorage.setItem(
      "vnwatch_cart_v1",
      JSON.stringify({ version: 1, items: [{ maSP: "SK-001", soLuong: 1 }] }),
    ),
  );
  await page.getByLabel("Email", { exact: true }).fill("admin@vnwatch.vn");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Admin@123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("link", { name: "Mã giảm giá", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Quản lý mã giảm giá" }),
  ).toBeVisible();
  const couponRow = page.getByRole("row").filter({ hasText: "CHAO5" });
  await expect(couponRow).toBeVisible();
  await couponRow.getByRole("button", { name: "Chỉnh sửa" }).click();
  const coupon = page.getByRole("dialog", { name: "Chỉnh sửa CHAO5" });
  await coupon.getByLabel("Giá trị giảm").fill("6");
  await coupon.getByRole("button", { name: "Lưu mã giảm giá" }).click();
  await expect(couponRow.getByText("6%")).toBeVisible();
  await page.getByRole("link", { name: "Sản phẩm", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Quản lý sản phẩm" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Thêm sản phẩm", exact: true })
    .click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(
    page.getByText("Mã gồm 3–20 ký tự", { exact: false }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const historic = page.getByRole("row").filter({ hasText: "SK-001" });
  await historic.getByRole("button", { name: "Xóa", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(page.getByText(M.SP_CO_GIAO_DICH)).toBeVisible();
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await page.getByRole("link", { name: "Đơn hàng", exact: true }).click();
  await page
    .getByRole("searchbox", { name: "Mã đơn hoặc số điện thoại" })
    .fill("DHSEED0001");
  const orderRow = page.getByRole("row").filter({ hasText: "DHSEED0001" });
  for (const [current, next] of [
    ["Chờ xác nhận", "Đã xác nhận"],
    ["Đã xác nhận", "Đang đóng gói"],
    ["Đang đóng gói", "Đang vận chuyển"],
  ]) {
    await expect(orderRow.locator(".pill")).toHaveText(current);
    await orderRow
      .getByRole("button", { name: "Cập nhật trạng thái đơn DHSEED0001" })
      .click();
    const update = page.getByRole("dialog", {
      name: "Cập nhật trạng thái đơn DHSEED0001",
    });
    await update
      .getByRole("combobox", { name: "Trạng thái tiếp theo" })
      .selectOption(next);
    await update.getByRole("button", { name: "Lưu trạng thái" }).click();
    await expect(update).toHaveCount(0);
    await expect(orderRow.locator(".pill")).toHaveText(next);
  }
});

test("Chatbot xem lại các hội thoại đã lưu theo tài khoản", async ({
  page,
}) => {
  const email = `chat-${randomUUID()}@vnwatch.test`;
  const matKhau = "Khach@123";
  const register = await page.request.post("/api/auth/dang-ky", {
    data: {
      hoTen: "Khách kiểm thử",
      email,
      soDienThoai: "0987654321",
      matKhau,
      nhapLai: matKhau,
    },
  });
  expect(register.status()).toBe(201);
  const login = await page.request.post("/api/auth/dang-nhap", {
    data: { email, matKhau },
  });
  expect(login.ok()).toBe(true);
  const { MaTK } = await login.json();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const chat = page.getByRole("complementary", { name: "Trợ lý VNWatch" });
  const open = () =>
    page.getByRole("button", { name: "Mở trợ lý VNWatch" }).click();
  const history = () =>
    chat.getByRole("button", { name: "Lịch sử chat", exact: true }).click();
  await open();
  await history();
  await expect(
    chat.getByText("Bạn chưa có đoạn chat nào ở trang này."),
  ).toBeVisible();
  await chat.getByRole("button", { name: "Quay lại hội thoại" }).click();
  await chat.getByRole("button", { name: "Giao hàng và thanh toán" }).click();
  await expect(
    chat.getByText(/VNWatch miễn phí vận chuyển toàn quốc/),
  ).toBeVisible();
  await chat.getByRole("button", { name: "Đoạn chat mới" }).click();
  await chat
    .getByRole("button", { name: "Chính sách bảo hành & đổi trả" })
    .click();
  await expect(chat.getByText(/Thời hạn bảo hành được ghi/)).toBeVisible();

  await page.evaluate(
    (account) => localStorage.removeItem(`vnwatch.chat.${account}`),
    MaTK,
  );
  await page.reload();
  await open();
  await history();
  await expect(
    chat.getByRole("button", { name: /Chính sách bảo hành & đổi trả/ }),
  ).toBeVisible();
  await chat.getByRole("button", { name: /Giao hàng và thanh toán/ }).click();
  await expect(
    chat.getByText(/VNWatch miễn phí vận chuyển toàn quốc/),
  ).toBeVisible();
  await expect(chat.getByText(/Thời hạn bảo hành được ghi/)).toHaveCount(0);
  await expect(
    chat.getByRole("textbox", { name: "Nhập câu hỏi" }),
  ).toBeEnabled();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

for (const width of [390, 768, 1440]) {
  test(`Trang chủ và danh mục không tràn ngang ở ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 940 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Dấu ấn thời gian." }),
    ).toBeVisible();
    await expect(page.locator(".product-card").first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.goto("/tim-kiem");
    await expect(
      page.getByRole("heading", { name: "Tất cả đồng hồ" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}
