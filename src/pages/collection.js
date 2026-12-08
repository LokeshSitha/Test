import "../style.css";
import {
  PRODUCTS,
  CATEGORIES,
  CATEGORY_BLURB,
  formatINR,
  getWishlist,
  toggleWishlist,
  addToCart,
  mountChrome,
  initReveals,
  observeReveals,
  showToast
} from "../store.js";

mountChrome({ active: "collection" });

const grid = document.getElementById("collection-grid");

const collections = CATEGORIES.map(category => {
  const items = PRODUCTS.filter(p => p.category === category);
  const hero = items[0];
  return { category, items, hero, blurb: CATEGORY_BLURB[category] };
});

grid.innerHTML = collections
  .map(
    (collection, index) => `
    <a href="shop.html?category=${encodeURIComponent(collection.category)}" class="reveal group relative rounded-3xl overflow-hidden border border-stone-200/80 shadow-sm ${index === 0 ? "sm:col-span-2" : ""}" style="--reveal-delay:${index * 90}ms">
      <div class="aspect-[16/10] sm:aspect-[16/9] bg-stone-200 overflow-hidden">
        <img src="${collection.hero.image}" alt="${collection.category}" loading="lazy" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
      </div>
      <div class="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-brand-ink/25 to-transparent"></div>
      <div class="absolute bottom-0 left-0 right-0 p-6 sm:p-7 text-white">
        <span class="text-[11px] uppercase tracking-[0.2em] text-brand-gold font-bold">${collection.items.length} pieces</span>
        <h2 class="font-serif text-2xl sm:text-3xl font-bold mt-1">${collection.category}</h2>
        <p class="text-sm text-stone-200 mt-1 max-w-md">${collection.blurb}</p>
        <span class="inline-flex items-center gap-2 mt-3 bg-white text-brand-ink px-4 py-2 rounded-xl text-xs font-bold group-hover:bg-brand-rose group-hover:text-white transition">Explore collection →</span>
      </div>
    </a>
  `
  )
  .join("");

/* Best sellers strip */
const best = PRODUCTS.slice().sort((a, b) => b.discountPct - a.discountPct).slice(0, 8);
document.getElementById("best-grid").innerHTML = best
  .map(
    (product, index) => `
    <article class="reveal group bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs" style="--reveal-delay:${(index % 4) * 50}ms">
      <a href="product.html?id=${product.id}" class="block relative aspect-[4/5] bg-stone-100 overflow-hidden">
        <img src="${product.image}" alt="${product.name}" loading="lazy" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
        <span class="absolute top-3 left-3 bg-brand-rose text-white text-[10px] font-bold px-2.5 py-1 rounded-full">${product.discountPct}% OFF</span>
        <button type="button" data-wish="${product.id}" class="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center ${getWishlist().includes(product.id) ? "text-brand-rose" : "text-brand-muted"}">
          <svg class="w-4 h-4" fill="${getWishlist().includes(product.id) ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 000-7.8z"/></svg>
        </button>
      </a>
      <div class="p-4">
        <p class="text-[10px] font-semibold uppercase tracking-wider text-brand-rose">${product.category}</p>
        <h3 class="font-serif text-base font-bold text-brand-ink leading-snug mt-0.5"><a href="product.html?id=${product.id}" class="hover:text-brand-rose">${product.name}</a></h3>
        <p class="text-sm font-bold text-brand-ink mt-1">${formatINR(product.price)} <span class="text-xs text-brand-muted line-through font-normal">${formatINR(product.mrp)}</span></p>
        <button type="button" data-add="${product.id}" class="mt-3 w-full bg-brand-cream hover:bg-brand-rose text-brand-ink hover:text-white border border-stone-200 hover:border-brand-rose font-semibold py-2.5 rounded-xl text-xs transition">+ Add to Bag</button>
      </div>
    </article>
  `
  )
  .join("");

document.querySelectorAll("[data-add]").forEach(btn => {
  btn.addEventListener("click", () => {
    const result = addToCart(btn.dataset.add);
    if (result) showToast(`Added "${result.product.name}" to your bag`);
  });
});
document.querySelectorAll("[data-wish]").forEach(btn => {
  btn.addEventListener("click", event => {
    event.preventDefault();
    const added = toggleWishlist(btn.dataset.wish);
    btn.classList.toggle("text-brand-rose", added);
    btn.classList.toggle("text-brand-muted", !added);
    btn.querySelector("svg").setAttribute("fill", added ? "currentColor" : "none");
  });
});

initReveals();
observeReveals(grid);
