# Fonts

All fonts here are under the SIL Open Font License 1.1. The licence asks that
every copy carries its copyright notice and the licence text, so each family
has its own file beside the fonts. The site serves them from this folder; no
font is loaded from a third party.

| File | Family and weight | Licence |
|---|---|---|
| `bricolage-400.woff2` | Bricolage Grotesque 400 | `OFL-bricolage.txt` |
| `bricolage-500.woff2` | Bricolage Grotesque 500 | `OFL-bricolage.txt` |
| `bricolage-700.woff2` | Bricolage Grotesque 700 | `OFL-bricolage.txt` |
| `bricolage-800.woff2` | Bricolage Grotesque 800 | `OFL-bricolage.txt` |
| `plexmono-400.woff2` | IBM Plex Mono 400 | `OFL-plexmono.txt` |
| `plexmono-400-italic.woff2` | IBM Plex Mono 400 italic | `OFL-plexmono.txt` |
| `plexmono-600.woff2` | IBM Plex Mono 600 | `OFL-plexmono.txt` |
| `spacegrotesk-700.woff2` | Space Grotesk 700 | `OFL-spacegrotesk.txt` |

What each family is for: Bricolage is the body text (`--disp` in `site.css`),
Plex Mono the labels, code and footer (`--mono`), Space Grotesk the wordmark
and headings (`--head`).

`bricolage-800` and `plexmono-400-italic` are declared in `site.css`, but as of
2026-12-29 no rule or page asks for weight 800 or italic, so browsers never
download them. They are kept until someone decides to remove them.

Each `@font-face` rule that loads these is at the top of `site.css`.

## Where they came from

Every file is a Latin subset (about 230 characters, ending at U+2212 or
U+2215) in woff2, the form Google Fonts serves. Space Grotesk was downloaded
that way on 2026-12-18. The other two were added before any record was kept:
Bricolage's version string carries the stamp of Google Fonts' build tool
(gftools), and Plex Mono has the same Latin character set, so both almost
certainly came from Google Fonts too, but that is inferred, not recorded.

The licence texts are the `OFL.txt` files from the `google/fonts` repository
(`ofl/bricolagegrotesque`, `ofl/ibmplexmono`, `ofl/spacegrotesk`), fetched
2026-12-29, with line endings made consistent. Their copyright lines match the
copyright stored inside each font file.

## Replacing or adding a font

1. Download the family from fonts.google.com, or the woff2 that its CSS API
   serves for the weight you need, Latin subset.
2. Save it here as `<family>-<weight>.woff2`.
3. Add or update its `@font-face` rule at the top of `site.css`.
4. If it is a new family, add its `OFL.txt` from the `google/fonts` repository
   as `OFL-<family>.txt`, and a row in the table above.
5. Run `npm test`. `test/fonts.test.mjs` fails while any font in this folder
   has no row here or its licence file is missing.

IBM Plex Mono's licence reserves the name "Plex" for unmodified versions. The
files here are Google Fonts' subsets, which keep the original name. If you
make your own subset or edit a Plex file, give the result a different family
name inside the font.
