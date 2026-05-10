/**
 * Tokopedia Product Tracker — popup.js
 */

let sortKey = null;
let sortDir = 1; // 1 = ASC, -1 = DESC

function fmtNum(val) {
  const num = parseInt(val);
  if (isNaN(num)) return String(val);
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(num);
}

function getSortValue(p, key) {
  if (key === "price") return parseInt(String(p.price).replace(/[^\d]/g, "")) || 0;
  if (["star1", "star2", "star3", "star4", "star5"].includes(key)) {
    const n = parseInt(p[key]); return isNaN(n) ? Infinity : n;
  }
  if (key === "overallRating") return parseFloat(p[key]) || 0;
  return String(p[key] || "").toLowerCase();
}

function sortedProducts(products) {
  if (!sortKey) return products;
  return [...products].sort((a, b) => {
    const va = getSortValue(a, sortKey), vb = getSortValue(b, sortKey);
    if (typeof va === "string") return va.localeCompare(vb) * sortDir;
    return (va - vb) * sortDir;
  });
}

async function loadData() {
  const result = await chrome.storage.local.get(["tpt_products"]);
  const products = result.tpt_products || [];

  // List
  const listEl = document.getElementById("product-list");

  // Remove old rows but keep the header
  listEl.querySelectorAll(".product-item, .empty").forEach((el) => el.remove());

  if (products.length === 0) {
    listEl.insertAdjacentHTML("beforeend", `<div class="empty"><p>Belum ada produk.<br>Buka halaman produk Tokopedia<br>dan klik tombol <strong>+ Add</strong>.</p></div>`);
    return;
  }

  const rows = sortedProducts(products).map((p) => `
    <div class="product-item" data-id="${escHtml(p.id)}" data-url="${escHtml(p.url)}">
      <div class="item-thumb">
        ${p.imageUrl ? `<img src="${escHtml(p.imageUrl)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'item-thumb-placeholder'}))">` : '<div class="item-thumb-placeholder"></div>'}
      </div>
      <div class="item-store">${escHtml(p.storeName)}</div>
      <div class="item-name">${escHtml(p.productName)}</div>
      <div class="item-price">${escHtml(p.price)}</div>
      <div class="item-rating">⭐ ${escHtml(String(p.overallRating))}</div>
      <div class="item-star${parseInt(p.star1) > 0 ? ' item-star-1' : ''}">${escHtml(fmtNum(p.star1 ?? "N/A"))}</div>
      <div class="item-star">${escHtml(fmtNum(p.star5 ?? "N/A"))}</div>
      <div class="item-category">${escHtml(p.kategori ?? "N/A")}</div>
      <div class="item-actions">
        <button class="row-btn btn-detail" data-id="${escHtml(p.id)}">Detail</button>
        <button class="row-btn btn-remove" data-id="${escHtml(p.id)}">Hapus</button>
      </div>
    </div>
  `).join("");
  listEl.insertAdjacentHTML("beforeend", rows);

  // Detail button → open product URL in new tab
  listEl.querySelectorAll(".btn-detail").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const p = products.find((x) => x.id === id);
      if (!p) return;
      chrome.tabs.create({ url: p.url });
    });
  });

  // Remove button
  listEl.querySelectorAll(".btn-remove").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const result = await chrome.storage.local.get(["tpt_products"]);
      const updated = (result.tpt_products || []).filter((x) => x.id !== id);
      await chrome.storage.local.set({ tpt_products: updated });
      chrome.action.setBadgeText({ text: updated.length > 0 ? String(updated.length) : "" });
      loadData();
    });
  });

  // Row click → open detail modal
  listEl.querySelectorAll(".product-item").forEach((item) => {
    item.addEventListener("click", () => {
      const id = item.dataset.id;
      const p = products.find((x) => x.id === id);
      if (!p) return;
      document.getElementById("modal-name").textContent = p.productName;
      const thumbWrap = document.getElementById("modal-thumb-wrap");
      thumbWrap.innerHTML = p.imageUrl
        ? `<img src="${escHtml(p.imageUrl)}" alt="">`
        : '';
      document.getElementById("modal-store").textContent = p.storeName;
      document.getElementById("modal-kategori").textContent = p.kategori ?? "N/A";
      document.getElementById("modal-price").textContent = p.price;
      document.getElementById("modal-rating").textContent = `⭐ ${p.overallRating}`;
      document.getElementById("modal-reviews").textContent = p.totalReviews;
      const starsEl = document.getElementById("modal-stars");
      starsEl.innerHTML = "";
      [1, 2, 3, 4, 5].forEach((s) => {
        const val = escHtml(fmtNum(p[`star${s}`] ?? "N/A"));
        const sp = document.createElement("span");
        sp.style.cssText = "background:#f4f6f8;border-radius:6px;padding:3px 9px;font-size:12px;";
        sp.innerHTML = `${s}★ <strong>${val}</strong>`;
        starsEl.appendChild(sp);
      });
      document.getElementById("modal-date").textContent = new Intl.DateTimeFormat("id-ID", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
      }).format(new Date(p.savedAt));
      const urlEl = document.getElementById("modal-url");
      urlEl.href = p.url;
      urlEl.textContent = p.url;
      document.getElementById("detail-modal").classList.add("open");
    });
  });
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateSortIndicators() {
  document.querySelectorAll(".list-header [data-sort]").forEach((el) => {
    const key = el.dataset.sort;
    const icon = el.querySelector(".sort-icon");
    if (key === sortKey) {
      icon.textContent = sortDir === 1 ? " ↑" : " ↓";
      el.classList.add("sort-active");
    } else {
      icon.textContent = " ↕";
      el.classList.remove("sort-active");
    }
  });
}

// Sort header clicks
document.querySelectorAll(".list-header [data-sort]").forEach((el) => {
  el.addEventListener("click", () => {
    const key = el.dataset.sort;
    if (sortKey === key) {
      sortDir = sortDir === 1 ? -1 : 1;
    } else {
      sortKey = key;
      sortDir = 1;
    }
    updateSortIndicators();
    loadData();
  });
});

// Close detail modal
const detailModal = document.getElementById("detail-modal");
document.getElementById("modal-close").addEventListener("click", () => {
  detailModal.classList.remove("open");
});
detailModal.addEventListener("click", (e) => {
  if (e.target === detailModal) detailModal.classList.remove("open");
});

document.getElementById("btn-goto").addEventListener("click", () => {
  chrome.tabs.create({ url: "https://www.tokopedia.com" });
});

document.getElementById("btn-clear").addEventListener("click", async () => {
  if (confirm("Hapus semua produk tersimpan?")) {
    await chrome.storage.local.set({ tpt_products: [] });
    chrome.action.setBadgeText({ text: "" });
    loadData();
  }
});

loadData();
