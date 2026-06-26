#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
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

const [htmlPathArg, outDirArg] = process.argv.slice(2);

if (!htmlPathArg || !outDirArg) {
  console.error("Usage: node render-html-cards.mjs <html-file> <output-dir>");
  process.exit(1);
}

const htmlPath = path.resolve(htmlPathArg);
const outDir = path.resolve(outDirArg);
await fs.mkdir(outDir, { recursive: true });

function normalizeOutputFilename(rawName, fallbackName) {
  const raw = String(rawName || fallbackName || "").trim();
  if (!raw) {
    throw new Error("Output filename cannot be empty.");
  }

  const filename = raw.toLowerCase().endsWith(".png") ? raw : `${raw}.png`;
  const unsafeReason = [
    path.isAbsolute(filename) ? "absolute paths are not allowed" : "",
    /^[a-zA-Z]:/.test(filename) ? "drive-qualified paths are not allowed" : "",
    /[\\/]/.test(filename) ? "path separators are not allowed" : "",
    filename.includes("..") ? "parent-directory segments are not allowed" : "",
    /[<>:"|?*\x00-\x1F]/.test(filename) ? "reserved characters are not allowed" : "",
  ].find(Boolean);

  if (unsafeReason) {
    throw new Error(`Unsafe data-filename "${raw}": ${unsafeReason}. Use a plain filename such as "01.png".`);
  }

  return filename;
}

function outputPathInsideDirectory(directory, filename) {
  const target = path.resolve(directory, filename);
  const relative = path.relative(directory, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Refusing to write outside output directory: ${target}`);
  }
  return target;
}

const { chromium } = await loadPlaywright();
const executablePath = findChromiumExecutable();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const page = await browser.newPage({
  viewport: { width: 1400, height: 1800 },
  deviceScaleFactor: 1,
});

try {
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  const cards = await page.locator(".xhs-card").all();
  if (!cards.length) {
    throw new Error("No .xhs-card elements found.");
  }

  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i];
    const meta = await card.evaluate((el, index) => ({
      filename: el.getAttribute("data-filename"),
      page: el.getAttribute("data-page"),
      index,
    }), i);
    const fallback = meta.page ? `${meta.page.replaceAll("/", "-")}.png` : `${String(i + 1).padStart(2, "0")}.png`;
    const filename = normalizeOutputFilename(meta.filename, fallback);
    const outPath = outputPathInsideDirectory(outDir, filename);
    await card.screenshot({ path: outPath, type: "png" });
    console.log(outPath);
  }
} finally {
  await browser.close();
}
