import { expect, test } from "@playwright/test";

/**
 * The installable app (PWA): the manifest and icons, the service worker and
 * the offline page, and the install card. Runs against the production build.
 */
test("the app can be installed: manifest, icons and link previews", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("PCEA Connect");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/");
  const purposes = manifest.icons.map((i: { sizes: string; purpose: string }) => `${i.sizes} ${i.purpose}`);
  expect(purposes).toEqual(expect.arrayContaining(["192x192 any", "512x512 any", "192x192 maskable", "512x512 maskable"]));
  for (const icon of manifest.icons) {
    const res = await request.get(icon.src);
    expect(res.status(), icon.src).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }

  await page.goto("/login");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/apple-touch-icon.png");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og-image\.png$/);
  expect((await request.get("/sw.js")).headers()["cache-control"]).toContain("no-cache");
});

test("pages work offline once visited, and others show the offline page", async ({ page, context }) => {
  await page.goto("/login");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The first load happened before the worker took control: load again so it is cached.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sign in to PCEA" })).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sign in to PCEA" })).toBeVisible();

  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await context.setOffline(false);
});

test("the install card appears when the browser offers it, and 'Not now' keeps it away", async ({ page }) => {
  await page.goto("/explore");
  // Headless browsers never offer installation, so stand in for the browser's event,
  // repeating until the page has started up and is listening for it.
  const card = page.getByRole("region", { name: "Install PCEA Connect" });
  await expect(async () => {
    await page.evaluate(() => {
      const event = new Event("beforeinstallprompt", { cancelable: true });
      Object.assign(event, { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "dismissed" }) });
      window.dispatchEvent(event);
    });
    await expect(card).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(card.getByRole("button", { name: "Install" })).toBeVisible();

  await card.getByRole("button", { name: "Not now" }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })));
  await expect(card).toHaveCount(0);
});
