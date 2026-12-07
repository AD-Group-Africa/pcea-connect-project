/**
 * Delivery screenshots for the PCEA demonstration.
 * Usage: node scripts/pcea-screenshots.mjs [baseUrl]
 */
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const base = process.argv[2] || "http://localhost:3000";
const outDir = path.join(process.cwd(), "screenshots", "delivery");
const pages = [
  ["home", "/"],
  ["explore", "/explore"],
  ["church-profile", "/explore/st-andrews-nairobi"],
  ["live", "/live"],
  ["giving", "/giving"],
  ["profile", "/profile"],
  ["smart-card", "/smart-card"],
  ["ministries", "/ministries"],
  ["pcmf", "/ministries/pcmf"],
  ["womens-guild", "/ministries/womens-guild"],
  ["works", "/works"],
  ["login", "/login"],
];

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();

const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const dpage = await desktop.newPage();
for (const [name, route] of pages) {
  await dpage.goto(`${base}${route}`, { waitUntil: "networkidle" });
  await dpage.screenshot({ path: path.join(outDir, `${name}-1440.png`), fullPage: false });
}
await dpage.goto(`${base}/`, { waitUntil: "networkidle" });
await dpage.screenshot({ path: path.join(outDir, "home-full-1440.png"), fullPage: true });

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
const mpage = await mobile.newPage();
for (const [name, route] of [
  ["home", "/"],
  ["explore", "/explore"],
  ["giving", "/giving"],
  ["smart-card", "/smart-card"],
  ["pcmf", "/ministries/pcmf"],
]) {
  await mpage.goto(`${base}${route}`, { waitUntil: "networkidle" });
  await mpage.screenshot({ path: path.join(outDir, `${name}-390.png`), fullPage: false });
}

await browser.close();
console.log(`Wrote screenshots to ${outDir}`);
