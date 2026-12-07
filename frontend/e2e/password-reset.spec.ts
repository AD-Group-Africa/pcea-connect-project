import { expect, test } from "@playwright/test";

/** The password help pages reach the backend and explain what happens next. */
test("forgot password sends a request and never reveals whether the account exists", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();

  const request = page.waitForRequest((r) => r.url().endsWith("/api/auth/forgot-password") && r.method() === "POST");
  await page.getByLabel("Email address").fill(`nobody-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await request; // reaches the backend
  await expect(page.getByRole("status")).toContainText("Check your inbox");

  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("reset password explains a missing or expired link", async ({ page }) => {
  await page.goto("/reset-password");
  await expect(page.locator("main p[role=alert], p[role=alert]").first()).toContainText("missing its reset code");
  await expect(page.getByRole("button", { name: "Save new password" })).toBeDisabled();

  await page.goto("/reset-password?token=not-a-real-token");
  await page.getByLabel("New password", { exact: true }).fill("Another-Pass-123!");
  await page.getByLabel("Confirm new password").fill("Another-Pass-123!");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.locator("main p[role=alert], p[role=alert]").first()).toContainText("invalid or has expired");
});
