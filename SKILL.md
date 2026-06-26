---
name: late-answer-html-bear-cards
description: Generate Chinese Xiaohongshu carousel cards for "迟到的答案" concept fables using an HTML/CSS template screenshot workflow. Use when Codex needs to turn a hidden-concept 寓言/知识故事 into 8-12 vertical social images with deterministic Chinese text, polished cover/body templates, a recurring study bear illustration, per-page HTML files, and PNG export via Playwright screenshots instead of Python canvas compositing or one-shot imagegen full-card generation.
---

# Late Answer HTML Bear Cards

Create Xiaohongshu-ready carousel images for **迟到的答案** with this pipeline:

```text
story markdown -> page plan -> bear pose images -> per-page HTML -> Playwright screenshots -> PNG cards
```

This skill is the preferred balance between visual polish and text reliability:

- Use image generation only for the bear/scene illustration assets. Generate fresh page-specific assets for the current article; do not reuse bear assets from previous articles as final artwork.
- Use HTML/CSS for Chinese text, hierarchy, panels, spacing, and final composition.
- Use Playwright element screenshots to export final PNGs.
- Do not use Python canvas composition as the final layout engine.
- Do not ask imagegen to render final Chinese body text.

## Resources

- `assets/bear-character-reference-v1.png`: canonical bear identity reference for generating per-page bear/scene assets.
- `assets/templates/cover-card.html`: single-card cover template.
- `assets/templates/body-card.html`: single-card inner-page template.
- `scripts/render-html-cards.mjs`: screenshot `.xhs-card` elements from an HTML file into PNGs.
- `scripts/validate-html-cards.mjs`: check card dimensions, overflow, and obvious text/image collisions.
- `references/html-card-workflow.md`: detailed workflow and implementation notes.

Read `references/html-card-workflow.md` before building a new carousel.

## Visual Contract

- Default card size: `1242 x 1660` px, 3:4 portrait.
- Use one `.xhs-card` element per page.
- Page number only: `01/10`, `02/10`, etc. No `001`.
- Brand text: `迟到的答案` at top-right.
- Background: warm paper `#f5f4ed`, ivory panels `#faf9f5`, ink blue `#1B365D`, warm grays.
- Typography: large Chinese serif display headline, readable sans labels, generous whitespace.
- Cover: stronger Xiaohongshu stopping power, bold headline, blue punchline, lower rounded illustration panel.
- Body pages: calmer editorial rhythm, one idea per page, clear text/illustration separation.
- Bear: recurring cream-colored study bear, backpack, dot eyes, small oval nose, gentle smile; one meaningful action per page. Each page needs a newly generated bear/scene asset based on that page's action and motif; older article assets are reference-only and must not be used as final page art.
- Illustration background: transparent PNG preferred. If transparency is not available, the generated background must be a single flat color that exactly matches the HTML visual panel (`#faf9f5`) or is locally removed to alpha. No visible white square, shadowed paper, gradient, floor plane, or mismatched backdrop inside `.visual-panel`.
- Visual panel simplicity: default to one bear/scene image plus plain HTML text. Do not add ad hoc SVG-like diagrams, node/edge graphics, decorative chips, axes, wires, or complex CSS illustration elements inside `.visual-panel` unless the user explicitly asks for a diagram page.

## Workflow

1. Read the article and identify the hidden concept, story arc, reveal, metaphor table, and final insight.
2. Choose 8-12 pages. Default to 10 for a full article.
3. Create a page plan:
   - `page_number`
   - `role` such as cover, setup, feedback, iteration, reveal, mapping, lesson
   - `title`
   - short `body`
   - optional `badge`, `callout`, `footer`
   - bear action and scene motif
4. Generate one fresh bear/scene asset per page using imagegen, with no text in the illustration. Do not reuse final bear PNGs from previous articles; use them only as style references if needed.
5. Create one HTML file per page, or one deck HTML containing multiple `.xhs-card` elements.
   - Use `cover-card.html` for page 1.
   - Use `body-card.html` for pages 2-N.
   - Replace placeholders with real text and image paths.
6. Render screenshots:

```bash
node <skill>/scripts/render-html-cards.mjs <deck-or-page.html> <output-dir>
```

7. Validate layout:

```bash
node <skill>/scripts/validate-html-cards.mjs <deck-or-page.html>
```

8. Inspect cover, reveal page, metaphor page, final lesson page, and a contact sheet if created.
9. Save:

```text
dist/<slug>-html-bear/
  01.png
  02.png
  ...
  pages/
    01.html
    02.html
  assets/
    01-bear.png
    ...
  post-copy.md
```

## HTML Rules

- Use actual text in HTML, not text embedded in the bear image.
- Put final Chinese copy in DOM elements so it remains crisp.
- Set stable dimensions for all major blocks.
- Use `overflow: hidden` only on decorative wrappers, not text blocks.
- Keep each page's visible text short enough to fit without scaling by viewport width.
- Avoid nested cards. Use one main illustration panel plus unframed text areas.
- Use local image paths with forward slashes or absolute file URLs when needed.
- Keep the bear scene inside a predictable `.visual-panel`.
- Keep `.visual-panel` structurally simple: one image area and one plain text note/caption. Use pure HTML text for meaning; avoid custom SVG/diagram primitives in the image panel by default.
- Make the image blend with the panel: transparent-background asset preferred, or exact panel-color background. Reject assets with visible white rectangles or mismatched background blocks.

## Screenshot Rules

- Screenshot each `.xhs-card` element, not the full browser viewport.
- Use `deviceScaleFactor: 1` and export PNG.
- Do not crop or resize after screenshot unless the user asks for another platform size.
- If Playwright is missing, use the bundled Codex Node runtime if available; otherwise tell the user the dependency needed.

## Quality Gate

Pass only when:

- All PNGs are `1242 x 1660`.
- Chinese text is sharp and correct.
- Page number and brand are correct.
- No text overlaps the bear or image panel.
- Cover is more attractive than a plain document page.
- Body pages remain quiet and readable.
- Bear appears on every page in a different newly generated, article-specific relevant pose.
- Bear/scene images visually blend into the panel background; no visible white image box or mismatched backdrop.
- Visual panels remain simple and readable, with no accidental overlap from CSS-drawn diagrams or decorative geometry.
- Final cards were produced from HTML screenshots.

If a page fails, edit the HTML/CSS first, then re-screenshot. Regenerate only the bear asset if the illustration itself is wrong.
