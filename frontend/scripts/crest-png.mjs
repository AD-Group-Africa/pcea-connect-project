import { chromium } from "playwright";
import path from "path";

const out = "C:/Users/thrillerpark/Desktop/pcea-connect-git/docs/presentation-assets/crest.png";
const svgUrl = "file:///C:/Users/thrillerpark/Desktop/pcea-connect-git/frontend/public/pcea-crest.svg";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2 });
await page.goto(svgUrl);
await page.screenshot({ path: out, omitBackground: true });
await browser.close();
console.log("WROTE", out);
