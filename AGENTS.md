# Tokopedia Product Tracker — AI Agent Context

> **For AI coding assistants (GitHub Copilot, Claude, GPT, etc.)**
> This is the single source of truth for this codebase. Read fully before making any change.
> File name `AGENTS.md` follows the OpenAI/Anthropic agent convention for auto-discovery.

---

## Project Identity

| Field           | Value                                              |
|-----------------|----------------------------------------------------|
| Name            | Tokopedia Product Tracker (TPT)                   |
| Type            | Chrome/Edge Browser Extension — Manifest V3        |
| Target site     | https://tokopedia.com (Indonesian e-commerce)      |
| Stack           | Vanilla JS + CSS, no build step, no npm            |
| DOM prefix      | All CSS classes and IDs use `tpt-` to avoid Tokopedia collisions |
| Locale          | Indonesian (`id-ID`) for dates and number formats  |
| Load method     | `chrome://extensions` → Load unpacked              |

---

## File Map

```
tokopedia-tracker/
├── manifest.json     MV3 config: permissions, host_permissions, content_scripts
├── content.js        Injected into every Tokopedia tab — scraper + floating UI
├── overlay.css       All styles for content.js UI (FABs, panel, modal, toast)
├── background.js     Service worker — storage init + badge counter + tab opener
├── popup.html        Full-page tab opened by "Daftar" button — product table
├── popup.js          Logic for popup.html (load, sort, detail modal, delete)
├── icons/            icon16.png  icon48.png  icon128.png
├── AGENTS.md         ← you are here (AI context file)
└── README.md         Public-facing project documentation
```

---

## Architecture

```
Tokopedia Tab
│
├── content.js  (injected at document_idle)
│   ├── isProductPage()        URL guard — only activates on product detail pages
│   ├── scrapePage()           Reads DOM → returns Product object
│   ├── waitForPageReady()     MutationObserver — disables +Add until h1 appears
│   ├── handleAdd()            Loading state → scrape → saveProduct → toast
│   ├── Floating UI (DOM)
│   │   ├── #tpt-root          Fixed FAB container (bottom-right)
│   │   │   ├── .tpt-fab-add   "+Add" button  (green, disabled while loading)
│   │   │   └── .tpt-fab-list  "Daftar" button + badge count
│   │   ├── #tpt-panel         Slide-up panel (legacy — tab now used instead)
│   │   └── #tpt-modal         Detail modal overlay
│   └── SPA observer           MutationObserver watches URL changes (pushState)
│
├── overlay.css  (scoped styles for content.js UI)
│
└── chrome.storage.local["tpt_products"]  ← shared state
         │
         ├── background.js  (service worker)
         │   ├── On install: sets tpt_products = []
         │   ├── chrome.storage.onChanged → updates toolbar badge
         │   └── onMessage "tpt_open_list" → chrome.tabs.create(popup.html)
         │
         └── popup.html + popup.js  (opened as full browser tab)
             ├── Loads tpt_products from storage
             ├── Renders CSS Grid table with sortable columns
             ├── Per-row: Detail modal + Hapus (delete) button
             └── Row click → opens product URL in new tab
```

**Critical constraint:** `content.js`, `background.js`, and `popup.js` run in **isolated
JS contexts**. They share state only via `chrome.storage.local`. Never import or call
functions across these files directly.

---

## Data Model

Storage key: `chrome.storage.local["tpt_products"]` — `Array<Product>`, newest first.

```js
{
  id:            string,   // genId() → base36 timestamp + random  e.g. "lrz8ab3f2"
  productName:   string,   // Scraped product title
  storeName:     string,   // Seller/shop name
  kategori:      string,   // Product category e.g. "Mouse Gaming" — from info panel li
  price:         string,   // Formatted "Rp 125.000" (id-ID locale)
  overallRating: string,   // e.g. "4.8" or "N/A"
  totalReviews:  string,   // e.g. "25.251 rating • 12.806 ulasan" or "N/A"
  star1:         number | "N/A",  // Count of 1-star reviews
  star2:         number | "N/A",  // Count of 2-star reviews
  star3:         number | "N/A",  // Count of 3-star reviews
  star4:         number | "N/A",  // Count of 4-star reviews
  star5:         number | "N/A",  // Count of 5-star reviews
  url:           string,   // Clean product URL (UTM params stripped)
  savedAt:       string,   // ISO 8601 timestamp
}
```

**Deduplication:** `saveProduct()` checks `p.url === product.url` → returns
`{ duplicate: true }` without overwriting. Ordering: `products.unshift(product)`.

---

## content.js — Key Functions

| Function | Signature | Purpose |
|---|---|---|
| `isProductPage()` | `() → bool` | URL match: has 2+ path segments, not /search, /discovery, or / |
| `scrapePage()` | `() → Product` | DOM scraper — returns full Product object |
| `getProducts()` | `async () → Product[]` | Reads storage, returns `[]` if empty |
| `saveProduct(p)` | `async (Product) → {duplicate, product}` | Deduplicates by URL, unshifts |
| `deleteProduct(id)` | `async (string) → void` | Filters by id, writes back |
| `showToast(msg, type, ms)` | — | Injects `.tpt-toast` div. Types: `success` `error` `info` |
| `handleAdd(btn)` | `async (HTMLElement)` | Full add flow: loading state → 1500ms delay → scrape → save → toast |
| `waitForPageReady(addBtn)` | `(HTMLElement)` | Disables +Add with spinner; MutationObserver enables on h1 found; 6s safety timeout |
| `updateBadge()` | `async ()` | Updates `#tpt-badge` count pill on Daftar FAB |
| `init()` | `()` | Creates all DOM for #tpt-root, #tpt-panel, #tpt-modal; wires events |

---

## Scraper Strategy — `scrapePage()`

Selectors are tried in this priority order (most stable → least stable):

1. **`data-testid` attributes** — set by Tokopedia devs, survive CSS class regens
2. **Named CSS classes** — e.g. `css-1os9jjn` — brittle, drift on each Tokopedia deploy
3. **Semantic fallbacks** — `h1`, `document.title` — last resort

### Key `data-testid` values (current)

```
lblPDPDetailProductName         product title h1
lblPDPDetailProductPrice        main price display
llbPDPFooterShopName            store/shop name
lblPDPDetailProductRatingNumber overall rating e.g. "4.8"
lblPDPDetailProductRatingCounter review count e.g. "25251 rating • 12806 ulasan"
lblPDPInfoProduk                info panel <ul> (Kondisi, Berat, Kategori, Etalase…)
lblPDPDescriptionProduk         product description block
```

### Star count scraper

Uses `data-unify="ProgressBar"` (Tokopedia design-system attribute — very stable).
Each rating row contains: `[star SVG] [<span>5</span>] [ProgressBar] [<span>(22005)</span>] [<span>87.15%</span>]`

```js
document.querySelectorAll('[data-unify="ProgressBar"]').forEach((pb) => {
  const row = pb.parentElement;
  const spans = Array.from(row.querySelectorAll('span'));
  const starSpan  = spans.find((sp) => /^[1-5]$/.test(sp.textContent.trim()));
  const countSpan = spans.find((sp) => /^\(\d[\d.,]*\)$/.test(sp.textContent.trim()));
  if (!starSpan || !countSpan) return;
  const s = parseInt(starSpan.textContent.trim());
  const n = parseCount(countSpan.textContent.trim().replace(/[()]/g, ""));
  if (n !== null) starCounts[`star${s}`] = n;
});
```

### Kategori scraper

```js
for (const li of document.querySelectorAll('[data-testid="lblPDPInfoProduk"] li')) {
  const labelSpan = li.querySelector('span:first-child');
  if (labelSpan && labelSpan.textContent.trim() === 'Kategori:') {
    const el = li.querySelector('b') || li.querySelector('a');
    if (el) kategori = el.textContent.trim();
    break;
  }
}
```

---

## popup.html — Table Layout

The popup opens as a **full browser tab** (not a 340px popup). Layout: CSS Grid table.

```
Grid columns (8 total):
minmax(100px,140px)  Toko       — store name, green, bold
minmax(130px,1fr)    Produk     — product name, 2-line clamp, 11px
minmax(85px,115px)   Harga      — price, green bold
80px                 Review     — overall rating, centered, amber
70px                 1★         — 1-star count, RED if > 0, centered
70px                 5★         — 5-star count, centered
minmax(90px,130px)   Kategori   — category text, truncated
minmax(110px,auto)   Aksi       — Detail + Hapus buttons
```

Columns 4–6 (Review, 1★, 5★) have `justify-content: center` in headers.
`min-width: 920px` on `#product-list`; `.content` has `overflow-x: auto`.

---

## popup.js — Key Patterns

### Number formatting (`fmtNum`)
```js
// 1000 → "1k",  22005 → "22k",  1500000 → "1.5M",  "N/A" → "N/A"
function fmtNum(val) { ... }
```

### Sorting
Module-level state: `let sortKey = null; let sortDir = 1;` (1=ASC, -1=DESC)

`getSortValue(p, key)` handles type-aware extraction:
- `price` → strips non-digits, parseInt
- `star1`–`star5` → parseInt, `Infinity` for N/A (sorts last)
- `overallRating` → parseFloat
- everything else → `toLowerCase()` string

### Conditional star color
```js
// 1★ cell is red only when value > 0:
`class="item-star${parseInt(p.star1) > 0 ? ' item-star-1' : ''}"`
```

### Security
All scraped/user data is passed through `escHtml()` before any `innerHTML` insertion.
`modal-url` anchor uses `rel="noopener"`.

---

## overlay.css — Layout Rules

```css
#tpt-root   { position: fixed; bottom: 28px; right: 28px; z-index: 2147483647; }
#tpt-panel  { position: fixed; bottom: 110px; right: 28px; width: 420px; }
#tpt-modal  { position: fixed; inset: 0; }
```

All z-indices: `2147483647` (max int32) — renders above Tokopedia's own UI layers.

FAB states:
- `.tpt-fab-add` — solid `#00c012`, `:hover` → `#00a010`
- `.tpt-fab-add:disabled` — grey, `cursor: not-allowed`
- `.tpt-loading` + `.tpt-spinner` — animated while saving

---

## background.js

```js
// On install: initialize empty storage
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["tpt_products"], (r) => {
    if (!r.tpt_products) chrome.storage.local.set({ tpt_products: [] });
  });
});

// Badge: update count on any storage change
chrome.storage.onChanged.addListener((changes) => { ... });

// Tab opener: content.js sends this to open the list as a tab
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "tpt_open_list") {
    chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") });
  }
});
```

---

## Tokopedia URL Patterns

```
Product page:   tokopedia.com/{store-slug}/{product-slug}
                tokopedia.com/{store}/p/{id}
NOT product:    tokopedia.com/search?...
NOT product:    tokopedia.com/discovery/...
NOT product:    tokopedia.com/   (home)
```

`isProductPage()` regex: path must have 2+ segments, exclude `/search`, `/discovery`, `/`.

---

## Development Workflow

```bash
# No build step. Edit files directly.

# Load extension:
# 1. chrome://extensions/
# 2. Enable "Developer mode" toggle (top right)
# 3. Click "Load unpacked" → select tokopedia-tracker/ folder

# After editing any JS or CSS:
# - Click ↺ on the extension card in chrome://extensions/
# - Hard-refresh Tokopedia tab (Ctrl+Shift+R)

# DevTools contexts (3 separate windows):
# - content.js  →  F12 on the Tokopedia tab → Console
# - background  →  chrome://extensions/ → "Service Worker" link → Inspect
# - popup.js    →  Right-click extension toolbar icon → "Inspect popup"
#                  OR open popup.html as a tab, then F12 normally

# Inspect storage:
# - background DevTools → Application tab → Storage → Local Storage
```

---

## Coding Rules (Enforce Always)

1. **No build tools.** Vanilla JS + CSS only. No Webpack, Vite, TypeScript, npm.
2. **No external CDNs or remote resources.** Extension must work fully offline.
3. **Manifest V3 only.** No `background.page`, no persistent background pages.
4. **`tpt-` prefix on all CSS classes and DOM IDs** injected by content.js.
5. **`escHtml()` on every scraped/user value before innerHTML.** No exceptions.
6. **`data-testid` selectors first** in every scraper fallback chain — never remove old fallbacks, only prepend better ones.
7. **Never write to `chrome.storage.local` keys other than `tpt_products`** without updating this file.
8. **Never call `chrome.storage.local` directly in UI rendering code.** Always use the async wrapper functions (`getProducts`, `saveProduct`, `deleteProduct`).

---

## Adding a New Scraped Field — Checklist

- [ ] Add selector to `scrapePage()` in `content.js` (`data-testid` first, fallbacks after)
- [ ] Add field to the **Data Model** table in this file
- [ ] Add field to returned object in `scrapePage()`
- [ ] Render in the popup table row template in `popup.js`
- [ ] Add a column header `<div data-sort="fieldName">` in `popup.html`
- [ ] Update `grid-template-columns` in `popup.html` for the new column
- [ ] Add `getSortValue` case in `popup.js` if numeric sort is needed
- [ ] Render in the Detail modal (`#detail-modal` in `popup.html` + `popup.js`)

---

## Known Issues

| Issue | Priority | Notes |
|---|---|---|
| Star counts may be N/A if review section not yet scrolled into view | Medium | `waitForPageReady` only waits for product title, not review section |
| CSS class selectors drift on Tokopedia deployments | Low | Mitigated by `data-testid` priority — monitor after TPT deploys |
| No CSV/export feature | Medium | Planned next |
| Per-product re-scrape/update button | Low | Planned |
| Panel (content.js) is legacy UI | Low | `Daftar` now opens popup.html as tab; panel code remains but unused entry point |
