import "../style.css";
import {
  PRODUCTS,
  COLOR_HEX,
  formatINR,
  getProduct,
  getQueryParam,
  addToCart,
  isWished,
  toggleWishlist,
  mountChrome,
  initReveals,
  showToast,
  renderStars
} from "../store.js";

mountChrome({ active: "shop" });

const root = document.getElementById("product-detail");
const product = getProduct(getQueryParam("id"));

if (!product) {
  root.innerHTML = `
    <div class="max-w-xl mx-auto text-center py-20">
      <p class="text-5xl mb-4">🧺</p>
      <h1 class="font-serif text-3xl font-bold text-brand-ink">Outfit not found</h1>
      <p class="text-brand-muted mt-2">This piece may have sold out or the link is incorrect.</p>
      <a href="shop.html" class="inline-block mt-5 bg-brand-rose hover:bg-brand-rose-dark text-white px-6 py-3 rounded-xl font-semibold text-sm transition">Back to Shop</a>
    </div>
  `;
} else {
  const wished = isWished(product.id);
  const related = PRODUCTS.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

  const colorSwatches = product.colors
    .map(
      (color, i) =>
        `<button type="button" data-color="${color}" class="color-swatch w-9 h-9 rounded-full border border-stone-300 transition hover:scale-110 ${
          i === 0 ? "ring-2 ring-brand-ink ring-offset-2" : ""
        }" style="background:${COLOR_HEX[color] || "#ccc"}" title="${color}" aria-label="${color}"></button>`
    )
    .join("");

  const sizeButtons = product.sizes
    .map(
      (size, i) =>
        `<button type="button" data-size="${size}" class="size-btn w-11 h-11 rounded-xl text-sm font-bold transition border ${
          i === 0
            ? "bg-brand-ink text-white border-brand-ink"
            : "bg-white text-brand-ink border-stone-200 hover:border-brand-rose"
        }">${size}</button>`
    )
    .join("");

  root.innerHTML = `
    <nav class="text-xs text-brand-muted mb-6 flex items-center gap-2 flex-wrap">
      <a href="index.html" class="hover:text-brand-rose">Home</a><span>/</span>
      <a href="shop.html" class="hover:text-brand-rose">Shop</a><span>/</span>
      <a href="shop.html?category=${encodeURIComponent(product.category)}" class="hover:text-brand-rose">${product.category}</a><span>/</span>
      <span class="text-brand-ink font-medium">${product.name}</span>
    </nav>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14">
      <!-- Gallery -->
      <div class="space-y-4">
        <div class="relative rounded-3xl overflow-hidden bg-white border border-stone-200/80 shadow-sm group">
          <img id="main-image" src="${product.image}" alt="${product.name}" class="w-full aspect-[4/5] object-cover transition-transform duration-700 group-hover:scale-105" />
          <span class="absolute top-4 left-4 bg-brand-rose text-white text-[11px] font-bold px-3 py-1 rounded-full">${product.badge}</span>
          <span class="absolute top-4 right-4 bg-white/95 text-brand-ink text-[11px] font-bold px-3 py-1 rounded-full">${product.discountPct}% OFF</span>
        </div>
        <div class="flex gap-3">
          <button type="button" data-thumb="${product.image}" class="thumb w-20 h-24 rounded-2xl overflow-hidden border-2 border-brand-rose shrink-0">
            <img src="${product.image}" alt="${product.name} front" class="w-full h-full object-cover" />
          </button>
          <button type="button" data-thumb="${product.backImage}" class="thumb w-20 h-24 rounded-2xl overflow-hidden border-2 border-transparent shrink-0">
            <img src="${product.backImage}" alt="${product.name} back" class="w-full h-full object-cover" />
          </button>
        </div>
      </div>

      <!-- Info -->
      <div class="space-y-6">
        <div>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-brand-rose">${product.category}</p>
          <h1 class="font-serif text-3xl sm:text-4xl font-bold text-brand-ink mt-1 leading-tight">${product.name}</h1>
          <div class="flex items-center gap-2 mt-2 text-sm">
            <span class="text-brand-gold tracking-wide">${renderStars(4.8)}</span>
            <span class="text-brand-muted">4.8 · 126 reviews</span>
          </div>
        </div>

        <div class="flex items-baseline gap-3">
          <span class="text-3xl font-bold text-brand-ink">${formatINR(product.price)}</span>
          <span class="text-lg text-brand-muted line-through">${formatINR(product.mrp)}</span>
          <span class="text-sm font-bold text-emerald-700">Save ${formatINR(product.mrp - product.price)}</span>
        </div>

        <p class="text-sm text-brand-muted leading-relaxed">${product.fabric}. A limited single-set design — once it's gone, it's gone. Styled for ${product.category.toLowerCase()} days and effortlessly re-wearable.</p>

        <div>
          <div class="flex items-center justify-between mb-2">
            <p class="text-xs font-bold uppercase tracking-widest text-brand-muted">Colour: <span id="color-name" class="text-brand-ink">${product.colors[0]}</span></p>
          </div>
          <div class="flex flex-wrap gap-2.5">${colorSwatches}</div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-2">
            <p class="text-xs font-bold uppercase tracking-widest text-brand-muted">Size: <span id="size-name" class="text-brand-ink">${product.sizes[0]}</span></p>
            <button type="button" id="size-guide" class="text-xs font-semibold text-brand-rose hover:text-brand-rose-dark">Size guide</button>
          </div>
          <div class="flex flex-wrap gap-2">${sizeButtons}</div>
        </div>

        <div class="flex items-center gap-4">
          <div class="flex items-center gap-3 bg-white border border-stone-200 rounded-xl px-2 py-1.5">
            <button type="button" id="qty-minus" class="w-8 h-8 text-lg font-bold text-brand-ink hover:text-brand-rose">−</button>
            <span id="qty-value" class="text-sm font-bold min-w-[20px] text-center">1</span>
            <button type="button" id="qty-plus" class="w-8 h-8 text-lg font-bold text-brand-ink hover:text-brand-rose">+</button>
          </div>
          <span class="text-xs text-emerald-700 font-semibold">● In stock · Ships same day in Anantapur</span>
        </div>

        <div class="flex flex-col sm:flex-row gap-3">
          <button type="button" id="add-to-bag" class="flex-1 bg-brand-rose hover:bg-brand-rose-dark text-white font-bold py-4 rounded-xl text-sm shadow-md shadow-brand-rose/20 transition">Add to Bag</button>
          <button type="button" id="buy-now" class="flex-1 bg-brand-ink hover:bg-brand-rose text-white font-bold py-4 rounded-xl text-sm transition">Buy Now</button>
          <button type="button" id="wish-btn" aria-pressed="${wished}" aria-label="Save to wishlist" class="w-14 h-14 shrink-0 rounded-xl border border-stone-300 bg-white flex items-center justify-center transition hover:border-brand-rose ${wished ? "text-brand-rose" : "text-brand-muted"}">
            <svg class="w-5 h-5" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 000-7.8z"/></svg>
          </button>
        </div>

        <div class="grid grid-cols-3 gap-2 text-center text-[11px] text-brand-muted pt-2 border-t border-stone-200">
          <div><p class="text-base">🚚</p><p class="mt-1">Same-day local delivery</p></div>
          <div><p class="text-base">🧵</p><p class="mt-1">24-hr fitting help</p></div>
          <div><p class="text-base">↩️</p><p class="mt-1">Easy 3-day exchange</p></div>
        </div>

        <!-- Tabs -->
        <div class="border-t border-stone-200 pt-4">
          <div class="flex gap-2 flex-wrap">
            <button type="button" data-tab="desc" class="tab-btn px-4 py-2 rounded-xl text-xs font-bold bg-brand-ink text-white transition">Description</button>
            <button type="button" data-tab="fabric" class="tab-btn px-4 py-2 rounded-xl text-xs font-bold bg-white border border-stone-200 text-brand-ink transition">Fabric & Care</button>
            <button type="button" data-tab="ship" class="tab-btn px-4 py-2 rounded-xl text-xs font-bold bg-white border border-stone-200 text-brand-ink transition">Delivery</button>
          </div>
          <div class="mt-3 text-sm text-brand-muted leading-relaxed min-h-[72px]">
            <p data-panel="desc">A curated ${product.category.toLowerCase()} essential in ${product.fabric.toLowerCase()}. Designed for a flattering fit with breathable comfort, it pairs effortlessly with your existing wardrobe for day-to-night looks.</p>
            <p data-panel="fabric" class="hidden">${product.fabric}. Gentle hand wash or dry clean. Do not bleach. Warm iron on reverse. Colour may vary slightly under different lighting.</p>
            <p data-panel="ship" class="hidden">Same-day home delivery within Anantapur city, or free in-store pickup at Kovur Nagar. WhatsApp confirmation before dispatch. Cash on delivery and UPI accepted.</p>
          </div>
        </div>
      </div>
    </div>

    <section class="mt-16">
      <div class="flex items-end justify-between gap-4 mb-6">
        <div>
          <span class="text-xs font-bold uppercase tracking-[0.18em] text-brand-rose">Complete the look</span>
          <h2 class="font-serif text-3xl font-bold text-brand-ink mt-1">You May Also Love</h2>
        </div>
        <a href="shop.html?category=${encodeURIComponent(product.category)}" class="text-sm font-semibold text-brand-rose hover:text-brand-rose-dark">View all →</a>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        ${related
          .map(
            p => `
          <a href="product.html?id=${p.id}" class="reveal group bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs">
            <div class="relative aspect-[4/5] bg-stone-100 overflow-hidden">
              <img src="${p.image}" alt="${p.name}" loading="lazy" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            </div>
            <div class="p-4">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-brand-rose">${p.category}</p>
              <h3 class="font-serif text-base font-bold text-brand-ink leading-snug mt-0.5">${p.name}</h3>
              <p class="text-sm font-bold text-brand-ink mt-1">${formatINR(p.price)} <span class="text-xs text-brand-muted line-through font-normal">${formatINR(p.mrp)}</span></p>
            </div>
          </a>`
          )
          .join("")}
      </div>
    </section>
  `;

  /* ---- interactions ---- */
  let selectedSize = product.sizes[0];
  let selectedColor = product.colors[0];
  let qty = 1;

  const qtyValue = document.getElementById("qty-value");
  document.getElementById("qty-plus").addEventListener("click", () => {
    qty = Math.min(9, qty + 1);
    qtyValue.textContent = qty;
  });
  document.getElementById("qty-minus").addEventListener("click", () => {
    qty = Math.max(1, qty - 1);
    qtyValue.textContent = qty;
  });

  root.querySelectorAll(".size-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedSize = btn.dataset.size;
      root.querySelectorAll(".size-btn").forEach(b => {
        b.className =
          "size-btn w-11 h-11 rounded-xl text-sm font-bold transition border bg-white text-brand-ink border-stone-200 hover:border-brand-rose";
      });
      btn.className =
        "size-btn w-11 h-11 rounded-xl text-sm font-bold transition border bg-brand-ink text-white border-brand-ink";
      document.getElementById("size-name").textContent = selectedSize;
    });
  });

  root.querySelectorAll(".color-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedColor = btn.dataset.color;
      root.querySelectorAll(".color-swatch").forEach(b => b.classList.remove("ring-2", "ring-brand-ink", "ring-offset-2"));
      btn.classList.add("ring-2", "ring-brand-ink", "ring-offset-2");
      document.getElementById("color-name").textContent = selectedColor;
    });
  });

  root.querySelectorAll(".thumb").forEach(thumb => {
    thumb.addEventListener("click", () => {
      document.getElementById("main-image").src = thumb.dataset.thumb;
      root.querySelectorAll(".thumb").forEach(t => t.classList.remove("border-brand-rose"));
      thumb.classList.add("border-brand-rose");
    });
  });

  root.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      root.querySelectorAll(".tab-btn").forEach(b => {
        b.className = "tab-btn px-4 py-2 rounded-xl text-xs font-bold bg-white border border-stone-200 text-brand-ink transition";
      });
      btn.className = "tab-btn px-4 py-2 rounded-xl text-xs font-bold bg-brand-ink text-white transition";
      root.querySelectorAll("[data-panel]").forEach(p => {
        p.classList.toggle("hidden", p.dataset.panel !== btn.dataset.tab);
      });
    });
  });

  document.getElementById("size-guide").addEventListener("click", () => {
    showToast("Sizes: S (34–36) · M (36–38) · L (38–40) · XL (40–42) in inches");
  });

  const doAdd = () => {
    addToCart(product.id, { size: selectedSize, color: selectedColor, qty });
    showToast(`Added "${product.name}" (${selectedSize} · ${selectedColor}) to your bag`);
  };
  document.getElementById("add-to-bag").addEventListener("click", doAdd);
  document.getElementById("buy-now").addEventListener("click", () => {
    doAdd();
    window.location.href = "checkout.html";
  });

  const wishBtn = document.getElementById("wish-btn");
  wishBtn.addEventListener("click", () => {
    const added = toggleWishlist(product.id);
    wishBtn.setAttribute("aria-pressed", String(added));
    wishBtn.classList.toggle("text-brand-rose", added);
    wishBtn.classList.toggle("text-brand-muted", !added);
    wishBtn.querySelector("svg").setAttribute("fill", added ? "currentColor" : "none");
  });

  document.title = `${product.name} | L2M Women's Street`;
}

initReveals();
