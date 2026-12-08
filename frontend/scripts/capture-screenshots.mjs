// Captures the production screenshot inventory for PCEA Connect.
// Logs in through the REAL API, seeds the JWT the same way the app stores it,
// then walks every meaningful route and saves organized PNGs.
// Usage:  node scripts/capture-screenshots.mjs [--mobile-only]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const API = process.env.SEED_API_URL || "http://localhost:8090";
const EMAIL = process.env.SEED_MEMBER_EMAIL || "grace.wanjiku@demo.local";
const PASSWORD = process.env.SEED_MEMBER_PASSWORD || "MemberDemo!2026";
const OUT = join(process.cwd(), "screenshots");

async function login() {
  const res = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const json = await res.json();
  const token = json?.data?.accessToken;
  if (!token) throw new Error(`login failed: ${res.status} ${JSON.stringify(json)}`);
  return token;
}

// [directory, file, path, {mobile?, before?(page), settleMs?}]
const SHOTS = [
  ["01-auth", "login.png", "/login"],
  ["01-auth", "register.png", "/register"],
  ["02-home", "dashboard.png", "/dashboard"],
  ["02-home", "feed.png", "/feed"],
  ["02-home", "discover.png", "/discover"],
  ["03-bible", "01-bible-home.png", "/bible"],
  ["04-services", "services.png", "/services"],
  ["04-services", "service-details.png", "/services"],
  ["05-media", "sermons.png", "/sermons"],
  ["05-media", "livestream.png", "/livestream"],
  ["06-giving", "giving.png", "/giving"],
  ["07-events", "events.png", "/events"],
  ["07-events", "announcements.png", "/announcements"],
  ["08-profile", "profile.png", "/profile"],
  ["08-profile", "membership-card.png", "/membership-card"],
  ["09-settings", "settings.png", "/settings"],
  ["09-settings", "notifications.png", "/notifications"],
  ["10-role-flows", "ministries.png", "/ministries"],
  ["10-role-flows", "search.png", "/search"],
];

/** Bible-specific captures that interact with the reader UI. */
async function captureBible(page, dir) {
  await page.goto(`${BASE}/bible`, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-slot="select-trigger"], button', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500); // allow the provider fetch to land

  // 01 - reader home (persisted/default passage)
  await page.screenshot({ path: join(OUT, dir, "01-bible-home.png") });

  // 02 - version selector open
  const triggers = page.locator('[data-slot="select-trigger"]');
  if (await triggers.count()) {
    await triggers.first().click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(OUT, dir, "02-version-selector.png") });
    // pick the Kiswahili option if present, else close
    const swa = page.getByRole("option", { name: /Kiswahili/i }).first();
    if (await swa.isVisible().catch(() => false)) {
      await swa.click();
      await page.waitForTimeout(2500);
      await page.screenshot({ path: join(OUT, dir, "05-kiswahili-reading.png") });
    } else {
      await page.keyboard.press("Escape");
    }
  }

  // 08 - book selector open (Old Testament group visible)
  const bookTrigger = page.locator('[data-slot="select-trigger"]').nth(1);
  if (await bookTrigger.isVisible().catch(() => false)) {
    await bookTrigger.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(OUT, dir, "08-book-selector.png") });
    const matthew = page.getByRole("option", { name: "Matthew", exact: true }).first();
    if (await matthew.isVisible().catch(() => false)) {
      await matthew.click();
      await page.waitForTimeout(2500);
      await page.screenshot({ path: join(OUT, dir, "03-kjv-reading.png") });
      // 09 - chapter selector
      const chTrigger = page.locator('[data-slot="select-trigger"]').nth(2);
      if (await chTrigger.isVisible().catch(() => false)) {
        await chTrigger.click();
        await page.waitForTimeout(600);
        await page.screenshot({ path: join(OUT, dir, "09-chapter-selector.png") });
        await page.keyboard.press("Escape");
      }
    } else {
      await page.keyboard.press("Escape");
    }
  }
}

async function main() {
  const mobileOnly = process.argv.includes("--mobile-only");
  const token = await login();
  const browser = await chromium.launch();

  const viewports = mobileOnly
    ? [{ name: "mobile", width: 390, height: 844, isMobile: true }]
    : [
        { name: "desktop", width: 1440, height: 900, isMobile: false },
        { name: "mobile", width: 390, height: 844, isMobile: true },
      ];

  for (const vp of viewports) {
    const suffix = vp.name === "mobile" ? "-mobile" : "";
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      deviceScaleFactor: 2,
    });
    // Seed the JWT exactly where the app looks for it - no dev-only backdoors.
    await context.addInitScript(([t]) => {
      window.localStorage.setItem("token", t);
    }, [token]);

    const page = await context.newPage();
    for (const [dirName, fileName, route, opts = {}] of SHOTS) {
      const dir = join(dirName, vp.name);
      mkdirSync(join(OUT, dir), { recursive: true });
      try {
        if (opts.before) await opts.before(page);
        else {
          await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 45000 });
          await page.waitForTimeout(1800);
        }
        await page.screenshot({ path: join(OUT, dir, fileName.replace(".png", `${suffix}.png`)), fullPage: false });
        console.log(`[ok] ${dir}/${fileName.replace(".png", `${suffix}.png`)}`);
      } catch (e) {
        console.log(`[FAIL] ${dir}/${fileName} - ${String(e).slice(0, 120)}`);
      }
    }

    // Bible interactive captures (desktop only - the reader is verified at both sizes)
    if (vp.name === "desktop") {
      const dir = "03-bible/desktop";
      mkdirSync(join(OUT, dir), { recursive: true });
      try {
        await captureBible(page, dir);
        console.log("[ok] bible interactive set");
      } catch (e) {
        console.log(`[FAIL] bible interactive - ${String(e).slice(0, 160)}`);
      }
    }
    await context.close();
  }
  await browser.close();
  console.log("DONE");
}

main().catch((e) => { console.error(e); process.exit(1); });
