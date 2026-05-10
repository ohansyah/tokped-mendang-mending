# Tokped Mendang Mending

Tokopedia product listing untuk mempermudah pembandingkan produk, harga, rating, distribusi ulasan, dan kategori. Semua tersimpan lokal di browser kamu.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)
![Vanilla JS](https://img.shields.io/badge/Stack-Vanilla%20JS-yellow)
![No Build Step](https://img.shields.io/badge/Build-None%20required-blue)
![License](https://img.shields.io/badge/License-MIT-lightgrey)

> **"Mendang mending"** - Indonesian slang meaning _"better to compare first"_. Compare before you buy!

---

## What It Does

While browsing a Tokopedia product page, click **+ Add** to capture:

- Product name, store name, category
- Price
- Overall rating
- 1★ and 5★ review counts (for quick quality signal)
- Full 1–5★ distribution (visible in detail modal)
- Product URL

Open the **Daftar** panel to view your saved products in a sortable table, compare prices across stores, and quickly spot high-rated or heavily-complained products.

---

## Screenshots

**Product page** floating +Add button injected by the extension:

![Product page with Add button](images/1%20product.png)

**Daftar** saved product list with sortable columns and thumbnails:

![Product list table](images/2%20list.png)

**Detail modal** full star distribution, category, and direct link:

![Detail modal](images/3%20show.png)

---

## Installation (Developer Mode)

This extension is not yet published to the Chrome Web Store. Load it manually:

1. **Download or clone** this repository:
   ```bash
   git clone https://github.com/your-username/tokopedia-tracker.git
   ```

2. Open Chrome or Edge and go to:
   ```
   chrome://extensions/
   ```

3. Enable **Developer mode** (toggle in the top-right corner).

4. Click **Load unpacked** and select the `tokopedia-tracker/` folder.

5. The extension icon appears in your toolbar. Navigate to any Tokopedia product page to start using it.

---

## Usage

### Saving a product

1. Open any product page on [tokopedia.com](https://www.tokopedia.com)
2. Wait for the **+ Add** button to become active (it's disabled until the page finishes loading)
3. Click **+ Add** - the product is saved in under 2 seconds

### Viewing saved products

- Click the **Daftar** button (floating, bottom-right corner of any Tokopedia page)
- Or click the extension icon in your browser toolbar

### In the product table

| Column   | Description |
|----------|-------------|
| Toko     | Store/seller name |
| Produk   | Product name (2-line truncation) |
| Harga    | Price (formatted in Rupiah) |
| Review   | Overall star rating |
| 1★       | Count of 1-star reviews - shown **red** if > 0 |
| 5★       | Count of 5-star reviews |
| Kategori | Product sub-category |
| Aksi     | Detail (full info) / Hapus (delete) |

**Click any column header** to sort ascending (↑) or descending (↓). Click again to reverse.

**Click any row** to open the product page in a new tab.

**Click Detail** to see the full star distribution (1★–5★), category, date saved, and a direct link.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Extension API | Chrome Manifest V3 |
| Scripting | Vanilla JavaScript (ES2020+) |
| Styling | Plain CSS |
| Storage | `chrome.storage.local` (browser-local, no server) |
| Build | None - load unpacked directly |

No Node.js, no npm, no bundler, no TypeScript. The entire extension is a handful of plain files.

---

## Project Structure

```
tokopedia-tracker/
├── manifest.json     Extension manifest (MV3)
├── content.js        Page scraper + floating UI injected into Tokopedia tabs
├── overlay.css       Styles for the in-page floating buttons and panels
├── background.js     Service worker - badge counter and tab opener
├── popup.html        Full-page product list (sortable table + detail modal)
├── popup.js          Logic for popup.html
├── icons/            Extension icons (16px, 48px, 128px)
├── AGENTS.md         AI coding assistant context file
└── README.md         This file
```

---

## Privacy

- **No data leaves your browser.** All product data is stored in `chrome.storage.local` on your device only.
- **No analytics, no telemetry, no external requests.** The extension only communicates with `*.tokopedia.com` to read the page DOM.
- **No account or login required.**

---

## Development

```bash
# Clone
git clone https://github.com/your-username/tokopedia-tracker.git
cd tokopedia-tracker

# No install step - it's plain JS

# Load in Chrome:
# chrome://extensions/ → Developer mode → Load unpacked → select this folder

# After editing any file:
# Click ↺ (reload) on the extension card in chrome://extensions/
# Then hard-refresh the Tokopedia tab (Ctrl+Shift+R)
```

### DevTools contexts

| Context | How to open |
|---|---|
| `content.js` | F12 on any Tokopedia tab → Console |
| `background.js` | `chrome://extensions/` → "Service Worker" → Inspect |
| `popup.js` | Open the Daftar tab → F12 normally |

### Storage inspection

Background DevTools → **Application** tab → Storage → Local Storage → `chrome-extension://...`

---

## Roadmap

- [ ] CSV export of saved products
- [ ] Re-scrape / refresh individual products
- [ ] Filter by category
- [ ] Price change highlighting (compare saved vs current)
- [ ] Chrome Web Store publication

---

## Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Make your changes - read `AGENTS.md` for code conventions and architecture details
4. Test by loading unpacked in Chrome
5. Open a pull request

Please keep the no-build-step constraint - this project should remain loadable directly without any npm install.

---

## License

MIT - see [LICENSE](LICENSE) for details.

---

## Disclaimer

This extension is an independent open-source tool and is not affiliated with, endorsed by, or connected to Tokopedia or PT GoTo Gojek Tokopedia Tbk in any way. Use responsibly and in accordance with Tokopedia's Terms of Service.
