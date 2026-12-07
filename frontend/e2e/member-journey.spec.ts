import { expect, test } from "@playwright/test";

/**
 * The signed-in journey of a new member, against the production build and a real backend:
 * register (choosing a church) → sign in → Home → edit profile → simulated gift → sign out.
 *
 * Needs at least one church in the directory: run `npm run seed` on a fresh backend.
 * Each run uses a new email address, so it can be repeated against the same backend.
 */
test("a new member registers, signs in, edits their profile, gives and signs out", async ({ page }) => {
  const email = `journey-${Date.now()}@example.com`;
  const password = "Journey-Pass-123!";

  // ── Register, choosing a church from the real directory ─────────
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Join the PCEA community" })).toBeVisible();
  await page.getByLabel("First name").fill("Wanjiru");
  await page.getByLabel("Last name").fill("Journey");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Mobile number").fill("0712 345 678");

  const church = page.getByLabel("Church you are joining from (optional)");
  await expect(church.locator("option")).not.toHaveCount(1); // real churches load after "I will choose later"
  const churchName = (await church.locator("option").nth(1).textContent())!.split(",")[0].trim();
  await church.selectOption({ index: 1 });

  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByLabel(/I accept the terms/).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Account created", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10_000 });

  // ── Sign in: the church chosen at registration becomes the home church ──
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Wanjiru.");
  await expect(page.getByText(/You are at home in/)).toBeVisible();
  // No sample content in the production build.
  await expect(page.getByText("Grace Wanjiku")).toHaveCount(0);

  // ── Profile: details are the member's own, and edits are saved ──
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Wanjiru Journey", level: 1 })).toBeVisible();
  await expect(page.getByText(churchName).first()).toBeVisible();

  await page.getByRole("button", { name: "Edit details" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit your details" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape"); // pop-ups close with Escape
  await expect(dialog).toHaveCount(0);

  await page.getByRole("button", { name: "Edit details" }).click();
  await dialog.getByLabel("Phone").fill("0722 000 111");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(/0722\s?000\s?111/).first()).toBeVisible();

  // ── Giving: a simulated gift to the home church gets a reference ──
  await page.goto("/giving");
  await expect(page.getByLabel("Church", { exact: true })).toContainText(churchName);
  await page.getByRole("button", { name: "Ksh 500" }).click();
  await page.getByLabel("M-Pesa phone number").fill("0712 345 678");
  await page.getByRole("button", { name: "Run simulation payment" }).click();
  // The backend records the request and the page shows its reference.
  await expect(page.getByText("Simulation completed", { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "View demo acknowledgement" }).click();
  const receipt = page.getByRole("dialog", { name: /Receipt|Pending acknowledgement/ });
  await expect(receipt).toBeVisible();
  await expect(receipt.getByText("Reference")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(receipt).toHaveCount(0);

  // ── Sign out, and signed-in pages send you back to sign in ──────
  await page.goto("/profile");
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
});
