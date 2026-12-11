# aikitstart.com — World's Largest AI Prompt Collection (Open Source)

Official open-source companion to [aikitstart.com](https://aikitstart.com), the World's Largest AI Prompt Collection. This repository publishes a verified category catalog, a small download script, and copy-paste access to the public read-only feeds.

The prompt collection is by **Shenick Jain** and is released under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). The live site is the source of truth. `data/categories.json` is a point-in-time snapshot.

## Quick links

- [aikitstart.com](https://aikitstart.com)
- [Browse prompts](https://aikitstart.com/prompts)
- [Open-source feeds and MCP](https://aikitstart.com/open-source)
- [Hugging Face starter dataset](https://huggingface.co/datasets/Shenick7/aikitstart-prompts-starter)
- [Kaggle starter dataset](https://www.kaggle.com/datasets/shenickjain/aikitstart-prompts-starter)

## Starter Datasets (51,250 Prompts, CC BY 4.0)

The same starter sample is published in two places. Each dataset contains **51,250 unique prompts** across **50 categories** (1,025 prompts each, covering all 14 groups), in JSONL and CSV, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- **Hugging Face:** [Shenick7/aikitstart-prompts-starter](https://huggingface.co/datasets/Shenick7/aikitstart-prompts-starter)
- **Kaggle:** [shenickjain/aikitstart-prompts-starter](https://www.kaggle.com/datasets/shenickjain/aikitstart-prompts-starter)

| File | What it holds |
| --- | --- |
| `aikitstart-prompts-starter.jsonl` | One JSON object per line (51,250 rows) |
| `aikitstart-prompts-starter.csv` | The same rows as CSV, with a header (51,250 rows) |

| Field | Meaning |
| --- | --- |
| `id` | Stable prompt id, unique in the file |
| `category_slug` | Category slug on aikitstart.com |
| `category_name` | Human-readable category name |
| `category_group` | One of the 14 groups |
| `title` | Prompt title |
| `prompt` | Prompt text, ready to paste into an AI tool |
| `source_url` | Category page on aikitstart.com |
| `license` | Always `CC-BY-4.0` |

Every `id` and every prompt text is unique. The 50 categories were drawn from the full catalog so that all 14 groups are represented, and each chosen category is included in full (1,025 prompts, with no filtering or rewriting).

The full **10.5M+** library across **10,201 categories** is available live on [aikitstart.com](https://aikitstart.com), via the [JSON feeds](#public-json-api), and via [`/api/mcp`](https://aikitstart.com/api/mcp). The counts in [Live library](#live-library) are the 11 December 2026 reading (10,509,070 prompts in 10,201 categories). Use `get_library_stats` when you need the current total.

## Live library

Stats below come from a live `tools/call` of `get_library_stats` on `POST https://aikitstart.com/api/mcp`, read on 11 December 2026:

| Field | Value |
| --- | ---: |
| `totalPrompts` | 10,509,070 |
| `completeCategories` | 10,201 |

`data/categories.json` was fetched at `2026-12-11T16:56:25.170Z` from `https://aikitstart.com/api/open/categories`. It contains **10,201** categories. The sum of each category's `promptCount` is **10,458,075**.

`completeCategories` matches this snapshot. The prompt sum is lower than live `totalPrompts` by **50,995**. Use `get_library_stats` when you need the current library total.

## Public JSON API

The feeds are read-only, send `Access-Control-Allow-Origin: *`, and include the CC BY 4.0 license and attribution on every response.

| Feed | Method and path |
| --- | --- |
| Category catalog | `GET /api/open/categories` |
| Every prompt in a category | `GET /api/open/prompts/[category]` |
| Search categories and prompts | `GET /api/open/search?q=` |

`GET /api/open/categories` is paginated. `limit` maxes out at 100. Follow `pages` or `nextUrl` until the catalog is complete. The snapshot in this repo was built with `limit=100` across all 103 pages.

`GET /api/open/search` requires `q` of at least 2 characters.

```bash
curl "https://aikitstart.com/api/open/categories?limit=100&page=1"

curl "https://aikitstart.com/api/open/prompts/yoga"

curl "https://aikitstart.com/api/open/search?q=yoga"
```

A category page on the site is `https://aikitstart.com/prompts/<slug>`.

## Watermarked PDF downloads

Each category has a watermarked PDF. The file is built on request, carries an `aikitstart.com` watermark, and uses a name like `aikitstart-yoga-prompts.pdf`.

```bash
curl -L -o aikitstart-yoga-prompts.pdf "https://aikitstart.com/api/prompts/yoga/pdf"
```

`GET /api/prompts/[category]/pdf`

## Read-only MCP server

The Model Context Protocol endpoint is Streamable HTTP JSON-RPC 2.0 at [https://aikitstart.com/api/mcp](https://aikitstart.com/api/mcp). It has no login and no write tool. Send `initialize`, `tools/list`, and `tools/call`.

| Tool | What it does |
| --- | --- |
| `search_prompts` | Search prompts or categories by keyword. Requires `query` (at least 2 characters). Optional `limit` from 1 to 20 (default 10). |
| `list_categories` | Browse categories with slug, name, prompt count, and URLs. Optional `page` and `limit` (limit max 100, default 50). |
| `get_category_prompts` | Fetch one page of prompts for a category slug. Requires `category`. Optional `page` and `limit` (limit max 100, default 25). |
| `get_library_stats` | Return the live `totalPrompts` and `completeCategories` counts. |

### Cursor

Add this to Cursor MCP settings (`~/.cursor/mcp.json`, or `.cursor/mcp.json` in a project):

```json
{
  "mcpServers": {
    "aikitstart": {
      "url": "https://aikitstart.com/api/mcp"
    }
  }
}
```

### Claude Desktop

Newer Claude apps accept the same `url` form. When Claude Desktop only accepts a local command, use the `mcp-remote` bridge in `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "aikitstart": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://aikitstart.com/api/mcp"]
    }
  }
}
```

### Windsurf

Windsurf and Devin Desktop read a remote server from `serverUrl`. Open the MCP config from the app so you edit the file that build actually loads (often `~/.codeium/windsurf/mcp_config.json` on older Windsurf, or `~/.config/devin/mcp_config.json` on current Cascade / Devin Desktop):

```json
{
  "mcpServers": {
    "aikitstart": {
      "serverUrl": "https://aikitstart.com/api/mcp"
    }
  }
}
```

Refresh the MCP panel after saving. Tool results include the CC BY 4.0 credit and links back to https://aikitstart.com.

## Category groups

Computed from `data/categories.json` (`fetched_at` `2026-12-11T16:56:25.170Z`). Prompt totals are the sum of `promptCount` inside each group.

| Group | Categories | Prompts |
| --- | ---: | ---: |
| More | 6,532 | 6,696,325 |
| Learn | 711 | 728,775 |
| Create | 431 | 441,775 |
| Food | 357 | 365,925 |
| Work | 350 | 358,750 |
| Everyday life | 338 | 346,450 |
| Travel | 314 | 321,850 |
| Health | 272 | 278,800 |
| Money | 253 | 260,350 |
| Home | 231 | 236,775 |
| Sports | 175 | 179,375 |
| Family | 110 | 112,750 |
| Faith & festivals | 93 | 95,325 |
| Animals | 34 | 34,850 |
| **Total** | **10,201** | **10,458,075** |

## Category catalog

`data/categories.json` holds every category returned by the public catalog at fetch time:

```json
{
  "fetched_at": "2026-12-11T16:56:25.170Z",
  "source": "https://aikitstart.com/api/open/categories",
  "license": "CC BY 4.0",
  "total_categories": 10201,
  "categories": []
}
```

Each category includes `slug`, `name`, `promptCount`, `group`, `url`, `promptsUrl`, and `pdfUrl`.

## CLI

`scripts/fetch-category.mjs` is a zero-dependency Node.js (ESM) script. It needs Node.js 18 or newer.

```bash
node scripts/fetch-category.mjs --list
node scripts/fetch-category.mjs --list yoga
node scripts/fetch-category.mjs --list yoga --live
node scripts/fetch-category.mjs yoga
node scripts/fetch-category.mjs yoga --pdf
```

| Command | Result |
| --- | --- |
| `--list [search]` | Prints matching categories from `data/categories.json`. If that file is missing, the script pages the live categories API instead. `--live` always uses the API. Search matches slug, name, or group. |
| `<slug>` | Downloads the full category JSON from `https://aikitstart.com/api/open/prompts/<slug>` to `./<slug>.json`. |
| `<slug> --pdf` | Downloads the watermarked PDF from `https://aikitstart.com/api/prompts/<slug>/pdf` to `./aikitstart-<slug>-prompts.pdf`. |

Downloaded JSON and PDF files are written to the current working directory. They are not part of this repository.

## Attribution and license

This collection is licensed under the Creative Commons Attribution 4.0 International License (CC BY 4.0). You can copy, share, and adapt the prompts, including for commercial work, when you give appropriate credit and link back.

Credit **aikitstart.com** by **Shenick Jain**:

> AI Starter Kit (aikitstart.com) by Shenick Jain — World's Largest AI Prompt Collection. https://aikitstart.com. Licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).

- License text: [LICENSE](LICENSE)
- License deed: https://creativecommons.org/licenses/by/4.0/
- Canonical attribution used by the API: AI Starter Kit (aikitstart.com) — World's Largest AI Prompt Collection

The prompts are starting points for AI tools. They are not legal, medical, or financial advice. Credit does not mean that AI Starter Kit or Shenick Jain endorses a downstream product.

The text of the Creative Commons license in `LICENSE` is the [CC BY 4.0 legal code](https://creativecommons.org/licenses/by/4.0/legalcode.txt). Creative Commons is not a party to the license of this prompt collection. The license text itself is dedicated to the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
