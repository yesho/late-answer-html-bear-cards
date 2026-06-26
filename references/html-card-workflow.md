# HTML Card Workflow

Use this workflow to build "迟到的答案" cards with deterministic text and polished HTML layout.

## 1. Page Plan

Default 10-page rhythm:

```text
01 cover: social hook + central metaphor
02 setup: introduce story world
03 first failure / wrong intuition
04 feedback signal
05 repeated local adjustment
06 turn: what the character realizes
07 reveal: concept name + one-sentence definition
08 mechanism: process / formula / diagram
09 mapping: story element -> concept element
10 lesson: final insight and real-world meaning
```

Keep every page to one idea. The HTML template can carry strong typography, but it cannot rescue a page with too much text.

## 2. Bear Asset Generation

Use imagegen to create one fresh illustration per page for the current article. The final HTML will add all text. Do not reuse final bear images from older articles; older images may be inspected only as style references.

Prompt pattern:

```text
Use the bear reference image only to preserve character identity.

Create one clean illustration asset for a Chinese Xiaohongshu concept card.

Bear identity:
cream/off-white cute study bear, round soft body, small round ears, tiny dot eyes, small oval nose, gentle small smile, small backpack, clear black hand-drawn outline, soft plush/sketch texture, cute but not childish.

Action:
{page-specific action}

Scene object:
{one simple metaphor object}

Background:
transparent PNG preferred. If not possible, use one perfectly flat `#faf9f5` background with no shadow, gradient, texture, floor plane, or paper rectangle; the asset must blend into the HTML visual panel.

Composition:
single bear scene, generous whitespace, no text, no letters, no numbers, no logo, no watermark. Suitable for placement inside a rounded ivory HTML card panel.

Avoid:
multiple animals, panda, black bear, human, robot, sticker sheet, emoji style, dense background, accidental text, white square background, mismatched paper color, cast shadows that reveal the image boundary.
```

Save assets under:

```text
dist/<slug>-html-bear/assets/
```

## 3. HTML Creation

Use:

- `assets/templates/cover-card.html` for page 1.
- `assets/templates/body-card.html` for the remaining pages.

Recommended editing pattern:

1. Copy the template into `dist/<slug>-html-bear/pages/01.html`.
2. Replace all `{{...}}` placeholders.
3. Use absolute or page-relative image paths that Chromium can load.
4. Repeat for each page, or combine all cards in one `deck.html`.

Important CSS constraints:

- By default, `.visual-panel` contains only the bear image and a plain text note/caption. Avoid SVG-like diagrams, axes, node-link drawings, decorative chips, wires, and complex CSS geometry in the panel unless the user explicitly asks for a diagram.
- Express concepts with concise DOM text and simple tables when needed, rather than hand-built graphical primitives.
- Before final export, visually check that the bear image background blends with the panel and does not show a white rectangle.
- `.xhs-card` must be exactly `1242px x 1660px`.
- Keep headline max width below the illustration panel.
- Use `line-height` around `1.05-1.18` for display text.
- Keep `.visual-panel` below the cover headline with at least `56px` vertical gap.
- Prefer `Noto Serif SC` or system serif for display Chinese; use `Noto Sans SC` or system sans for badges and captions.

## 4. Rendering

From the workspace:

```bash
node <skill-dir>/scripts/render-html-cards.mjs dist/<slug>-html-bear/pages/deck.html dist/<slug>-html-bear
```

The script screenshots every `.xhs-card` element and names output files by:

1. `data-filename`, if present
2. `data-page`, if present
3. element order

The script first tries local `playwright`, then known Codex/gstack bundled paths. If Chromium cannot be found, set:

```bash
PLAYWRIGHT_NODE_MODULES=<path-to-node_modules>
PLAYWRIGHT_CHROMIUM_EXECUTABLE=<path-to-chrome-or-headless-shell>
```

## 5. Validation

Run:

```bash
node <skill-dir>/scripts/validate-html-cards.mjs dist/<slug>-html-bear/pages/deck.html
```

Fix:

- wrong dimensions
- overflowing text
- text outside the card
- text overlapping images
- missing image assets

Then re-render.
