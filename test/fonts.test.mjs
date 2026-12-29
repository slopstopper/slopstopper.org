import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";

// Every self-hosted font is under the SIL Open Font License, which asks that
// each copy carries the copyright notice and the licence text. fonts/README.md
// lists each file with its licence; these tests keep that record true.
const root = new URL("../", import.meta.url);
const read = (p) => readFile(new URL(p, root), "utf8");
const fonts = (await readdir(new URL("fonts/", root))).filter((f) => f.endsWith(".woff2")).sort();
const readme = await read("fonts/README.md");
const rows = new Map(
  [...readme.matchAll(/^\| `([^`]+\.woff2)` \|[^|]+\| `([^`]+\.txt)` \|$/gm)].map((m) => [m[1], m[2]]),
);

// The copyright string (name ID 0) inside a woff2 file. The name table is
// never transformed in woff2, so it is a plain slice of the decompressed stream.
function copyright(buf) {
  const numTables = buf.readUInt16BE(12);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    throw new Error("bad UIntBase128");
  };
  const KNOWN = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep"];
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const flags = buf[p++];
    let tag;
    if ((flags & 0x3f) === 0x3f) { tag = buf.toString("latin1", p, p + 4); p += 4; }
    else tag = KNOWN[flags & 0x3f] ?? `#${flags & 0x3f}`;
    const orig = base128();
    const version = flags >> 6;
    // glyf/loca are transformed unless version is 3; every other table is transformed only if version is non-zero
    const transformed = tag === "glyf" || tag === "loca" ? version !== 3 : version !== 0;
    const length = transformed ? base128() : orig;
    tables.push({ tag, length });
  }
  const totalCompressed = buf.readUInt32BE(20);
  const data = brotliDecompressSync(buf.subarray(p, p + totalCompressed));
  let off = 0;
  for (const t of tables) {
    if (t.tag === "name") {
      const n = data.subarray(off, off + t.length);
      const count = n.readUInt16BE(2), strings = n.readUInt16BE(4);
      for (let r = 0; r < count; r++) {
        const at = 6 + r * 12;
        const [platform, , , nameID, len, start] = [0, 2, 4, 6, 8, 10].map((o) => n.readUInt16BE(at + o));
        if (nameID === 0 && platform === 3) return n.subarray(strings + start, strings + start + len).swap16().toString("utf16le");
      }
    }
    off += t.length;
  }
  throw new Error("no copyright string");
}

test("every font in fonts/ has a row in fonts/README.md", () => {
  assert.ok(fonts.length > 0);
  assert.deepEqual([...rows.keys()].sort(), fonts);
});

test("every @font-face in site.css loads a listed font", async () => {
  const css = await read("site.css");
  const used = [...css.matchAll(/@font-face\{[^}]*url\("fonts\/([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(used.length > 0);
  for (const f of used) assert.ok(rows.has(f), `${f} is loaded but not listed`);
});

for (const f of fonts) {
  test(`fonts/${f}: licence file is the OFL 1.1 and names the font's own copyright holder`, async () => {
    const lic = rows.get(f);
    assert.ok(lic, "listed in README");
    const text = await read(`fonts/${lic}`);
    assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1 - 26 February 2007/);
    assert.match(text, /each copy\s+contains the above copyright notice and this license/);
    assert.doesNotMatch(text, /\r/);
    // e.g. font: "Copyright 2017 IBM Corp. All rights reserved."; licence: "Copyright © 2017 IBM Corp. with ..."
    const inFont = copyright(await readFile(new URL(`fonts/${f}`, root)));
    const [, year, holder] = inFont.match(/Copyright (\d{4}) (.+?)(?: \(|\. All| All|$)/);
    const first = text.split("\n")[0];
    assert.match(first, new RegExp(`^Copyright (© )?${year} `), `${lic} year should be ${year}`);
    assert.ok(first.includes(holder), `${lic} should name ${holder}`);
  });
}
