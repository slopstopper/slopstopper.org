// Render the brand PNGs from their sources. Run from the repository root,
// after scripts/brand/outline.py:
//     node scripts/brand/render.mjs
// Needs Playwright with Chromium (npx playwright install chromium if missing).
//   assets/favicon-512.png  <- assets/favicon.svg
//   assets/mark.png         <- assets/mark.svg
//   assets/social.png       <- scripts/brand/social.html
//   assets/social-plumb-line.png <- scripts/brand/social-plumb-line.html
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = fileURLToPath(new URL("../../", import.meta.url));
const url = (p) => pathToFileURL(root + p).href;
const ink = readFileSync(root + "site.css", "utf8").match(/--ink:(#[0-9a-fA-F]{6})/)[1];

const jobs = [
  { src: "assets/favicon.svg", out: "assets/favicon-512.png", w: 512, h: 512 },
  { src: "assets/mark.svg", out: "assets/mark.png", w: 512, h: 512 },
  { src: "scripts/brand/social.html", out: "assets/social.png", w: 1280, h: 640 },
  { src: "scripts/brand/social-plumb-line.html", out: "assets/social-plumb-line.png", w: 1280, h: 640 },
];

const browser = await chromium.launch();
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
  if (j.src.endsWith(".svg")) {
    await page.goto(url(j.src));
    // the tile's corners are rounded; fill behind them with the same ink, as the old PNGs did
    await page.evaluate((c) => (document.documentElement.style.background = c), ink);
  } else {
    await page.goto(url(j.src));
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: root + j.out, omitBackground: false });
  console.log("wrote " + j.out);
  await page.close();
}
await browser.close();
