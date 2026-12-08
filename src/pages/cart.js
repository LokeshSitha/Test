import "../style.css";
import {
  getCart,
  updateCartQty,
  removeCartItem,
  cartTotals,
  formatINR,
  mountChrome,
  initReveals,
  observeReveals,
  showToast
} from "../store.js";

mountChrome({ active: "cart" });

const root = document.getElementById("cart-page");
const PROMO_KEY = "l2m_promo";
let promo = sessionStorage.getItem(PROMO_KEY) || "";

function discountFor(subtotal) {
  if (promo === "STUDENT10") return Math.round(subtotal * 0.1);
  return 0;
}

function render() {
  const cart = getCart();
  const totals = cartTotals();

  if (!cart.length) {
    root.innerHTML = `
      <div class="max-w-xl mx-auto text-center py-16">
        <div class="w-20 h-20 mx-auto rounded-3xl bg-brand-sand flex items-center justify-center text-3xl mb-4">🛍️</div>
        <h1 class="font-serif text-3xl font-bold text-brand-ink">Your bag is empty</h1>
        <p class="text-brand-muted mt-2">Explore the collection and add pieces to your bag to check out.</p>
        <a href="shop.html" class="inline-block mt-6 bg-brand-rose hover:bg-brand-rose-dark text-white px-6 py-3.5 rounded-xl font-semibold text-sm transition">Start Shopping</a>
      </div>
    `;
    return;
  }

  const discount = discountFor(totals.subtotal);
  const delivery = totals.subtotal - discount >= 1499 ? 0 : 49;
  const total = totals.subtotal - discount + delivery;
  const savings = totals.mrpTotal - totals.subtotal + discount;

  root.innerHTML = `
    <div class="flex items-end justify-between gap-4 mb-6">
      <div>
        <span class="text-xs font-bold uppercase tracking-[0.18em] text-brand-rose">Almost yours</span>
        <h1 class="font-serif text-3xl sm:text-4xl font-bold text-brand-ink mt-1">Your Shopping Bag</h1>
        <p class="text-sm text-brand-muted mt-1">${totals.items} ${totals.items === 1 ? "piece" : "pieces"} · Free local delivery over ₹1,499</p>
      </div>
      <a href="shop.html" class="hidden sm:inline-flex text-sm font-semibold text-brand-rose hover:text-brand-rose-dark">← Continue shopping</a>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
      <div class="space-y-4">
        ${cart
          .map(
            (item, index) => `
          <div class="reveal bg-white rounded-3xl border border-stone-200/80 p-4 flex gap-4">
            <a href="product.html?id=${item.id}" class="shrink-0">
              <img src="${item.image}" onerror="this.src='https://placehold.co/150x180/F2ECE4/9F3A55?text=Item'" alt="${item.name}" class="w-24 h-28 rounded-2xl object-cover bg-stone-100" />
            </a>
            <div class="flex-1 min-w-0 flex flex-col">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="text-[10px] font-semibold uppercase tracking-wider text-brand-rose">${item.category || "L2M Edit"}</p>
                  <h3 class="font-serif text-lg font-bold text-brand-ink leading-snug"><a href="product.html?id=${item.id}" class="hover:text-brand-rose">${item.name}</a></h3>
                  <p class="text-xs text-brand-muted mt-0.5">Size <span class="font-bold text-brand-ink">${item.size}</span>${item.color ? ` · ${item.color}` : ""} · Code ${item.id}</p>
                </div>
                <button type="button" data-remove="${index}" aria-label="Remove item" class="text-brand-muted hover:text-brand-rose transition">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
              <div class="mt-auto pt-3 flex items-center justify-between">
                <div class="flex items-center gap-3 bg-brand-cream border border-stone-200 rounded-xl px-2 py-1">
                  <button type="button" data-dec="${index}" class="w-7 h-7 text-base font-bold text-brand-ink hover:text-brand-rose">−</button>
                  <span class="text-sm font-bold min-w-[18px] text-center">${item.qty}</span>
                  <button type="button" data-inc="${index}" class="w-7 h-7 text-base font-bold text-brand-ink hover:text-brand-rose">+</button>
                </div>
                <div class="text-right">
                  <p class="text-base font-bold text-brand-ink">${formatINR(item.price * item.qty)}</p>
                  <p class="text-xs text-brand-muted line-through">${formatINR(item.mrp * item.qty)}</p>
                </div>
              </div>
            </div>
          </div>
        `
          )
          .join("")}
        <a href="shop.html" class="inline-flex sm:hidden text-sm font-semibold text-brand-rose">← Continue shopping</a>
      </div>

      <!-- Summary -->
      <aside class="lg:sticky lg:top-28 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
        <h2 class="font-serif text-xl font-bold text-brand-ink">Order Summary</h2>
        <div class="space-y-2 text-sm">
          <div class="flex justify-between"><span class="text-brand-muted">Subtotal (MRP)</span><span class="text-brand-ink">${formatINR(totals.mrpTotal)}</span></div>
          <div class="flex justify-between"><span class="text-brand-muted">Launch offer savings</span><span class="text-emerald-700 font-semibold">− ${formatINR(totals.mrpTotal - totals.subtotal)}</span></div>
          ${discount ? `<div class="flex justify-between"><span class="text-brand-muted">Promo (${promo})</span><span class="text-emerald-700 font-semibold">− ${formatINR(discount)}</span></div>` : ""}
          <div class="flex justify-between"><span class="text-brand-muted">Delivery</span><span class="text-brand-ink">${delivery === 0 ? "Free" : formatINR(delivery)}</span></div>
        </div>

        <div class="border-t border-stone-200 pt-3 flex justify-between items-baseline">
          <span class="font-semibold text-brand-ink">Total</span>
          <span class="font-serif text-2xl font-bold text-brand-ink">${formatINR(total)}</span>
        </div>
        <p class="text-xs text-emerald-700 font-semibold">You save ${formatINR(savings)} on this order 🎉</p>

        <div class="flex gap-2">
          <input id="promo-input" type="text" value="${promo}" placeholder="Promo code" class="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose" />
          <button id="apply-promo" type="button" class="bg-brand-ink hover:bg-brand-rose text-white px-4 rounded-xl text-xs font-bold transition">Apply</button>
        </div>
        <p class="text-[11px] text-brand-muted">Try <span class="font-bold text-brand-ink">STUDENT10</span> for an extra 10% off.</p>

        <a href="checkout.html" class="block text-center bg-brand-rose hover:bg-brand-rose-dark text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-brand-rose/20 transition">Proceed to Checkout</a>
        <p class="text-[11px] text-brand-muted text-center">Secure dummy checkout · No real payment taken</p>
      </aside>
    </div>
  `;

  root.querySelectorAll("[data-inc]").forEach(btn => {
    btn.addEventListener("click", () => {
      updateCartQty(Number(btn.dataset.inc), 1);
      render();
    });
  });
  root.querySelectorAll("[data-dec]").forEach(btn => {
    btn.addEventListener("click", () => {
      updateCartQty(Number(btn.dataset.dec), -1);
      render();
    });
  });
  root.querySelectorAll("[data-remove]").forEach(btn => {
    btn.addEventListener("click", () => {
      removeCartItem(Number(btn.dataset.remove));
      showToast("Item removed from your bag");
      render();
    });
  });

  document.getElementById("apply-promo").addEventListener("click", () => {
    const value = document.getElementById("promo-input").value.trim().toUpperCase();
    if (value === "STUDENT10") {
      promo = value;
      sessionStorage.setItem(PROMO_KEY, promo);
      showToast("Promo applied — extra 10% off!");
      render();
    } else if (!value) {
      promo = "";
      sessionStorage.removeItem(PROMO_KEY);
      render();
    } else {
      showToast("Invalid promo code");
    }
  });

  observeReveals(root);
}

initReveals();
render();
