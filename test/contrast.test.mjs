import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// One red per theme (owner, 2026-12-18): the brand red #d1553f was 3.76:1 on
// paper and 4.33:1 on ink, under WCAG AA's 4.5:1 for normal text. The red is
// tuned per theme so the ≠, the bob, labels, the poem and text on red all
// match each other and pass. Values are read from site.css, not restated here.
const css = await readFile(new URL("../site.css", import.meta.url), "utf8");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");   // every regex metacharacter, backslash included
const block = (sel) => css.match(new RegExp(`${esc(sel)}\\{([^}]*)\\}`))?.[1] ?? "";
const val = (blk, name) => blk.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const root = block(":root");
const dark = block('html[data-theme="dark"]');
const paper = val(root, "paper"), ink = val(root, "ink");
const themes = {
  light: { bg: paper, red: val(root, "red-light") },
  dark: { bg: ink, red: val(root, "red-dark") },
};

for (const [name, t] of Object.entries(themes)) {
  test(`${name}: red text on the page background reaches 4.5:1`, () => {
    assert.ok(t.red, `--red-${name} defined as a hex in :root`);
    const r = ratio(t.red, t.bg);
    assert.ok(r >= 4.5, `${t.red} on ${t.bg} is ${r.toFixed(2)}:1`);
  });
}

test("each theme points --red at its own tuned shade", () => {
  assert.match(root, /--red:\s*var\(--red-light\)/);
  assert.match(dark, /--red:\s*var\(--red-dark\)/);
});

test("text on red (button, selection) reaches 4.5:1 in both themes", () => {
  assert.match(root, /--on-red:\s*var\(--paper\)/);
  assert.match(dark, /--on-red:\s*var\(--ink\)/);
  assert.ok(ratio(paper, themes.light.red) >= 4.5, "paper on light red");
  assert.ok(ratio(ink, themes.dark.red) >= 4.5, "ink on dark red");
  assert.match(block(".btn.pri"), /color:var\(--on-red\)/);
  assert.match(block("::selection"), /color:var\(--on-red\)/);
});

test("the bob takes its colour from --red, not a hard-coded hex", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const bob = html.match(/<svg class="bob"[\s\S]*?<\/svg>/)?.[0] ?? "";
  assert.doesNotMatch(bob, /#[0-9a-fA-F]{6}/);
  assert.match(css, /\.plumb \.bob path\{fill:var\(--red\)\}/);
});

test("the hero poem is set in red as a whole", () => {
  assert.match(block(".epi"), /color:var\(--red\)/);
});

// The poem mirrors the ≠ (owner, 2026-12-18): red lines, crossed by the
// negation in the text colour (black on paper, white on ink), as the red
// bars are crossed by the text-colour strike.
test("the poem's negations are set in the text colour, the rest in red", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const poem = html.match(/<h1 class="epi">([\s\S]*?)<\/h1>/)?.[1] ?? "";
  const negs = [...poem.matchAll(/<span class="neg">([^<]*)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(negs, ["doesn't", "doesn't", "doesn't", "does it"]);
  assert.doesNotMatch(poem, /class="k"/, "no single highlighted words left");
  assert.match(block(".epi .neg"), /color:var\(--fg\)/);
});
