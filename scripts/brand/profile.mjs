// Write the GitHub organisation profile's brand files into a checkout of
// slopstopper/.github, from this repository's generated assets, so the two
// cannot drift. Run from this repository's root, after outline.py and
// render.mjs:
//     node scripts/brand/profile.mjs ../.github
// Then commit the changes in that checkout. Needs Playwright with Chromium.
//
//   profile/assets/logo-word-ink.svg    copy of assets/logo-word-ink.svg
//   profile/assets/logo-word-light.svg  copy of assets/logo-word-light.svg
//   profile/assets/logo-word-ink.png    2x render, transparent (README, light mode)
//   profile/assets/logo-word-light.png  2x render, transparent (README, dark mode)
//   profile/mark.svg, profile/glyph.svg copies of assets/mark.svg, assets/glyph.svg
//   profile/mark.png, profile/social.png copies of assets/mark.png, assets/social.png
//   profile/glyph.png                   512px render of glyph.svg on ink
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const target = process.argv[2];
if (!target || !existsSync(resolve(target, "profile/README.md"))) {
  console.error("usage: node scripts/brand/profile.mjs <path to a slopstopper/.github checkout>");
  process.exit(1);
}
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = fileURLToPath(new URL("../../", import.meta.url));
const out = (p) => resolve(target, "profile", p);
const ink = readFileSync(root + "site.css", "utf8").match(/--ink:(#[0-9a-fA-F]{6})/)[1];

for (const [from, to] of [
  ["assets/logo-word-ink.svg", "assets/logo-word-ink.svg"],
  ["assets/logo-word-light.svg", "assets/logo-word-light.svg"],
  ["assets/mark.svg", "mark.svg"],
  ["assets/glyph.svg", "glyph.svg"],
  ["assets/mark.png", "mark.png"],
  ["assets/social.png", "social.png"],
]) {
  copyFileSync(root + from, out(to));
  console.log("copied profile/" + to);
}

const browser = await chromium.launch();
const shoot = async (src, dest, { w, h, scale, bg }) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await page.goto(pathToFileURL(root + src).href);
  await page.evaluate((c) => (document.documentElement.style.background = c), bg);
  await page.screenshot({ path: out(dest), omitBackground: bg === "transparent" });
  console.log("wrote profile/" + dest);
  await page.close();
};
// the wordmark SVGs are 742x170; 2x keeps them sharp at the README's width on high-density screens
await shoot("assets/logo-word-ink.svg", "assets/logo-word-ink.png", { w: 742, h: 170, scale: 2, bg: "transparent" });
await shoot("assets/logo-word-light.svg", "assets/logo-word-light.png", { w: 742, h: 170, scale: 2, bg: "transparent" });
await shoot("assets/glyph.svg", "glyph.png", { w: 512, h: 512, scale: 1, bg: ink });
await browser.close();
