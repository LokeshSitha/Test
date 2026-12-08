import "../style.css";
import {
  PRODUCTS,
  CATEGORIES,
  SIZES,
  ALL_COLORS,
  COLOR_HEX,
  formatINR,
  addToCart,
  getWishlist,
  toggleWishlist,
  getQueryParam,
  mountChrome,
  initReveals,
  observeReveals,
  showToast
} from "../store.js";

mountChrome({ active: "shop" });

const MAX_PRICE = Math.ceil(Math.max(...PRODUCTS.map(p => p.price)) / 50) * 50;

const state = {
  q: getQueryParam("q") || "",
  category: getQueryParam("category") || "All",
  sizes: new Set(),
  colors: new Set(),
  maxPrice: MAX_PRICE,
  wishlistOnly: getQueryParam("wishlist") === "1",
  sort: "featured"
};

const grid = document.getElementById("shop-grid");
const empty = document.getElementById("shop-empty");
const resultsCount = document.getElementById("results-count");
const activeWrap = document.getElementById("active-filters");

function matches(product) {
  if (state.wishlistOnly && !getWishlist().includes(product.id)) return false;
  if (state.category !== "All" && product.category !== state.category) return false;
  if (state.sizes.size && !product.sizes.some(size => state.sizes.has(size))) return false;
  if (state.colors.size && !product.colors.some(color => state.colors.has(color))) return false;
  if (product.price > state.maxPrice) return false;
  if (state.q) {
    const haystack = `${product.name} ${product.category} ${product.fabric}`.toLowerCase();
    if (!haystack.includes(state.q.toLowerCase())) return false;
  }
  return true;
}

function sortProducts(list) {
  const sorted = [...list];
  if (state.sort === "price-low") sorted.sort((a, b) => a.price - b.price);
  else if (state.sort === "price-high") sorted.sort((a, b) => b.price - a.price);
  else if (state.sort === "discount") sorted.sort((a, b) => b.discountPct - a.discountPct);
  return sorted;
}

function cardHTML(product, index) {
  const wished = getWishlist().includes(product.id);
  const colorDots = product.colors
    .map(
      color =>
        `<span class="w-4 h-4 rounded-full border border-stone-300" style="background:${COLOR_HEX[color] || "#ccc"}" title="${color}"></span>`
    )
    .join("");
  return `
    <article class="reveal group bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs flex flex-col" style="--reveal-delay:${(index % 8) * 40}ms">
      <div class="relative aspect-[4/5] bg-stone-100 overflow-hidden">
        <a href="product.html?id=${product.id}" aria-label="View ${product.name}">
          <img src="${product.image}" alt="${product.name}" loading="lazy" decoding="async" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <img src="${product.backImage}" alt="${product.name} back view" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        </a>
        <span class="absolute top-3 left-3 bg-white/95 text-brand-ink text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">${product.badge}</span>
        <span class="absolute top-3 right-3 bg-brand-rose text-white text-[11px] font-bold px-2.5 py-1 rounded-full">${product.discountPct}% OFF</span>
        <button type="button" data-wish="${product.id}" aria-pressed="${wished}" aria-label="${wished ? "Remove from" : "Save to"} wishlist" class="absolute bottom-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 shadow-sm flex items-center justify-center transition hover:scale-110 ${wished ? "text-brand-rose" : "text-brand-muted hover:text-brand-rose"}">
          <svg class="w-4 h-4" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 000-7.8z"/></svg>
        </button>
      </div>
      <div class="p-4 sm:p-5 flex flex-col flex-1 gap-2">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wider text-brand-rose">${product.category}</p>
          <h3 class="font-serif text-xl font-bold text-brand-ink leading-snug mt-0.5">
            <a href="product.html?id=${product.id}" class="hover:text-brand-rose transition">${product.name}</a>
          </h3>
          <p class="text-xs text-brand-muted mt-0.5">${product.fabric}</p>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-lg font-bold text-brand-ink">${formatINR(product.price)}</span>
          <span class="text-xs text-brand-muted line-through">${formatINR(product.mrp)}</span>
        </div>
        <div class="flex items-center gap-1.5">${colorDots}<span class="text-[11px] text-brand-muted ml-1">${product.colors.length} colours</span></div>
        <div class="text-[11px] text-brand-muted">Sizes: <span class="font-semibold text-brand-ink">${product.sizes.join(" · ")}</span></div>
        <div class="mt-auto pt-2 flex gap-2">
          <button type="button" data-add="${product.id}" class="flex-1 bg-brand-rose hover:bg-brand-rose-dark text-white font-semibold py-2.5 rounded-xl text-sm transition">+ Add to Bag</button>
          <a href="product.html?id=${product.id}" class="px-4 py-2.5 rounded-xl border border-stone-300 text-brand-ink text-sm font-semibold hover:border-brand-rose hover:text-brand-rose transition">View</a>
        </div>
      </div>
    </article>
  `;
}

function render() {
  const filtered = sortProducts(PRODUCTS.filter(matches));
  resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "piece" : "pieces"}`;
  if (!filtered.length) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
  } else {
    empty.classList.add("hidden");
    grid.innerHTML = filtered.map(cardHTML).join("");
    observeReveals(grid);
  }
  bindCardEvents();
  renderActiveChips();
}

function renderActiveChips() {
  const chips = [];
  if (state.wishlistOnly) chips.push({ key: "wishlist", label: "Saved only" });
  if (state.category !== "All") chips.push({ key: "category", label: state.category });
  state.sizes.forEach(size => chips.push({ key: `size:${size}`, label: `Size ${size}` }));
  state.colors.forEach(color => chips.push({ key: `color:${color}`, label: color }));
  if (state.maxPrice < MAX_PRICE) chips.push({ key: "price", label: `Under ${formatINR(state.maxPrice)}` });

  activeWrap.innerHTML = chips
    .map(
      chip =>
        `<button type="button" data-chip="${chip.key}" class="inline-flex items-center gap-1.5 bg-brand-sand text-brand-ink text-xs font-semibold px-3 py-1.5 rounded-full hover:bg-brand-rose hover:text-white transition">${chip.label} <span aria-hidden="true">×</span></button>`
    )
    .join("");

  activeWrap.querySelectorAll("[data-chip]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.chip;
      if (key === "wishlist") state.wishlistOnly = false;
      else if (key === "category") state.category = "All";
      else if (key === "price") state.maxPrice = MAX_PRICE;
      else if (key.startsWith("size:")) state.sizes.delete(key.slice(5));
      else if (key.startsWith("color:")) state.colors.delete(key.slice(6));
      syncControls();
      render();
    });
  });
}

function bindCardEvents() {
  grid.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", () => {
      const result = addToCart(btn.dataset.add);
      if (result) showToast(`Added "${result.product.name}" to your bag`);
    });
  });
  grid.querySelectorAll("[data-wish]").forEach(btn => {
    btn.addEventListener("click", () => {
      const added = toggleWishlist(btn.dataset.wish);
      if (state.wishlistOnly && !added) {
        render();
        return;
      }
      btn.setAttribute("aria-pressed", String(added));
      btn.classList.toggle("text-brand-rose", added);
      btn.classList.toggle("text-brand-muted", !added);
      btn.querySelector("svg").setAttribute("fill", added ? "currentColor" : "none");
    });
  });
}

function syncControls() {
  document.querySelectorAll("[data-category]").forEach(btn => {
    const isActive = btn.dataset.category === state.category;
    btn.className = isActive
      ? "w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition bg-brand-ink text-white"
      : "w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition bg-white text-brand-ink border border-stone-200 hover:border-brand-rose";
  });
  document.querySelectorAll("[data-size]").forEach(btn => {
    const active = state.sizes.has(btn.dataset.size);
    btn.className = active
      ? "w-10 h-10 rounded-lg text-xs font-bold transition border bg-brand-ink text-white border-brand-ink"
      : "w-10 h-10 rounded-lg text-xs font-bold transition border bg-white text-brand-ink border-stone-200 hover:border-brand-rose";
  });
  document.querySelectorAll("[data-color]").forEach(btn => {
    const active = state.colors.has(btn.dataset.color);
    btn.classList.toggle("ring-2", active);
    btn.classList.toggle("ring-brand-ink", active);
    btn.classList.toggle("ring-offset-2", active);
  });
  const priceEl = document.getElementById("price-range");
  if (priceEl) {
    priceEl.value = String(state.maxPrice);
    document.getElementById("price-value").textContent = formatINR(state.maxPrice);
  }
}

/* ---- build filter controls ---- */
document.getElementById("category-filters").innerHTML = ["All", ...CATEGORIES]
  .map(cat => `<button type="button" data-category="${cat}">${cat}</button>`)
  .join("");

document.getElementById("size-filters").innerHTML = SIZES.map(
  size => `<button type="button" data-size="${size}">${size}</button>`
).join("");

document.getElementById("color-filters").innerHTML = ALL_COLORS.map(
  color =>
    `<button type="button" data-color="${color}" title="${color}" aria-label="${color}" class="w-7 h-7 rounded-full border border-stone-300 transition hover:scale-110" style="background:${COLOR_HEX[color] || "#ccc"}"></button>`
).join("");

const priceRange = document.getElementById("price-range");
priceRange.min = "700";
priceRange.max = String(MAX_PRICE);
priceRange.step = "50";
priceRange.value = String(MAX_PRICE);
document.getElementById("price-value").textContent = formatINR(MAX_PRICE);

/* ---- wire filters ---- */
document.querySelectorAll("[data-category]").forEach(btn => {
  btn.addEventListener("click", () => {
    state.category = btn.dataset.category;
    syncControls();
    render();
  });
});
document.querySelectorAll("[data-size]").forEach(btn => {
  btn.addEventListener("click", () => {
    const size = btn.dataset.size;
    state.sizes.has(size) ? state.sizes.delete(size) : state.sizes.add(size);
    syncControls();
    render();
  });
});
document.querySelectorAll("[data-color]").forEach(btn => {
  btn.addEventListener("click", () => {
    const color = btn.dataset.color;
    state.colors.has(color) ? state.colors.delete(color) : state.colors.add(color);
    syncControls();
    render();
  });
});
priceRange.addEventListener("input", () => {
  state.maxPrice = Number(priceRange.value);
  document.getElementById("price-value").textContent = formatINR(state.maxPrice);
  render();
});

const searchInput = document.getElementById("shop-search");
searchInput.value = state.q;
searchInput.addEventListener("input", () => {
  state.q = searchInput.value.trim();
  render();
});

document.getElementById("shop-sort").addEventListener("change", event => {
  state.sort = event.target.value;
  render();
});

document.getElementById("clear-filters").addEventListener("click", () => {
  state.q = "";
  state.category = "All";
  state.sizes.clear();
  state.colors.clear();
  state.maxPrice = MAX_PRICE;
  state.wishlistOnly = false;
  searchInput.value = "";
  syncControls();
  render();
});

syncControls();
initReveals();
render();
