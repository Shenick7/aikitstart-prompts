#!/usr/bin/env node
/**
 * Download categories, prompt JSON, and watermarked PDFs from aikitstart.com.
 *
 *   node scripts/fetch-category.mjs --list [search]
 *   node scripts/fetch-category.mjs <slug>
 *   node scripts/fetch-category.mjs <slug> --pdf
 *
 * Zero dependencies. Requires Node.js 18 or newer (global fetch).
 * Prompt text is CC BY 4.0 — attribute AI Starter Kit (aikitstart.com) by Shenick Jain.
 */

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = join(ROOT, "data", "categories.json");
const CATEGORIES_URL = "https://aikitstart.com/api/open/categories";
const SITE = "https://aikitstart.com";

function printHelp() {
  console.log(`aikitstart.com category fetcher (CC BY 4.0)

Usage:
  node scripts/fetch-category.mjs --list [search]
  node scripts/fetch-category.mjs <slug>
  node scripts/fetch-category.mjs <slug> --pdf

Commands:
  --list [search]  List categories. A search term matches slug, name, or group
                   (case-insensitive). Reads data/categories.json when that file
                   exists; otherwise pages through the live categories API.
  <slug>           Save the full category prompt JSON to ./<slug>.json
  <slug> --pdf     Save the watermarked PDF to ./aikitstart-<slug>-prompts.pdf

Options:
  --live           With --list, skip the local catalog and use the live API
  -h, --help       Show this help

Attribution: AI Starter Kit (aikitstart.com) by Shenick Jain.
https://aikitstart.com — Creative Commons Attribution 4.0 International.
`);
}

function parseArgs(argv) {
  const flags = new Set();
  const positionals = [];
  for (const arg of argv) {
    if (arg === "--list" || arg === "--pdf" || arg === "--live" || arg === "--help" || arg === "-h") {
      flags.add(arg);
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }
  return { flags, positionals };
}

function assertSlug(slug) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(
      `Invalid category slug "${slug}". Use the lowercase slug from --list, such as yoga.`,
    );
  }
}

async function fetchResponse(url, accept) {
  const response = await fetch(url, { headers: { accept } });
  if (!response.ok) {
    const body = await response.text();
    const detail = body.replace(/\s+/g, " ").trim().slice(0, 240);
    throw new Error(`GET ${url} failed (${response.status})${detail ? `: ${detail}` : ""}`);
  }
  return response;
}

async function loadLocalCategories() {
  const raw = await readFile(CATALOG_PATH, "utf8");
  const doc = JSON.parse(raw);
  if (!Array.isArray(doc.categories)) {
    throw new Error(`${CATALOG_PATH} is missing a categories array`);
  }
  return doc.categories;
}

async function loadLiveCategories() {
  const categories = [];
  let page = 1;
  let pages = 1;
  while (page <= pages) {
    const response = await fetchResponse(
      `${CATEGORIES_URL}?limit=100&page=${page}`,
      "application/json",
    );
    const data = await response.json();
    if (!Array.isArray(data.categories)) {
      throw new Error(`Live categories page ${page} did not include a categories array`);
    }
    const reportedPages = Number(data.pages);
    if (!Number.isFinite(reportedPages) || reportedPages < 1) {
      throw new Error(`Live categories page ${page} did not include a valid pages count`);
    }
    pages = reportedPages;
    categories.push(...data.categories);
    page += 1;
  }
  return categories;
}

function matches(category, search) {
  if (!search) return true;
  const needle = search.toLowerCase();
  return [category.slug, category.name, category.group]
    .filter((value) => value != null && value !== "")
    .some((value) => String(value).toLowerCase().includes(needle));
}

function column(value, width) {
  const text = String(value ?? "");
  if (text.length <= width) return text.padEnd(width);
  if (width <= 1) return text.slice(0, width);
  return `${text.slice(0, width - 1)}…`;
}

function printCategories(categories, search) {
  const rows = categories.filter((category) => matches(category, search));
  if (rows.length === 0) {
    console.log(search ? `No categories match "${search}".` : "No categories found.");
    return;
  }

  const slugWidth = Math.min(42, Math.max(4, ...rows.map((row) => String(row.slug).length)));
  const nameWidth = Math.min(42, Math.max(4, ...rows.map((row) => String(row.name).length)));
  console.log(
    `${column("SLUG", slugWidth)}  ${column("NAME", nameWidth)}  ${"PROMPTS".padStart(7)}  GROUP`,
  );
  for (const row of rows) {
    console.log(
      `${column(row.slug, slugWidth)}  ${column(row.name, nameWidth)}  ${String(row.promptCount).padStart(7)}  ${row.group ?? ""}`,
    );
  }
  const noun = rows.length === 1 ? "category" : "categories";
  console.log(`\n${rows.length} ${noun}${search ? ` matching "${search}"` : ""}.`);
}

async function downloadJson(slug) {
  const url = `${SITE}/api/open/prompts/${encodeURIComponent(slug)}`;
  const response = await fetchResponse(url, "application/json");
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`GET ${url} did not return JSON`);
  }
  const out = resolve(process.cwd(), `${slug}.json`);
  await writeFile(out, text.endsWith("\n") ? text : `${text}\n`);
  const count = data.count ?? (Array.isArray(data.prompts) ? data.prompts.length : "unknown");
  console.log(`Wrote ${out}`);
  console.log(`${count} prompts from ${url}`);
}

async function downloadPdf(slug) {
  const url = `${SITE}/api/prompts/${encodeURIComponent(slug)}/pdf`;
  const response = await fetchResponse(url, "application/pdf");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 5 || bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new Error(`GET ${url} did not return a PDF (${bytes.length} bytes)`);
  }
  const out = resolve(process.cwd(), `aikitstart-${slug}-prompts.pdf`);
  await writeFile(out, bytes);
  console.log(`Wrote ${out}`);
  console.log(`${bytes.length} bytes from ${url}`);
}

async function main() {
  const argv = process.argv.slice(2);
  const { flags, positionals } = parseArgs(argv);

  if (flags.has("--help") || flags.has("-h") || argv.length === 0) {
    printHelp();
    process.exit(flags.has("--help") || flags.has("-h") ? 0 : 1);
  }

  if (flags.has("--list")) {
    if (flags.has("--pdf")) throw new Error("--pdf cannot be combined with --list");
    const search = positionals.join(" ").trim();
    let source = "data/categories.json";
    let categories;
    if (flags.has("--live")) {
      source = CATEGORIES_URL;
      categories = await loadLiveCategories();
    } else {
      try {
        categories = await loadLocalCategories();
      } catch (error) {
        if (error && error.code === "ENOENT") {
          source = CATEGORIES_URL;
          categories = await loadLiveCategories();
        } else {
          throw error;
        }
      }
    }
    console.error(`Source: ${source} (${categories.length} categories)`);
    printCategories(categories, search);
    return;
  }

  if (flags.has("--live")) throw new Error("--live is only valid with --list");
  if (positionals.length !== 1) throw new Error("Provide exactly one category slug.");

  const slug = positionals[0];
  assertSlug(slug);
  if (flags.has("--pdf")) {
    await downloadPdf(slug);
  } else {
    await downloadJson(slug);
  }
}

main().catch((error) => {
  console.error(error && error.message ? error.message : error);
  process.exit(1);
});
