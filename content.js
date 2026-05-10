/**
 * Tokopedia Product Tracker — content.js
 * Injected into every Tokopedia product page.
 * Handles: DOM scraping, floating UI, panel, modal, storage ops.
 */

// ── Guard: inject only once ──────────────────────────────────────────────────
if (window.__tptInjected) {
  throw new Error("TPT already injected");
}
window.__tptInjected = true;

// ── SVG Icons ────────────────────────────────────────────────────────────────
const ICONS = {
  add: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
};

// ── Helpers ──────────────────────────────────────────────────────────────────
function isProductPage() {
  // Tokopedia product URLs: /product-name/p or /ProductName/pXXXX
  return /tokopedia\.com\/.+\/.+/.test(location.href) &&
    !location.pathname.startsWith("/search") &&
    !location.pathname.startsWith("/discovery") &&
    location.pathname !== "/";
}

function formatPrice(raw) {
  const num = parseInt(raw.replace(/\D/g, ""), 10);
  if (isNaN(num)) return raw;
  return "Rp " + num.toLocaleString("id-ID");
}

function formatDate(isoStr) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }).format(new Date(isoStr));
  } catch {
    return isoStr;
  }
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ── Scraper ───────────────────────────────────────────────────────────────────
/**
 * Scrapes product data from the current Tokopedia product page.
 * Tokopedia is a React SPA — selectors may drift; we try multiple fallbacks.
 */
function scrapePage() {
  const txt = (sel, root = document) => {
    const el = root.querySelector(sel);
    return el ? el.textContent.trim() : null;
  };
  const attr = (sel, attribute, root = document) => {
    const el = root.querySelector(sel);
    return el ? el.getAttribute(attribute) : null;
  };

  // ── Product Name ──
  const productName =
    txt('[data-testid="lblPDPDetailProductName"]') ||
    txt('h1[class*="css-"][class*="title"]') ||
    txt('h1.css-1os9jjn') ||
    txt('h1[data-testid*="product"]') ||
    txt('.css-1os9jjn') ||
    txt('h1') ||
    document.title.replace(" - Tokopedia", "").trim();

  // ── Price ──
  const rawPrice =
    txt('[data-testid="lblPDPDetailProductPrice"]') ||
    txt('[class*="price"][class*="main"]') ||
    txt('.css-o0dk5z') ||
    txt('.css-1asz3sy') ||
    txt('[data-testid*="price"]') ||
    txt('.css-1gqv0jn') ||
    "";

  // ── Store / Shop Name ──
  const storeName =
    txt('[data-testid="llbPDPFooterShopName"]') ||
    txt('.css-1n8curp > a') ||
    txt('[data-testid*="shop-name"]') ||
    txt('.css-1n8curp') ||
    attr('a[data-testid="llbPDPFooterShopName"]', 'href')?.split("/")[3] ||
    "";

  // ── Overall Rating ──
  // Tokopedia shows overall rating as "4.9" near the review section
  const overallRating =
    txt('[data-testid="lblPDPDetailProductRatingNumber"]') ||
    txt('.css-19wl7tf') ||
    txt('[class*="rating"][class*="score"]') ||
    txt('[data-testid*="rating"]') ||
    "";

  // ── Total Reviews ──
  const totalReviews =
    txt('[data-testid="lblPDPDetailProductRatingCounter"]') ||
    txt('[class*="rating"][class*="count"]') ||
    txt('[data-testid*="review-count"]') ||
    "";

  // ── Per-star review counts (1★ – 5★) ──
  // star1 and star5 default to 0 (not N/A) — they are always displayed in the table
  const starCounts = { star1: 0, star2: "N/A", star3: "N/A", star4: "N/A", star5: 0 };
  const parseCount = (t) => {
    const n = parseInt(String(t).replace(/[^\d]/g, ""));
    return isNaN(n) ? null : n;
  };

  // Use data-unify="ProgressBar" as a stable anchor (Tokopedia design system attribute).
  // Each rating row: [star-icon] [span "5"] [ProgressBar] [span "(22005)"] [span "87.15%"]
  document.querySelectorAll('[data-unify="ProgressBar"]').forEach((pb) => {
    const row = pb.parentElement;
    if (!row) return;
    const spans = Array.from(row.querySelectorAll('span'));
    // Star number: a span whose full text is exactly "1"–"5"
    const starSpan = spans.find((sp) => /^[1-5]$/.test(sp.textContent.trim()));
    // Count: a span whose full text looks like "(22005)"
    const countSpan = spans.find((sp) => /^\(\d[\d.,]*\)$/.test(sp.textContent.trim()));
    if (!starSpan || !countSpan) return;
    const s = parseInt(starSpan.textContent.trim());
    const n = parseCount(countSpan.textContent.trim().replace(/[()]/g, ""));
    if (n !== null) starCounts[`star${s}`] = n;
  });

  // ── Product Image ──
  // CDN URL validator — includes tokopedia-static.net (actual CDN used in production)
  const isCDN = (u) =>
    typeof u === 'string' &&
    u.startsWith('https://') &&
    /\.(tokopedia-static\.net|tokopedia\.net|tokopedia\.com|toped\.net)/i.test(u) &&
    !/\/(icon|logo|badge|flag|avatar|spinner)/i.test(u);

  // Extract the best URL from an img element, checking all possible attributes.
  // NOTE: do NOT strip query params — Tokopedia uses signed URLs (x-signature, x-expires).
  const extractImg = (el) => {
    if (!el) return '';
    const candidates = [
      el.currentSrc,
      // srcset: take last entry (highest descriptor = highest res)
      ...(el.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(/\s+/)[0]).reverse(),
      el.getAttribute('src'),
      el.src,
      el.getAttribute('data-src'),
      el.getAttribute('data-lazy-src'),
      el.getAttribute('data-original'),
    ];
    for (const u of candidates) {
      if (isCDN(u)) return u;
    }
    return '';
  };

  let imageUrl = '';

  // Strategy 1: main image button (popovertarget="preview-image" = the full-size viewer)
  if (!imageUrl) {
    const u = extractImg(document.querySelector('button[popovertarget="preview-image"] img'));
    if (u) imageUrl = u;
  }

  // Strategy 2: first real thumbnail image (skip aria-hidden SVG placeholders)
  if (!imageUrl) {
    const u = extractImg(document.querySelector('[data-testid="PDPImageThumbnail"] img:not([aria-hidden="true"])'));
    if (u) imageUrl = u;
  }

  // Strategy 3: data-testid directly ON the img element
  if (!imageUrl) {
    for (const id of ['PDPMainImage', 'PDPMainPhoto', 'PDPImageMain', 'PDPThumbnail']) {
      const u = extractImg(document.querySelector(`img[data-testid="${id}"]`));
      if (u) { imageUrl = u; break; }
    }
  }

  // Strategy 4: img INSIDE a data-testid container
  if (!imageUrl) {
    for (const id of ['PDPMainImage', 'PDPMainPhoto', 'PDPImageMain', 'PDPGallery', 'PDPPhoto']) {
      const u = extractImg(document.querySelector(`[data-testid="${id}"] img`));
      if (u) { imageUrl = u; break; }
    }
  }

  // Strategy 5: any CDN img on the page (last resort — skips aria-hidden SVG placeholders)
  if (!imageUrl) {
    for (const el of document.querySelectorAll('img:not([aria-hidden="true"])')) {
      const u = extractImg(el);
      if (u) { imageUrl = u; break; }
    }
  }

  // ── Kategori ──
  let kategori = "N/A";
  for (const li of document.querySelectorAll('[data-testid="lblPDPInfoProduk"] li')) {
    const labelSpan = li.querySelector('span:first-child');
    if (labelSpan && labelSpan.textContent.trim() === 'Kategori:') {
      const el = li.querySelector('b') || li.querySelector('a');
      if (el) kategori = el.textContent.trim();
      break;
    }
  }

  // ── URL ──
  const url = location.href.split("?")[0]; // strip UTM

  return {
    id: genId(),
    productName: productName || "Unknown Product",
    storeName: storeName || "Unknown Store",
    kategori,
    imageUrl,
    price: rawPrice ? formatPrice(rawPrice) : "N/A",
    overallRating: overallRating || "N/A",
    totalReviews: totalReviews || "N/A",
    ...starCounts,
    url,
    savedAt: new Date().toISOString(),
  };
}

// ── Storage ───────────────────────────────────────────────────────────────────
async function getProducts() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["tpt_products"], (result) => {
      resolve(result.tpt_products || []);
    });
  });
}

async function saveProduct(product) {
  const products = await getProducts();
  // Deduplicate by URL
  const exists = products.find((p) => p.url === product.url);
  if (exists) return { duplicate: true, product: exists };
  products.unshift(product);
  return new Promise((resolve) => {
    chrome.storage.local.set({ tpt_products: products }, () => resolve({ duplicate: false, product }));
  });
}

async function deleteProduct(id) {
  const products = await getProducts();
  const filtered = products.filter((p) => p.id !== id);
  return new Promise((resolve) => {
    chrome.storage.local.set({ tpt_products: filtered }, resolve);
  });
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(message, type = "success", duration = 3000) {
  const existing = document.querySelector(".tpt-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `tpt-toast tpt-toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = "opacity 0.3s";
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Panel ─────────────────────────────────────────────────────────────────────
let panelVisible = false;

async function renderPanel() {
  const panel = document.getElementById("tpt-panel");
  const body = panel.querySelector(".tpt-panel-body");
  const products = await getProducts();

  // Update header count
  panel.querySelector(".tpt-panel-count").textContent =
    products.length > 0 ? `${products.length} produk tersimpan` : "Belum ada produk";

  if (products.length === 0) {
    body.innerHTML = `
      <div class="tpt-empty">
        ${ICONS.box}
        <p>Belum ada produk yang disimpan.<br>Buka halaman produk Tokopedia<br>lalu klik <strong>+ Add</strong>.</p>
      </div>`;
    return;
  }

  body.innerHTML = products.map((p) => `
    <div class="tpt-product-row" data-id="${p.id}">
      <div class="tpt-row-top">
        <div class="tpt-row-info">
          <div class="tpt-store-name">${escHtml(p.storeName)}</div>
          <div class="tpt-product-name">${escHtml(p.productName)}</div>
          <div class="tpt-product-price">${escHtml(p.price)}</div>
        </div>
        <div class="tpt-row-actions">
          <button class="tpt-row-btn tpt-btn-detail" data-id="${p.id}" title="Lihat detail">${ICONS.eye}</button>
          <button class="tpt-row-btn tpt-btn-delete" data-id="${p.id}" title="Hapus">${ICONS.trash}</button>
        </div>
      </div>
      <div class="tpt-row-meta">
        <span class="tpt-meta-pill tpt-meta-rating">⭐ ${escHtml(String(p.overallRating))}</span>
        <span class="tpt-meta-pill tpt-meta-low-review">👎 Low: ${p.lowReviewCount}</span>
        <span class="tpt-meta-pill tpt-meta-date">${formatDate(p.savedAt).split(",")[0]}</span>
      </div>
    </div>
  `).join("");

  // Wire up action buttons
  body.querySelectorAll(".tpt-btn-detail").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const prods = await getProducts();
      const product = prods.find((p) => p.id === id);
      if (product) showModal(product);
    });
  });

  body.querySelectorAll(".tpt-btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      await deleteProduct(id);
      updateBadge();
      renderPanel();
      showToast("Produk dihapus dari daftar.", "info");
    });
  });
}

function escHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function togglePanel() {
  const panel = document.getElementById("tpt-panel");
  panelVisible = !panelVisible;
  if (panelVisible) {
    panel.classList.remove("tpt-hidden");
    renderPanel();
  } else {
    panel.classList.add("tpt-hidden");
  }
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function showModal(product) {
  const modal = document.getElementById("tpt-modal");
  const box = modal.querySelector(".tpt-modal-box");

  box.innerHTML = `
    <div class="tpt-modal-header">
      <h3>${escHtml(product.productName)}</h3>
      <button class="tpt-panel-close" id="tpt-modal-close">${ICONS.close}</button>
    </div>

    <div class="tpt-modal-field">
      <div class="tpt-modal-label">Toko</div>
      <div class="tpt-modal-value tpt-modal-store">${escHtml(product.storeName)}</div>
    </div>

    <div class="tpt-modal-field">
      <div class="tpt-modal-label">Harga</div>
      <div class="tpt-modal-value tpt-modal-price">${escHtml(product.price)}</div>
    </div>

    <div class="tpt-modal-divider"></div>

    <div class="tpt-modal-field">
      <div class="tpt-modal-label">Review</div>
      <div class="tpt-review-grid">
        <div class="tpt-review-card overall">
          <div class="tpt-review-number">${escHtml(String(product.overallRating))}</div>
          <div class="tpt-review-caption">Rating Overall</div>
        </div>
        <div class="tpt-review-card low">
          <div class="tpt-review-number">${product.lowReviewCount}</div>
          <div class="tpt-review-caption">Review Bintang 1–2</div>
        </div>
      </div>
      ${product.totalReviews !== "N/A" ? `<div style="margin-top:8px;font-size:12px;color:#999;">Total ${escHtml(product.totalReviews)} ulasan</div>` : ""}
    </div>

    <div class="tpt-modal-divider"></div>

    <div class="tpt-modal-field">
      <div class="tpt-modal-label">Link Produk</div>
      <a class="tpt-modal-url" href="${escHtml(product.url)}" target="_blank" rel="noopener">
        ${ICONS.link}
        ${escHtml(product.url.replace("https://", "").substring(0, 60))}${product.url.length > 60 ? "…" : ""}
      </a>
    </div>

    <div class="tpt-modal-saved-at">Disimpan: ${formatDate(product.savedAt)}</div>
  `;

  modal.classList.remove("tpt-hidden");

  document.getElementById("tpt-modal-close").addEventListener("click", closeModal);
}

function closeModal() {
  document.getElementById("tpt-modal").classList.add("tpt-hidden");
}

// ── Badge ─────────────────────────────────────────────────────────────────────
async function updateBadge() {
  const products = await getProducts();
  const badge = document.getElementById("tpt-badge");
  if (badge) {
    badge.textContent = products.length;
    badge.style.display = products.length > 0 ? "inline-flex" : "none";
  }
}

// ── Add Button Handler ────────────────────────────────────────────────────────
async function handleAdd(btn) {
  if (!isProductPage()) {
    showToast("Buka halaman produk Tokopedia terlebih dahulu.", "error");
    return;
  }

  // Loading state
  btn.classList.add("tpt-loading");
  btn.innerHTML = `<div class="tpt-spinner"></div> Menyimpan…`;

  // Small delay to let React finish rendering if needed
  await new Promise((r) => setTimeout(r, 1500));

  try {
    const product = scrapePage();
    const result = await saveProduct(product);

    if (result.duplicate) {
      showToast("Produk ini sudah ada dalam daftar!", "info");
    } else {
      showToast(`✓ "${product.productName.substring(0, 40)}…" berhasil disimpan!`, "success");
      updateBadge();
      if (panelVisible) renderPanel();
    }
  } catch (err) {
    console.error("[TPT] Scrape error:", err);
    showToast("Gagal mengambil data produk. Coba lagi.", "error");
  } finally {
    btn.classList.remove("tpt-loading");
    btn.disabled = false;
    btn.innerHTML = `${ICONS.add} Add`;
  }
}

// ── Wait for product content to render before enabling +Add ─────────────────
function waitForPageReady(addBtn) {
  addBtn.disabled = true;
  addBtn.innerHTML = `<div class="tpt-spinner"></div> Memuat…`;

  const KEY_SEL = '[data-testid="lblPDPDetailProductName"], h1';
  const enable = () => {
    addBtn.disabled = false;
    addBtn.innerHTML = `${ICONS.add} Add`;
  };

  const existing = document.querySelector(KEY_SEL);
  if (existing && existing.textContent.trim()) { enable(); return; }

  let resolved = false;
  const readyObs = new MutationObserver(() => {
    const el = document.querySelector(KEY_SEL);
    if (el && el.textContent.trim() && !resolved) {
      resolved = true;
      readyObs.disconnect();
      enable();
    }
  });
  readyObs.observe(document.body, { subtree: true, childList: true, characterData: true });
  // Safety: always enable after 6 s regardless
  setTimeout(() => { if (!resolved) { resolved = true; readyObs.disconnect(); enable(); } }, 6000);
}

// ── Init: Build DOM ───────────────────────────────────────────────────────────
function init() {
  if (document.getElementById("tpt-root")) return;

  // Root container for FABs
  const root = document.createElement("div");
  root.id = "tpt-root";

  // List FAB
  const listBtn = document.createElement("button");
  listBtn.className = "tpt-fab tpt-fab-list";
  listBtn.title = "Lihat daftar produk tersimpan";
  listBtn.innerHTML = `${ICONS.list} Daftar <span class="tpt-badge" id="tpt-badge" style="display:none">0</span>`;

  // Add FAB
  const addBtn = document.createElement("button");
  addBtn.className = "tpt-fab tpt-fab-add";
  addBtn.title = "Simpan produk ini";
  addBtn.innerHTML = `${ICONS.add}Add`;

  root.appendChild(addBtn);
  root.appendChild(listBtn);
  document.body.appendChild(root);

  // Panel
  const panel = document.createElement("div");
  panel.id = "tpt-panel";
  panel.className = "tpt-hidden";
  panel.innerHTML = `
    <div class="tpt-panel-header">
      <h3>📦 Produk Tersimpan</h3>
      <span class="tpt-panel-count"></span>
      <button class="tpt-panel-close" id="tpt-panel-close">${ICONS.close}</button>
    </div>
    <div class="tpt-panel-body"></div>
  `;
  document.body.appendChild(panel);

  // Modal
  const modal = document.createElement("div");
  modal.id = "tpt-modal";
  modal.className = "tpt-hidden";
  modal.innerHTML = `<div class="tpt-modal-box"></div>`;
  document.body.appendChild(modal);

  // Events
  addBtn.addEventListener("click", () => handleAdd(addBtn));
  listBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "tpt_open_list" });
  });
  document.getElementById("tpt-panel-close").addEventListener("click", () => togglePanel());
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  // Init badge
  updateBadge();

  // Show add button only on product pages; keep disabled until content is ready
  if (isProductPage()) {
    addBtn.style.display = "flex";
    waitForPageReady(addBtn);
  } else {
    addBtn.style.display = "none";
  }
}

// ── Wait for body ─────────────────────────────────────────────────────────────
if (document.body) {
  init();
} else {
  document.addEventListener("DOMContentLoaded", init);
}

// Handle SPA navigation (Tokopedia uses pushState)
let lastUrl = location.href;
const observer = new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    setTimeout(() => {
      const addBtn = document.querySelector(".tpt-fab-add");
      if (addBtn) {
        addBtn.classList.remove("tpt-loading");
        if (isProductPage()) {
          addBtn.style.display = "flex";
          waitForPageReady(addBtn);
        } else {
          addBtn.style.display = "none";
          addBtn.disabled = false;
          addBtn.innerHTML = `${ICONS.add} Add`;
        }
      }
    }, 300);
  }
});
observer.observe(document, { subtree: true, childList: true });
