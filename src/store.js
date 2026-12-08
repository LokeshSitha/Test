import { PRODUCTS as RAW_PRODUCTS } from "./products.js";

export const CART_KEY = "aura_boutique_cart";
export const WISHLIST_KEY = "aura_boutique_wishlist";

const COLOR_MAP = {
  "WST-101": ["White", "Sky Blue", "Sand"],
  "WST-102": ["Sage", "Black", "Rose"],
  "WST-103": ["Mocha", "Black", "Camel"],
  "WST-104": ["Ivory", "Blush", "Mint"],
  "WST-105": ["Ivory", "Sand", "Grey"],
  "WST-106": ["Charcoal", "Navy", "Mocha"],
  "ETH-201": ["Indigo", "Marigold", "Coral"],
  "ETH-202": ["Crimson", "Emerald", "Navy"],
  "ETH-203": ["Mustard", "Teal", "Rust"],
  "ETH-204": ["Lavender", "Mint", "Peach"],
  "OCC-301": ["Rose Gold", "Champagne", "Blush"],
  "OCC-302": ["Emerald", "Wine", "Sapphire"],
  "OCC-303": ["Ivory", "Gold", "Blush"],
  "OCC-304": ["Wine", "Midnight", "Bronze"],
  "OCC-305": ["Scarlet", "Black", "Champagne"],
  "OCC-306": ["Emerald", "Navy", "Wine"]
};

export const COLOR_HEX = {
  White: "#f8f8f6",
  Ivory: "#f1e8d7",
  Sand: "#e0d2bd",
  Champagne: "#e7d3a8",
  Gold: "#c9a94f",
  Blush: "#e8c4c8",
  Rose: "#c97a8f",
  "Rose Gold": "#d9a08e",
  Peach: "#f0c4a8",
  Mint: "#bcd8c6",
  Sage: "#a3b18a",
  Lavender: "#c9b6e4",
  "Sky Blue": "#a8c7e0",
  Indigo: "#3b4a86",
  Navy: "#2b3252",
  Sapphire: "#2f4b8f",
  Teal: "#2f7d7a",
  Emerald: "#2f6b52",
  Charcoal: "#3a3a3c",
  Black: "#1f1b1d",
  Grey: "#9a9a9a",
  Mocha: "#7b5b47",
  Camel: "#b98d5f",
  Rust: "#a9552f",
  Coral: "#e07a5f",
  Marigold: "#d99a2b",
  Mustard: "#c8a13a",
  Crimson: "#9b1c31",
  Scarlet: "#b3261e",
  Wine: "#6d1f2e",
  Midnight: "#1c2438",
  Bronze: "#9c6b3f"
};

export const PRODUCTS = RAW_PRODUCTS.map(product => ({
  ...product,
  colors: COLOR_MAP[product.id] || ["Black"],
  gallery: [product.image, product.backImage],
  discountPct: Math.round(((product.mrp - product.price) / product.mrp) * 100)
}));

export const CATEGORIES = ["Trendy Western", "Ethnic & Festive", "Occasion & Party"];
export const SIZES = ["S", "M", "L", "XL"];
export const ALL_COLORS = Array.from(new Set(PRODUCTS.flatMap(p => p.colors))).sort();

export const CATEGORY_BLURB = {
  "Trendy Western": "Korean-fit shirts, dresses and tailored co-ords for everyday street style.",
  "Ethnic & Festive": "Handpicked kurti sets, anarkalis and dupattas for celebrations and poojas.",
  "Occasion & Party": "Statement gowns, lehengas and saree-drapes for weddings and evenings out."
};

export function getProduct(id) {
  return PRODUCTS.find(product => product.id === id);
}

export function formatINR(value) {
  return "₹" + Number(value || 0).toLocaleString("en-IN");
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/* ---------------- Cart ---------------- */
export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateBadges();
}

export function addToCart(productId, { size, color, qty = 1 } = {}) {
  const product = getProduct(productId);
  if (!product) return null;
  const chosenSize = size || product.sizes[0];
  const chosenColor = color || product.colors[0];
  const cart = getCart();
  const existing = cart.find(
    item => item.id === productId && item.size === chosenSize && item.color === chosenColor
  );
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      size: chosenSize,
      color: chosenColor,
      image: product.image,
      qty
    });
  }
  saveCart(cart);
  return { product, size: chosenSize, color: chosenColor };
}

export function updateCartQty(index, delta) {
  const cart = getCart();
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart(cart);
  return cart;
}

export function removeCartItem(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
  return cart;
}

export function clearCart() {
  saveCart([]);
}

export function cartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

export function cartTotals() {
  return getCart().reduce(
    (acc, item) => {
      acc.subtotal += item.price * item.qty;
      acc.mrpTotal += item.mrp * item.qty;
      acc.items += item.qty;
      return acc;
    },
    { subtotal: 0, mrpTotal: 0, items: 0 }
  );
}

/* ---------------- Wishlist ---------------- */
export function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveWishlist(list) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
  updateBadges();
}

export function isWished(productId) {
  return getWishlist().includes(productId);
}

export function toggleWishlist(productId) {
  const list = getWishlist();
  const index = list.indexOf(productId);
  const product = getProduct(productId);
  if (index >= 0) {
    list.splice(index, 1);
    saveWishlist(list);
    showToast(`Removed "${product?.name || "Outfit"}" from saved`);
    return false;
  }
  list.push(productId);
  saveWishlist(list);
  showToast(`Saved "${product?.name || "Outfit"}" for later`);
  return true;
}

/* ---------------- UI helpers ---------------- */
export function updateBadges() {
  const count = cartCount();
  document.querySelectorAll(".js-cart-count").forEach(el => {
    el.textContent = count;
    el.classList.toggle("hidden", count === 0);
  });
  const wishCount = getWishlist().length;
  document.querySelectorAll(".js-wish-count").forEach(el => {
    el.textContent = wishCount;
    el.classList.toggle("hidden", wishCount === 0);
  });
}

let toastTimer;
export function showToast(text) {
  let toast = document.getElementById("app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "app-toast";
    toast.className =
      "fixed bottom-5 left-1/2 -translate-x-1/2 z-[80] bg-brand-ink text-white px-5 py-3 rounded-2xl shadow-xl text-xs sm:text-sm font-medium flex items-center gap-2 transition-all duration-300 opacity-0 translate-y-3 pointer-events-none";
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  requestAnimationFrame(() => {
    toast.classList.remove("opacity-0", "translate-y-3");
  });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-3");
  }, 2600);
}

let revealObserver;
export function observeReveals(root = document) {
  const targets = root.querySelectorAll(".reveal:not(.is-visible)");
  if (!("IntersectionObserver" in window)) {
    targets.forEach(el => el.classList.add("is-visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
  }
  targets.forEach(el => revealObserver.observe(el));
}

export function initReveals() {
  observeReveals(document);
}

/* ---------------- Shared header / footer ---------------- */
const NAV = [
  { key: "home", label: "Home", href: "index.html" },
  { key: "shop", label: "Shop", href: "shop.html" },
  { key: "collection", label: "Collections", href: "collection.html" },
  { key: "about", label: "About", href: "about.html" },
  { key: "contact", label: "Contact", href: "contact.html" }
];

function navLinks(active, mobile = false) {
  const base = mobile
    ? "block px-4 py-3 rounded-xl text-sm font-medium transition"
    : "text-sm font-medium transition hover:text-brand-rose";
  return NAV.map(
    item =>
      `<a href="${item.href}" class="${base} ${
        item.key === active ? "text-brand-rose font-semibold" : "text-brand-muted"
      }">${item.label}</a>`
  ).join("");
}

function headerHTML(active) {
  return `
    <div class="bg-brand-ink text-brand-cream text-[11px] sm:text-sm py-2 px-4 text-center tracking-wide">
      <span>✨ Free 24-hr fitting • Cash on Delivery in Anantapur • Order on WhatsApp</span>
    </div>
    <header id="site-header" class="sticky top-0 z-40 bg-brand-cream/95 backdrop-blur-md border-b border-stone-200/80">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        <a href="index.html" class="flex items-center gap-2.5 group">
          <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-rose text-white flex items-center justify-center font-serif text-[11px] sm:text-xs font-bold tracking-tight shadow-sm group-hover:bg-brand-rose-dark transition">L2M</div>
          <div>
            <span class="font-serif text-lg sm:text-2xl font-bold tracking-tight text-brand-ink block leading-none">L2M Women's Street</span>
            <span class="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-brand-muted mt-0.5">Uniquely You. Exclusively L2M</span>
          </div>
        </a>
        <nav class="hidden md:flex items-center gap-7">${navLinks(active)}</nav>
        <div class="flex items-center gap-2">
          <a href="shop.html?wishlist=1" aria-label="Saved outfits" class="relative p-2.5 rounded-xl border border-stone-200 bg-white text-brand-muted hover:text-brand-rose hover:border-brand-rose transition">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 000-7.8z"/></svg>
            <span class="js-wish-count absolute -top-1.5 -right-1.5 bg-brand-gold text-brand-ink text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center hidden">0</span>
          </a>
          <a href="cart.html" aria-label="Open shopping bag" class="relative flex items-center gap-2 bg-brand-ink hover:bg-brand-rose text-white px-3.5 sm:px-4 py-2.5 rounded-xl font-medium text-sm transition shadow-sm">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
            <span class="hidden sm:inline">Bag</span>
            <span class="js-cart-count bg-brand-gold text-brand-ink text-xs font-bold px-2 py-0.5 rounded-full hidden">0</span>
          </a>
          <button id="mobile-menu-toggle" aria-label="Open menu" aria-expanded="false" class="md:hidden p-2.5 rounded-xl border border-stone-200 bg-white text-brand-ink">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
        </div>
      </div>
      <div id="mobile-menu" class="md:hidden hidden border-t border-stone-200 bg-brand-cream px-4 py-3 space-y-1">
        ${navLinks(active, true)}
        <a href="cart.html" class="block px-4 py-3 rounded-xl text-sm font-semibold bg-brand-rose text-white text-center mt-2">View Bag</a>
      </div>
    </header>
  `;
}

function footerHTML() {
  return `
    <footer class="bg-brand-ink text-stone-400 text-sm mt-16 border-t border-stone-800">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div class="md:col-span-2 space-y-3">
          <p class="font-serif text-2xl text-white font-bold">L2M Women's Street</p>
          <p class="text-brand-gold text-xs uppercase tracking-[0.2em]">Uniquely You. Exclusively L2M</p>
          <p class="max-w-md text-stone-400 text-sm leading-relaxed">Curated women's street, ethnic and occasion wear from the heart of Anantapur. Limited single-set pieces so your look stays uniquely yours.</p>
          <a href="contact.html" class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition">💬 Chat with us</a>
        </div>
        <div>
          <p class="text-white font-semibold mb-3 text-xs uppercase tracking-widest">Shop</p>
          <ul class="space-y-2">
            <li><a href="shop.html" class="hover:text-brand-rose transition">All Products</a></li>
            <li><a href="collection.html" class="hover:text-brand-rose transition">Collections</a></li>
            <li><a href="shop.html?category=Ethnic%20%26%20Festive" class="hover:text-brand-rose transition">Ethnic & Festive</a></li>
            <li><a href="shop.html?category=Occasion%20%26%20Party" class="hover:text-brand-rose transition">Occasion Wear</a></li>
            <li><a href="cart.html" class="hover:text-brand-rose transition">Your Bag</a></li>
          </ul>
        </div>
        <div>
          <p class="text-white font-semibold mb-3 text-xs uppercase tracking-widest">Visit Us</p>
          <ul class="space-y-2">
            <li>1st Floor, Boutique Plaza</li>
            <li>Kovur Nagar, Anantapur</li>
            <li>Andhra Pradesh 515004</li>
            <li class="text-brand-gold">Open Daily 10:30 AM – 9:00 PM</li>
            <li><a href="about.html" class="hover:text-brand-rose transition">Our Story</a> · <a href="contact.html" class="hover:text-brand-rose transition">Contact</a></li>
          </ul>
        </div>
      </div>
      <div class="border-t border-stone-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <p>© 2026 L2M Women's Street Anantapur. All rights reserved.</p>
          <p>Cash on Delivery (Anantapur City) • UPI • In-Store Pickup</p>
        </div>
      </div>
    </footer>
  `;
}

export function mountChrome({ active = "home" } = {}) {
  const header = document.getElementById("app-header");
  const footer = document.getElementById("app-footer");
  if (header) header.innerHTML = headerHTML(active);
  if (footer) footer.innerHTML = footerHTML();

  const toggle = document.getElementById("mobile-menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("hidden");
      toggle.setAttribute("aria-expanded", String(!open));
    });
  }
  updateBadges();
}

export function renderStars(rating = 4.8) {
  const full = Math.round(rating);
  return Array.from({ length: 5 }, (_, i) => (i < full ? "★" : "☆")).join("");
}
