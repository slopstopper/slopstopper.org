import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const tpl = await readFile(new URL("../templates/footer.html", import.meta.url), "utf8");
const home = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("footer links to the social accounts, feedback, writing, privacy, contact and source", () => {
  for (const s of ["tiktok.com/@slopstopperskills", "instagram.com/slopstopperskills", "youtube.com/@slopstopperskills", "{{root}}plumb-line/feedback/", "{{root}}plumb-line/#writing", "{{root}}privacy/", "mailto:slopstopperskills@gmail.com", "github.com/slopstopper/slopstopper.org"]) {
    assert.ok(tpl.includes(s), s);
  }
});

test("colophon claims only what is true", () => {
  assert.doesNotMatch(tpl, /no runtime external calls/);
  assert.match(tpl, /nothing loaded from third parties on view/);
});

test("home page keeps the poem and the status line verbatim, and features plumb-line with Plumb peeking", () => {
  // markup changed 2026-12-18 (negations in the text colour); the words themselves must not
  // Each line is <span>…</span>; inside, only the known <span class="neg"> wrapper is allowed.
  // Remove exactly those tokens (no tag-stripping regex) and require nothing else is left.
  const inner = home.match(/<h1 class="epi">([\s\S]*?)<\/h1>/)?.[1] ?? "";
  const poem = [...inner.matchAll(/^\s*<span>(.*)<\/span>\s*$/gm)]
    .map((m) => m[1].replaceAll('<span class="neg">', "").replaceAll("</span>", ""));
  for (const line of poem) assert.ok(!line.includes("<"), `unexpected markup in poem line: ${line}`);
  assert.deepEqual(poem, [
    "Coherent doesn't mean it's correct",
    "Saying it's completed doesn't always mean it's been checked",
    "Confidence doesn't mean it has provenance",
    "It looks like it works — but does it have the right effect?",
  ]);
  assert.match(home, /Coherent <span class="neg">doesn't<\/span> mean it's correct/);
  assert.match(home, /None of this stops you from shipping <span class="s">slop<\/span>\. It just\s+makes it visible, attributable, and slightly embarrassing\./);
  assert.match(home, /<a class="tool featured" href="plumb-line\/">/);
  assert.match(home, /<!-- inline:assets\/plumb-peek\.svg -->/);
  assert.match(home, /Slop used to be obvious\./);
  assert.doesNotMatch(home, /id="risks"|id="more"/);
});
