import { expect, test } from "@playwright/test";

test("Giữ sản phẩm cũ trên trang khi nhóm mới đang tải", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/san-pham?sapXep=moi&limit=8", async (route) => {
    await pending;
    await route.continue();
  });
  try {
    await page.goto("/");
    const first = page.locator(".featured-products .product-title").first();
    await expect(first).toBeVisible();
    const original = await first.textContent();
    await page.getByRole("button", { name: "Mới về" }).click();
    await expect(page.locator("#san-pham [aria-busy]")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(first).toHaveText(original!);
    release();
    await expect(page.locator("#san-pham [aria-busy]")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    await expect(first).not.toHaveText(original!);
  } finally {
    release();
  }
});

test("Banner tự chuyển, dừng theo yêu cầu và điều khiển bằng bàn phím", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Bộ sưu tập VNWatch" });
  await expect(hero.locator(".hero-progress")).toBeVisible();
  await page.clock.fastForward(7300);
  await expect(
    hero.getByRole("button", { name: "Thiết kế Nhật Bản", pressed: true }),
  ).toBeVisible();
  await hero.getByRole("button", { name: "Tạm dừng banner" }).click();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(15000);
  await expect(
    hero.getByRole("button", { name: "Thiết kế Nhật Bản", pressed: true }),
  ).toBeVisible();
  const next = hero.getByRole("button", { name: "Banner tiếp theo" });
  await next.press("Enter");
  await expect(
    hero.getByRole("link", { name: "Xem đồng hồ Longines" }),
  ).toHaveAttribute("href", "/thuong-hieu/Longines");
  await next.press("Enter");
  await expect(
    hero.getByRole("button", { name: "Bộ sưu tập VNWatch", pressed: true }),
  ).toBeVisible();
});

test.describe("Banner trên điện thoại", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });

  test("Có thể vuốt và chọn bộ sưu tập ở chế độ giảm chuyển động", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: "Bộ sưu tập VNWatch" });
    await expect(hero.locator(".hero-progress")).toHaveCount(0);
    const bounds = (await hero.locator(".hero-stage").boundingBox())!;
    const y = Math.round(bounds.y + bounds.height / 3);
    const client = await context.newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 320, y }],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 115, y }],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    const seiko = hero.getByRole("link", { name: "Xem đồng hồ Seiko" });
    await expect(seiko).toBeVisible();
    await expect(hero.locator('[data-state="current"]')).toHaveCSS(
      "animation-name",
      "none",
    );
    await seiko.click();
    await expect(page).toHaveURL(/thuong-hieu\/Seiko$/);
  });

  test("Có thể chạm để chọn banner và mở bộ sưu tập", async ({ page }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: "Bộ sưu tập VNWatch" });
    await hero.getByRole("button", { name: "Phong cách Thụy Sĩ" }).tap();
    await hero.getByRole("link", { name: "Xem đồng hồ Longines" }).tap();
    await expect(page).toHaveURL(/thuong-hieu\/Longines$/);
  });
});
