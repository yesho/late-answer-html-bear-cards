#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import path from "node:path";
import { existsSync } from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";

async function loadPlaywright() {
  const requireHere = createRequire(import.meta.url);
  try {
    return requireHere("playwright");
  } catch {
    const roots = [
      process.env.PLAYWRIGHT_NODE_MODULES,
      path.join(os.homedir(), ".codex", "skills", "gstack", "node_modules"),
      path.join(os.homedir(), ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "node", "node_modules"),
    ].filter(Boolean);
    for (const root of roots) {
      const pkg = path.join(root, "playwright", "package.json");
      if (existsSync(pkg)) {
        const requireFromRoot = createRequire(pkg);
        return requireFromRoot("playwright");
      }
    }
    throw new Error("Cannot find playwright. Install it locally or run inside the Codex bundled runtime.");
  }
}

function findChromiumExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    path.join(os.homedir(), ".cache", "puppeteer", "chrome-headless-shell", "win64-143.0.7499.169", "chrome-headless-shell-win64", "chrome-headless-shell.exe"),
    path.join(os.homedir(), ".cache", "puppeteer", "chrome", "win64-143.0.7499.169", "chrome-win64", "chrome.exe"),
    path.join(os.homedir(), ".cache", "puppeteer", "chrome-headless-shell", "win64-142.0.7444.61", "chrome-headless-shell-win64", "chrome-headless-shell.exe"),
    path.join(os.homedir(), ".cache", "hyperframes", "chrome", "chrome-headless-shell", "win64-131.0.6778.85", "chrome-headless-shell-win64", "chrome-headless-shell.exe"),
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate));
}

const [htmlPathArg] = process.argv.slice(2);

if (!htmlPathArg) {
  console.error("Usage: node validate-html-cards.mjs <html-file>");
  process.exit(1);
}

const htmlPath = path.resolve(htmlPathArg);
const { chromium } = await loadPlaywright();
const executablePath = findChromiumExecutable();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const page = await browser.newPage({
  viewport: { width: 1400, height: 1800 },
  deviceScaleFactor: 1,
});

const errors = [];

try {
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  const results = await page.locator(".xhs-card").evaluateAll((cards) => cards.map((card, index) => {
    const rect = card.getBoundingClientRect();
    const cardBox = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
    const overflowing = [];
    for (const el of card.querySelectorAll("*")) {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      const hasText = (el.textContent || "").trim().length > 0;
      if (hasText && (r.left < rect.left - 1 || r.right > rect.right + 1 || r.top < rect.top - 1 || r.bottom > rect.bottom + 1)) {
        overflowing.push({
          tag: el.tagName.toLowerCase(),
          className: el.className,
          text: (el.textContent || "").trim().slice(0, 40),
        });
      }
    }
    const visual = card.querySelector(".visual-panel")?.getBoundingClientRect();
    const textBlocks = [...card.querySelectorAll(".headline, .body-copy, .bottom-callout, .panel-copy, .panel-note, h1")].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        className: el.className || el.tagName.toLowerCase(),
        text: (el.textContent || "").trim().slice(0, 40),
        left: r.left, top: r.top, right: r.right, bottom: r.bottom,
      };
    });
    const overlaps = [];
    if (visual) {
      for (const t of textBlocks) {
        const intersects = !(t.right < visual.left || t.left > visual.right || t.bottom < visual.top || t.top > visual.bottom);
        const allowed = String(t.className).includes("panel-copy") || String(t.className).includes("panel-note");
        if (intersects && !allowed) overlaps.push(t);
      }
    }
    return {
      index,
      page: card.getAttribute("data-page") || String(index + 1),
      box: cardBox,
      overflowing,
      overlaps,
      imagesMissing: [...card.querySelectorAll("img")].filter((img) => !img.complete || img.naturalWidth === 0).length,
    };
  }));

  for (const result of results) {
    if (Math.round(result.box.width) !== 1242 || Math.round(result.box.height) !== 1660) {
      errors.push(`${result.page}: expected 1242x1660, got ${Math.round(result.box.width)}x${Math.round(result.box.height)}`);
    }
    if (result.overflowing.length) {
      errors.push(`${result.page}: text overflow ${JSON.stringify(result.overflowing)}`);
    }
    if (result.overlaps.length) {
      errors.push(`${result.page}: text overlaps visual panel ${JSON.stringify(result.overlaps)}`);
    }
    if (result.imagesMissing) {
      errors.push(`${result.page}: ${result.imagesMissing} missing image(s)`);
    }
  }
} finally {
  await browser.close();
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("validation ok");
