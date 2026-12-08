import "../style.css";
import {
  getCart,
  cartTotals,
  clearCart,
  formatINR,
  mountChrome,
  initReveals,
  observeReveals,
  showToast
} from "../store.js";

mountChrome({ active: "cart" });

const root = document.getElementById("checkout-page");
const PROMO_KEY = "l2m_promo";
const promoSaved = sessionStorage.getItem(PROMO_KEY) || "";

function discountFor(subtotal) {
  return promoSaved === "STUDENT10" ? Math.round(subtotal * 0.1) : 0;
}

function renderEmpty() {
  root.innerHTML = `
    <div class="max-w-xl mx-auto text-center py-16">
      <div class="w-20 h-20 mx-auto rounded-3xl bg-brand-sand flex items-center justify-center text-3xl mb-4">🧾</div>
      <h1 class="font-serif text-3xl font-bold text-brand-ink">Nothing to check out</h1>
      <p class="text-brand-muted mt-2">Your bag is empty. Add a few pieces first.</p>
      <a href="shop.html" class="inline-block mt-6 bg-brand-rose hover:bg-brand-rose-dark text-white px-6 py-3.5 rounded-xl font-semibold text-sm transition">Browse the Collection</a>
    </div>
  `;
}

function renderCheckout() {
  const cart = getCart();
  if (!cart.length) {
    renderEmpty();
    return;
  }
  const totals = cartTotals();
  const discount = discountFor(totals.subtotal);

  root.innerHTML = `
    <div class="mb-6">
      <span class="text-xs font-bold uppercase tracking-[0.18em] text-brand-rose">Secure checkout</span>
      <h1 class="font-serif text-3xl sm:text-4xl font-bold text-brand-ink mt-1">Checkout</h1>
      <p class="text-sm text-brand-muted mt-1">Dummy checkout — no real payment is processed.</p>
    </div>

    <form id="checkout-form" class="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start" novalidate>
      <div class="space-y-5">
        <!-- Contact -->
        <section class="bg-white rounded-3xl border border-stone-200/80 p-6">
          <h2 class="font-serif text-xl font-bold text-brand-ink mb-4">1. Contact details</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Full name</label>
              <input name="name" type="text" required placeholder="Priya Reddy" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Phone</label>
              <input name="phone" type="tel" required inputmode="numeric" placeholder="98765 43210" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Email</label>
              <input name="email" type="email" required placeholder="you@email.com" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
          </div>
        </section>

        <!-- Fulfilment -->
        <section class="bg-white rounded-3xl border border-stone-200/80 p-6">
          <h2 class="font-serif text-xl font-bold text-brand-ink mb-4">2. Delivery</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="flex items-center gap-3 border border-stone-200 rounded-xl p-3.5 cursor-pointer has-[:checked]:border-brand-rose has-[:checked]:bg-brand-cream">
              <input type="radio" name="fulfilment" value="delivery" checked class="accent-[#9f3a55]" />
              <span class="text-sm"><span class="font-semibold text-brand-ink block">Home Delivery</span><span class="text-xs text-brand-muted">Anantapur city</span></span>
            </label>
            <label class="flex items-center gap-3 border border-stone-200 rounded-xl p-3.5 cursor-pointer has-[:checked]:border-brand-rose has-[:checked]:bg-brand-cream">
              <input type="radio" name="fulfilment" value="pickup" class="accent-[#9f3a55]" />
              <span class="text-sm"><span class="font-semibold text-brand-ink block">Store Pickup</span><span class="text-xs text-brand-muted">Kovur Nagar · Free</span></span>
            </label>
          </div>
          <div id="address-fields" class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Address</label>
              <input name="address" type="text" placeholder="House no, street" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Area / Locality</label>
              <input name="area" type="text" placeholder="Kovur Nagar" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Pincode</label>
              <input name="pincode" type="text" inputmode="numeric" placeholder="515004" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
          </div>
        </section>

        <!-- Payment -->
        <section class="bg-white rounded-3xl border border-stone-200/80 p-6">
          <h2 class="font-serif text-xl font-bold text-brand-ink mb-4">3. Payment</h2>
          <div class="space-y-2.5">
            <label class="flex items-center gap-3 border border-stone-200 rounded-xl p-3.5 cursor-pointer has-[:checked]:border-brand-rose has-[:checked]:bg-brand-cream">
              <input type="radio" name="payment" value="cod" checked class="accent-[#9f3a55]" />
              <span class="text-sm font-semibold text-brand-ink">Cash on Delivery</span>
            </label>
            <label class="flex items-center gap-3 border border-stone-200 rounded-xl p-3.5 cursor-pointer has-[:checked]:border-brand-rose has-[:checked]:bg-brand-cream">
              <input type="radio" name="payment" value="upi" class="accent-[#9f3a55]" />
              <span class="text-sm font-semibold text-brand-ink">UPI (dummy)</span>
            </label>
            <label class="flex items-center gap-3 border border-stone-200 rounded-xl p-3.5 cursor-pointer has-[:checked]:border-brand-rose has-[:checked]:bg-brand-cream">
              <input type="radio" name="payment" value="card" class="accent-[#9f3a55]" />
              <span class="text-sm font-semibold text-brand-ink">Card (dummy)</span>
            </label>
          </div>
          <div id="card-fields" class="hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Card number</label>
              <input name="card" type="text" inputmode="numeric" placeholder="4242 4242 4242 4242" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">Expiry</label>
              <input name="expiry" type="text" placeholder="MM/YY" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-widest text-brand-muted mb-1.5">CVV</label>
              <input name="cvv" type="password" inputmode="numeric" placeholder="123" class="w-full px-4 py-3 rounded-xl bg-brand-cream border border-stone-200 text-sm focus:outline-none focus:border-brand-rose transition" />
            </div>
          </div>
        </section>
      </div>

      <!-- Summary -->
      <aside class="lg:sticky lg:top-28 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4">
        <h2 class="font-serif text-xl font-bold text-brand-ink">Order Summary</h2>
        <div class="space-y-3 max-h-64 overflow-y-auto pr-1">
          ${cart
            .map(
              item => `
            <div class="flex items-center gap-3">
              <img src="${item.image}" onerror="this.src='https://placehold.co/80x100/F2ECE4/9F3A55?text=Item'" alt="${item.name}" class="w-12 h-14 rounded-lg object-cover bg-stone-100" />
              <div class="flex-1 min-w-0">
                <p class="text-xs font-semibold text-brand-ink truncate">${item.name}</p>
                <p class="text-[11px] text-brand-muted">${item.size}${item.color ? ` · ${item.color}` : ""} × ${item.qty}</p>
              </div>
              <span class="text-xs font-bold text-brand-ink">${formatINR(item.price * item.qty)}</span>
            </div>`
            )
            .join("")}
        </div>
        <div class="border-t border-stone-200 pt-3 space-y-2 text-sm">
          <div class="flex justify-between"><span class="text-brand-muted">Subtotal</span><span class="text-brand-ink">${formatINR(totals.subtotal)}</span></div>
          ${discount ? `<div class="flex justify-between"><span class="text-brand-muted">Promo (${promoSaved})</span><span class="text-emerald-700 font-semibold">− ${formatINR(discount)}</span></div>` : ""}
          <div class="flex justify-between"><span class="text-brand-muted">Delivery</span><span id="co-delivery" class="text-brand-ink">Free</span></div>
        </div>
        <div class="border-t border-stone-200 pt-3 flex justify-between items-baseline">
          <span class="font-semibold text-brand-ink">Total</span>
          <span id="co-total" class="font-serif text-2xl font-bold text-brand-ink">${formatINR(totals.subtotal - discount)}</span>
        </div>
        <button type="submit" class="w-full bg-brand-rose hover:bg-brand-rose-dark text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-brand-rose/20 transition">Place Order</button>
        <p class="text-[11px] text-brand-muted text-center">By placing this order you agree to our exchange policy.</p>
      </aside>
    </form>
  `;

  const form = document.getElementById("checkout-form");
  const field = name => form.elements.namedItem(name);
  const addressFields = document.getElementById("address-fields");
  const cardFields = document.getElementById("card-fields");
  const deliveryEl = document.getElementById("co-delivery");
  const totalEl = document.getElementById("co-total");

  function currentDelivery() {
    const fulfilment = field("fulfilment").value;
    if (fulfilment === "pickup") return 0;
    return totals.subtotal - discount >= 1499 ? 0 : 49;
  }

  function updateSummary() {
    const delivery = currentDelivery();
    const total = totals.subtotal - discount + delivery;
    deliveryEl.textContent = delivery === 0 ? "Free" : formatINR(delivery);
    totalEl.textContent = formatINR(total);
    const pickup = field("fulfilment").value === "pickup";
    addressFields.classList.toggle("hidden", pickup);
    addressFields.querySelectorAll("input").forEach(input => {
      input.required = !pickup;
    });
  }

  form.querySelectorAll('input[name="fulfilment"]').forEach(radio => radio.addEventListener("change", updateSummary));
  form.querySelectorAll('input[name="payment"]').forEach(radio => {
    radio.addEventListener("change", () => {
      cardFields.classList.toggle("hidden", field("payment").value !== "card");
    });
  });

  updateSummary();

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const phoneInput = field("phone");
    const phoneDigits = phoneInput.value.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      showToast("Please enter a valid 10-digit phone number");
      phoneInput.focus();
      return;
    }
    if (field("payment").value === "card" && field("card").value.replace(/\D/g, "").length < 12) {
      showToast("Please enter a valid (dummy) card number");
      field("card").focus();
      return;
    }

    const delivery = currentDelivery();
    const total = totals.subtotal - discount + delivery;
    const orderId = "L2M" + Date.now().toString().slice(-6);
    const fulfilment = field("fulfilment").value === "pickup" ? "Store Pickup" : "Home Delivery";
    const paymentLabel = { cod: "Cash on Delivery", upi: "UPI", card: "Card" }[field("payment").value];

    clearCart();
    sessionStorage.removeItem(PROMO_KEY);

    root.innerHTML = `
      <div class="max-w-2xl mx-auto">
        <div class="reveal bg-white rounded-3xl border border-stone-200/80 p-8 sm:p-10 text-center">
          <div class="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl mb-4">✓</div>
          <h1 class="font-serif text-3xl font-bold text-brand-ink">Order placed!</h1>
          <p class="text-brand-muted mt-2">Thank you, ${field("name").value.split(" ")[0] || "friend"}. Your order is confirmed.</p>
          <p class="text-sm text-brand-ink font-semibold mt-4">Order ID: <span class="text-brand-rose">${orderId}</span></p>

          <div class="mt-6 text-left bg-brand-cream rounded-2xl border border-stone-200/70 p-5 space-y-2 text-sm">
            <div class="flex justify-between"><span class="text-brand-muted">Items</span><span class="text-brand-ink font-semibold">${totals.items}</span></div>
            <div class="flex justify-between"><span class="text-brand-muted">Total paid</span><span class="text-brand-ink font-bold">${formatINR(total)}</span></div>
            <div class="flex justify-between"><span class="text-brand-muted">Fulfilment</span><span class="text-brand-ink font-semibold">${fulfilment}</span></div>
            <div class="flex justify-between"><span class="text-brand-muted">Payment</span><span class="text-brand-ink font-semibold">${paymentLabel}</span></div>
            <div class="flex justify-between"><span class="text-brand-muted">Contact</span><span class="text-brand-ink font-semibold">${field("phone").value}</span></div>
          </div>

          <p class="text-xs text-brand-muted mt-5">We'll confirm stock and share delivery updates on WhatsApp shortly.</p>
          <div class="flex flex-col sm:flex-row gap-3 mt-6">
            <a href="shop.html" class="flex-1 bg-brand-rose hover:bg-brand-rose-dark text-white font-semibold py-3 rounded-xl text-sm transition">Continue Shopping</a>
            <a href="index.html" class="flex-1 bg-white border border-stone-300 hover:border-brand-rose text-brand-ink font-semibold py-3 rounded-xl text-sm transition">Back to Home</a>
          </div>
        </div>
      </div>
    `;
    observeReveals(root);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

initReveals();
renderCheckout();
