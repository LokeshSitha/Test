import "./style.css";
import { PRODUCTS } from "./products.js";

    // 1. Store Configuration (Replace default number with your actual Anantapur store WhatsApp number)
    const STORE_CONFIG = {
      name: "L2M Womens shoppy ANANTAPUR",
      whatsappNumber: localStorage.getItem("aura_store_whatsapp") || "919491132945"
    };


    // 3. Application State
    let activeCategory = "All";
    let selectedSizes = {}; // Tracks selected size per product ID
    let cart = JSON.parse(localStorage.getItem("aura_boutique_cart") || "[]");

    // Pre-select default size 'M' (or first available) for smooth 1-tap adding
    PRODUCTS.forEach(p => {
      selectedSizes[p.id] = p.sizes.includes("M") ? "M" : p.sizes[0];
    });

    let wishlist = JSON.parse(localStorage.getItem("aura_boutique_wishlist") || "[]");
    let soundEnabled = localStorage.getItem("aura_sound_enabled") !== "false";
    let audioCtx = null;
    let quickViewProductId = null;
    let revealObserver = null;
    const backViewIds = new Set();

    function getAudioContext() {
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return null;
        audioCtx = new AudioCtor();
      }
      return audioCtx;
    }

    function playClick(kind = "tap") {
      if (!soundEnabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      const isTick = kind === "tick";
      const isAdd = kind === "add";
      const noiseDuration = isTick ? 0.016 : isAdd ? 0.04 : 0.026;
      const noiseLevel = isTick ? 0.012 : isAdd ? 0.04 : 0.025;
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * noiseDuration), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const decay = 1 - i / samples.length;
        samples[i] = (Math.random() * 2 - 1) * decay * decay;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.value = isTick ? 2200 : 1800;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(noiseLevel, now + 0.004);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + noiseDuration);
      noise.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + noiseDuration + 0.005);

      const starts = { tap: 520, add: 660, open: 480, close: 380, tick: 1180 };
      const ends = { tap: 420, add: 920, open: 720, close: 280, tick: 880 };
      const duration = isTick ? 0.055 : isAdd ? 0.13 : 0.1;
      const level = isTick ? 0.018 : isAdd ? 0.045 : 0.028;
      const tone = ctx.createOscillator();
      const toneGain = ctx.createGain();
      tone.type = "sine";
      tone.frequency.setValueAtTime(starts[kind] || starts.tap, now);
      tone.frequency.exponentialRampToValueAtTime(ends[kind] || ends.tap, now + duration * 0.8);
      toneGain.gain.setValueAtTime(0.0001, now);
      toneGain.gain.exponentialRampToValueAtTime(level, now + (isTick ? 0.004 : 0.008));
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      tone.connect(toneGain).connect(ctx.destination);
      tone.start(now);
      tone.stop(now + duration + 0.01);

      if (isAdd) {
        const chime = ctx.createOscillator();
        const chimeGain = ctx.createGain();
        chime.type = "sine";
        chime.frequency.setValueAtTime(990, now + 0.07);
        chimeGain.gain.setValueAtTime(0.0001, now + 0.07);
        chimeGain.gain.exponentialRampToValueAtTime(0.04, now + 0.09);
        chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        chime.connect(chimeGain).connect(ctx.destination);
        chime.start(now + 0.07);
        chime.stop(now + 0.21);
      }
    }

    function updateSoundToggleUI() {
      const onIcon = document.getElementById("sound-icon-on");
      const offIcon = document.getElementById("sound-icon-off");
      const button = document.getElementById("sound-toggle");
      if (!onIcon || !offIcon || !button) return;
      onIcon.classList.toggle("hidden", !soundEnabled);
      offIcon.classList.toggle("hidden", soundEnabled);
      button.setAttribute("aria-label", soundEnabled ? "Mute click sounds" : "Unmute click sounds");
    }

    function toggleSound() {
      soundEnabled = !soundEnabled;
      localStorage.setItem("aura_sound_enabled", String(soundEnabled));
      updateSoundToggleUI();
      if (soundEnabled) playClick("open");
    }

    function observeReveals(root = document) {
      const targets = root.querySelectorAll(".reveal:not(.is-visible)");
      if (!revealObserver) {
        if (!("IntersectionObserver" in window)) {
          targets.forEach(el => el.classList.add("is-visible"));
          return;
        }
        revealObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              const el = entry.target;
              el.classList.add("is-visible");
              setTimeout(() => { el.style.transitionDelay = "0ms"; }, 900);
              observer.unobserve(el);
            }
          });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      }
      targets.forEach(el => revealObserver.observe(el));
    }

    function initScrollEffects() {
      const progress = document.getElementById("scroll-progress");
      const header = document.getElementById("site-header");
      const backToTop = document.getElementById("back-to-top");
      const parallax = document.querySelector(".parallax-media");
      let ticking = false;

      function update() {
        const y = window.scrollY || window.pageYOffset || 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
        header.classList.toggle("is-scrolled", y > 12);
        backToTop.classList.toggle("is-visible", y > 600);

        if (parallax) {
          const rect = parallax.parentElement.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight) {
            const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -0.08;
            parallax.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.08)`;
          }
        }
        ticking = false;
      }

      window.addEventListener("scroll", () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      }, { passive: true });
      window.addEventListener("resize", update);
      update();
      observeReveals();
    }

    function scrollToTop() {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function initFaceCursor() {
      if (!window.matchMedia("(pointer: fine)").matches) return;
      const cursor = document.getElementById("face-cursor");
      if (!cursor) return;

      document.body.classList.add("has-face-cursor");
      const ease = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.35;
      let x = -100;
      let y = -100;
      let targetX = -100;
      let targetY = -100;

      document.addEventListener("pointermove", event => {
        targetX = event.clientX;
        targetY = event.clientY;
      }, { passive: true });

      function render() {
        x += (targetX - x) * ease;
        y += (targetY - y) * ease;
        cursor.style.transform = `translate3d(${x - 11}px, ${y - 11}px, 0)`;
        requestAnimationFrame(render);
      }
      render();

      document.addEventListener("pointerover", event => {
        const target = event.target.closest("button, a[href], select, [role='button']");
        cursor.classList.toggle("is-active", Boolean(target));
      });
      document.addEventListener("mouseleave", () => { cursor.style.opacity = "0"; });
      document.addEventListener("mouseenter", () => { cursor.style.opacity = "1"; });
    }

    function initInteractions() {
      let lastTickAt = 0;
      let lastTickTarget = null;

      document.addEventListener("pointerover", event => {
        if (!soundEnabled || event.pointerType !== "mouse") return;
        const target = event.target.closest("button, a[href], select, [role='button']");
        if (!target || target === lastTickTarget) return;
        const now = performance.now();
        if (now - lastTickAt < 140) return;
        lastTickAt = now;
        lastTickTarget = target;
        playClick("tick");
      });

      document.addEventListener("pointerout", event => {
        const target = event.target.closest("button, a[href], select, [role='button']");
        if (target === lastTickTarget && !target.contains(event.relatedTarget)) {
          lastTickTarget = null;
        }
      });

      document.addEventListener("click", event => {
        const target = event.target.closest("button, a[href], select, [role='button']");
        if (!target) return;
        const sound = target.dataset.sound;
        if (sound !== "none") playClick(sound || "tap");

        if (target.tagName === "BUTTON" || target.tagName === "A") {
          const rect = target.getBoundingClientRect();
          const ripple = document.createElement("span");
          const size = Math.max(rect.width, rect.height);
          ripple.className = "ripple";
          ripple.style.width = `${size}px`;
          ripple.style.height = `${size}px`;
          ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
          ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
          if (getComputedStyle(target).position === "static") target.style.position = "relative";
          const layer = document.createElement("span");
          layer.style.cssText = "position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;";
          layer.appendChild(ripple);
          target.appendChild(layer);
          setTimeout(() => layer.remove(), 600);
        }
      });

      document.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;
        const wasOpen =
          !document.getElementById("quick-view-modal").classList.contains("hidden") ||
          !document.getElementById("settings-modal").classList.contains("hidden") ||
          !document.getElementById("cart-overlay").classList.contains("hidden");
        closeQuickView();
        toggleCart(false);
        toggleSettingsModal(false);
        if (wasOpen) playClick("close");
      });
    }

    function updateBodyLock() {
      const anyOpen =
        !document.getElementById("cart-overlay").classList.contains("hidden") ||
        !document.getElementById("settings-modal").classList.contains("hidden") ||
        !document.getElementById("quick-view-modal").classList.contains("hidden");
      document.body.classList.toggle("overflow-hidden", anyOpen);
    }

    // 4. Render Product Cards
    function renderProducts() {
      const grid = document.getElementById("product-grid");
      const emptyState = document.getElementById("empty-state");
      const searchQuery = document.getElementById("search-input").value.trim().toLowerCase();
      const sortBy = document.getElementById("sort-select").value;

      let filtered = PRODUCTS.filter(p => {
        const matchesCat = activeCategory === "All" ||
          (activeCategory === "Wishlist" ? wishlist.includes(p.id) : p.category === activeCategory);
        const matchesQuery =
          p.name.toLowerCase().includes(searchQuery) ||
          p.category.toLowerCase().includes(searchQuery) ||
          p.fabric.toLowerCase().includes(searchQuery);
        return matchesCat && matchesQuery;
      });

      if (sortBy === "price-low") {
        filtered.sort((a, b) => a.price - b.price);
      } else if (sortBy === "price-high") {
        filtered.sort((a, b) => b.price - a.price);
      }

      if (filtered.length === 0) {
        grid.innerHTML = "";
        emptyState.classList.remove("hidden");
        return;
      }

      emptyState.classList.add("hidden");
      grid.innerHTML = filtered.map((product, index) => {
        const discountPct = Math.round(((product.mrp - product.price) / product.mrp) * 100);
        const currentSize = selectedSizes[product.id];

        const sizeButtons = product.sizes.map(sz => {
          const isSelected = sz === currentSize;
          return `
            <button
              type="button"
              onclick="selectSize('${product.id}', '${sz}')"
              data-sound="tick"
              class="w-8 h-8 rounded-lg text-xs font-bold transition border ${
                isSelected
                  ? "bg-brand-ink text-white border-brand-ink shadow-xs"
                  : "bg-brand-cream text-brand-ink border-stone-200 hover:border-brand-rose"
              }"
            >
              ${sz}
            </button>
          `;
        }).join("");

        const isWished = wishlist.includes(product.id);
        const stagger = (index % 8) * 55;

        return `
          <article class="reveal bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group" style="transition-delay: ${stagger}ms">
            <div>
              <!-- Product Image -->
              <div class="product-media relative aspect-[4/5] bg-stone-100 overflow-hidden ${backViewIds.has(product.id) ? "show-back view-locked" : ""}" data-product-id="${product.id}">
                <img
                  src="${product.image}"
                  onerror="this.src='https://placehold.co/600x750/F2ECE4/9F3A55?text=${encodeURIComponent(product.name)}'"
                  alt="${product.name}"
                  loading="lazy"
                  class="product-photo front-photo"
                />
                <img
                  src="${product.backImage}"
                  onerror="this.src='https://placehold.co/600x750/F2ECE4/9F3A55?text=Back+View'"
                  alt="${product.name} back view"
                  loading="lazy"
                  class="product-photo back-photo"
                />
                <button
                  type="button"
                  onclick="toggleCardView('${product.id}')"
                  data-sound="tick"
                  aria-label="Toggle front and back view"
                  class="absolute bottom-3 left-3 z-10 bg-white/95 text-brand-ink text-[10px] font-bold px-2.5 py-1.5 rounded-full shadow-sm hover:text-brand-rose transition"
                >
                  ${backViewIds.has(product.id) ? "Front View" : "Back View"}
                </button>
                <button
                  type="button"
                  onclick="openQuickView('${product.id}')"
                  data-sound="open"
                  aria-label="Quick view ${product.name}"
                  class="absolute inset-0 flex items-end justify-center bg-brand-ink/0 hover:bg-brand-ink/10 transition-colors"
                >
                  <span class="translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 bg-white/95 text-brand-ink text-[11px] font-bold px-4 py-2 rounded-full shadow-sm mb-3">
                    Quick View
                  </span>
                </button>
                <span class="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-brand-ink text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">
                  ${product.badge}
                </span>
                <span class="absolute top-3 right-3 bg-brand-rose text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                  ${discountPct}% OFF
                </span>
                <button
                  type="button"
                  onclick="toggleWishlist('${product.id}')"
                  data-sound="tick"
                  data-wish-id="${product.id}"
                  aria-pressed="${isWished}"
                  aria-label="${isWished ? 'Remove from' : 'Save to'} wishlist"
                  class="absolute bottom-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 backdrop-blur-xs shadow-sm flex items-center justify-center transition hover:scale-110 ${isWished ? 'text-brand-rose' : 'text-brand-muted hover:text-brand-rose'}"
                >
                  <svg class="w-4 h-4" fill="${isWished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 000-7.8z" />
                  </svg>
                </button>
              </div>

              <!-- Product Details -->
              <div class="p-4 sm:p-5 space-y-3">
                <div>
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-brand-rose">${product.category}</p>
                  <h3 class="font-serif text-xl font-bold text-brand-ink leading-snug mt-0.5">${product.name}</h3>
                  <p class="text-xs text-brand-muted mt-0.5">${product.fabric}</p>
                </div>

                <!-- Price Tag -->
                <div class="flex items-baseline gap-2">
                  <span class="text-lg font-bold text-brand-ink">₹${product.price.toLocaleString("en-IN")}</span>
                  <span class="text-xs text-brand-muted line-through">₹${product.mrp.toLocaleString("en-IN")}</span>
                </div>

                <!-- Size Selector -->
                <div class="pt-1">
                  <div class="flex items-center justify-between mb-1.5">
                    <span class="text-[11px] font-semibold text-brand-muted">Select Size:</span>
                    <span class="text-[11px] text-emerald-700 font-medium">In Stock</span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    ${sizeButtons}
                  </div>
                </div>
              </div>
            </div>

            <!-- Add to Bag CTA -->
            <div class="px-4 sm:px-5 pb-4 sm:pb-5 pt-1">
              <button
                type="button"
                onclick="addToCart('${product.id}')"
                data-sound="add"
                class="w-full bg-brand-cream hover:bg-brand-rose text-brand-ink hover:text-white border border-stone-200 hover:border-brand-rose font-semibold py-3 rounded-xl text-sm transition flex items-center justify-center gap-2"
              >
                <span>+ Add to Bag (${currentSize})</span>
              </button>
            </div>
          </article>
        `;
      }).join("");
      observeReveals(grid);
    }

    // 5. Category & Size Interactions
    function filterCategory(category) {
      activeCategory = category;
      document.querySelectorAll(".cat-btn").forEach(btn => {
        if (btn.dataset.cat === category) {
          btn.className = "cat-btn active px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition bg-brand-ink text-white shadow-sm";
        } else {
          btn.className = "cat-btn px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition bg-white text-brand-ink border border-stone-200 hover:border-brand-rose";
        }
      });
      renderProducts();
    }

    function resetFilters() {
      document.getElementById("search-input").value = "";
      document.getElementById("sort-select").value = "featured";
      filterCategory("All");
    }

    function selectSize(productId, size) {
      selectedSizes[productId] = size;
      renderProducts();
    }

    function toggleCardView(productId) {
      if (backViewIds.has(productId)) {
        backViewIds.delete(productId);
      } else {
        backViewIds.add(productId);
      }
      const media = document.querySelector(`.product-media[data-product-id="${productId}"]`);
      if (!media) return;
      const showBack = backViewIds.has(productId);
      media.classList.add("view-locked");
      media.classList.toggle("show-back", showBack);
      const button = media.querySelector("button[aria-label='Toggle front and back view']");
      if (button) button.textContent = showBack ? "Front View" : "Back View";
    }

    function saveWishlist() {
      localStorage.setItem("aura_boutique_wishlist", JSON.stringify(wishlist));
      const pillCount = document.getElementById("wishlist-count");
      const headerCount = document.getElementById("header-wish-count");
      if (pillCount) pillCount.textContent = wishlist.length;
      if (headerCount) headerCount.textContent = wishlist.length;
    }

    function toggleWishlist(productId) {
      const product = PRODUCTS.find(p => p.id === productId);
      const name = product ? product.name : "Outfit";
      const idx = wishlist.indexOf(productId);
      if (idx >= 0) {
        wishlist.splice(idx, 1);
        showToast(`Removed "${name}" from saved outfits`);
      } else {
        wishlist.push(productId);
        showToast(`Saved "${name}" for later`);
      }
      saveWishlist();
      renderProducts();
    }

    function showWishlist() {
      filterCategory("Wishlist");
      document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
    }

    function renderQuickViewSizes(product) {
      const container = document.getElementById("qv-sizes");
      container.innerHTML = product.sizes.map(sz => {
        const active = sz === selectedSizes[product.id];
        return `
          <button
            type="button"
            onclick="setQuickViewSize('${product.id}', '${sz}')"
            data-sound="tick"
            class="w-9 h-9 rounded-lg text-xs font-bold transition border ${
              active
                ? "bg-brand-ink text-white border-brand-ink shadow-xs"
                : "bg-brand-cream text-brand-ink border-stone-200 hover:border-brand-rose"
            }"
          >${sz}</button>
        `;
      }).join("");
    }

    function openQuickView(productId) {
      const product = PRODUCTS.find(p => p.id === productId);
      if (!product) return;
      quickViewProductId = productId;

      const image = document.getElementById("qv-image");
      image.src = product.image;
      image.alt = product.name;
      image.onerror = function () {
        this.src = `https://placehold.co/600x750/F2ECE4/9F3A55?text=${encodeURIComponent(product.name)}`;
      };
      const backImage = document.getElementById("qv-back-image");
      backImage.src = product.backImage;
      backImage.alt = `${product.name} back view`;
      backImage.onerror = function () {
        this.src = "https://placehold.co/600x750/F2ECE4/9F3A55?text=Back+View";
      };
      const media = document.getElementById("qv-media");
      media.classList.toggle("show-back", backViewIds.has(productId));
      document.getElementById("qv-view-label").textContent = backViewIds.has(productId) ? "Front View" : "Back View";
      document.getElementById("qv-category").textContent = product.category;
      document.getElementById("qv-name").textContent = product.name;
      document.getElementById("qv-fabric").textContent = product.fabric;
      document.getElementById("qv-price").innerHTML =
        `<span>₹${product.price.toLocaleString("en-IN")}</span>` +
        `<span class="text-sm text-brand-muted line-through">₹${product.mrp.toLocaleString("en-IN")}</span>`;
      renderQuickViewSizes(product);

      const modal = document.getElementById("quick-view-modal");
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      updateBodyLock();
    }

    function closeQuickView() {
      const modal = document.getElementById("quick-view-modal");
      if (modal.classList.contains("hidden")) return;
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      quickViewProductId = null;
      updateBodyLock();
    }

    function toggleQuickViewImage() {
      if (!quickViewProductId) return;
      toggleCardView(quickViewProductId);
      const showBack = backViewIds.has(quickViewProductId);
      document.getElementById("qv-media").classList.toggle("show-back", showBack);
      document.getElementById("qv-view-label").textContent = showBack ? "Front View" : "Back View";
    }

    function setQuickViewSize(productId, size) {
      selectedSizes[productId] = size;
      const product = PRODUCTS.find(p => p.id === productId);
      if (product) renderQuickViewSizes(product);
    }

    function addToCartFromQuickView() {
      if (!quickViewProductId) return;
      addToCart(quickViewProductId);
      closeQuickView();
      renderProducts();
    }

    // 6. Cart Management
    function saveCart() {
      localStorage.setItem("aura_boutique_cart", JSON.stringify(cart));
      updateCartUI();
    }

    function addToCart(productId) {
      const product = PRODUCTS.find(p => p.id === productId);
      if (!product) return;
      const size = selectedSizes[productId] || product.sizes[0];

      const existing = cart.find(item => item.id === productId && item.size === size);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({
          id: product.id,
          name: product.name,
          price: product.price,
          mrp: product.mrp,
          size: size,
          image: product.image,
          qty: 1
        });
      }

      saveCart();
      showToast(`Added "${product.name}" (Size ${size}) to your bag`);
    }

    function updateQty(index, delta) {
      cart[index].qty += delta;
      if (cart[index].qty <= 0) {
        cart.splice(index, 1);
      }
      saveCart();
    }

    function updateCartUI() {
      const badge = document.getElementById("cart-badge");
      const container = document.getElementById("cart-items-container");
      const footer = document.getElementById("cart-footer");
      const totalEl = document.getElementById("cart-total");
      const savingsEl = document.getElementById("cart-savings");

      const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
      badge.textContent = totalItems;

      if (cart.length === 0) {
        footer.classList.add("hidden");
        container.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <div class="w-16 h-16 rounded-2xl bg-brand-sand flex items-center justify-center text-2xl mb-3">🛍️</div>
            <p class="font-serif text-2xl font-bold text-brand-ink">Your bag is empty</p>
            <p class="text-xs text-brand-muted mt-1 max-w-xs">Select your favorite western, ethnic, or occasion wear pieces and send your order directly on WhatsApp.</p>
            <button onclick="toggleCart(false)" class="mt-5 bg-brand-rose text-white px-5 py-2.5 rounded-xl text-xs font-bold">
              Browse Collection
            </button>
          </div>
        `;
        return;
      }

      footer.classList.remove("hidden");

      let subtotal = 0;
      let totalMrp = 0;

      container.innerHTML = cart.map((item, idx) => {
        subtotal += item.price * item.qty;
        totalMrp += item.mrp * item.qty;

        return `
          <div class="bg-white p-3.5 rounded-2xl border border-stone-200/80 flex gap-3.5 items-center">
            <img
              src="${item.image}"
              onerror="this.src='https://placehold.co/150x180/F2ECE4/9F3A55?text=Item'"
              alt="${item.name}"
              class="w-16 h-20 rounded-xl object-cover bg-stone-100 shrink-0"
            />
            <div class="flex-1 min-w-0">
              <h4 class="font-semibold text-sm text-brand-ink truncate">${item.name}</h4>
              <p class="text-xs text-brand-muted mt-0.5">Size: <span class="font-bold text-brand-ink">${item.size}</span> • Code: ${item.id}</p>
              <div class="flex items-center justify-between mt-2">
                <span class="font-bold text-sm text-brand-rose">₹${(item.price * item.qty).toLocaleString("en-IN")}</span>
                <div class="flex items-center gap-2 bg-brand-cream border border-stone-200 rounded-lg px-1.5 py-0.5">
                  <button onclick="updateQty(${idx}, -1)" class="w-6 h-6 text-xs font-bold text-brand-ink hover:text-brand-rose">−</button>
                  <span class="text-xs font-bold min-w-[16px] text-center">${item.qty}</span>
                  <button onclick="updateQty(${idx}, 1)" class="w-6 h-6 text-xs font-bold text-brand-ink hover:text-brand-rose">+</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }).join("");

      const savings = totalMrp - subtotal;
      savingsEl.textContent = `₹${savings.toLocaleString("en-IN")}`;
      totalEl.textContent = `₹${subtotal.toLocaleString("en-IN")}`;
    }

    function toggleCart(open) {
      const overlay = document.getElementById("cart-overlay");
      const drawer = document.getElementById("cart-drawer");
      if (open) {
        overlay.classList.remove("hidden");
        drawer.classList.remove("translate-x-full");
      } else {
        overlay.classList.add("hidden");
        drawer.classList.add("translate-x-full");
      }
      updateBodyLock();
    }

    // 7. Direct WhatsApp Checkout Integration
    function checkoutViaWhatsApp() {
      if (cart.length === 0) return;

      const custName = document.getElementById("cust-name").value.trim() || "Valued Customer";
      const deliveryMode = document.getElementById("delivery-mode").value;
      const custArea = document.getElementById("cust-area").value.trim() || "Anantapur";

      let total = 0;
      const itemLines = cart.map((item, i) => {
        const lineTotal = item.price * item.qty;
        total += lineTotal;
        return `${i + 1}. *${item.name}* (${item.id})\n   Size: *${item.size}* | Qty: ${item.qty} — ₹${lineTotal.toLocaleString("en-IN")}`;
      }).join("\n");

      const message =
        `Hello *${STORE_CONFIG.name}*! 🛍️\n` +
        `I would like to place an order from your boutique website:\n\n` +
        `*Selected Outfits:*\n${itemLines}\n\n` +
        `*Total Amount:* ₹${total.toLocaleString("en-IN")}\n` +
        `*Customer:* ${custName}\n` +
        `*Preference:* ${deliveryMode} (${custArea})\n\n` +
        `Please confirm size availability!`;

      const whatsappUrl = `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }

    function openDirectWhatsAppInquiry() {
      const msg = `Hi *${STORE_CONFIG.name}*! I visited your website and would like to join your WhatsApp VIP list for new arrivals in Anantapur.`;
      window.open(`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    }

    // 8. Store Owner Settings Modal
    function toggleSettingsModal(show) {
      const modal = document.getElementById("settings-modal");
      if (show) {
        document.getElementById("store-whatsapp-input").value = STORE_CONFIG.whatsappNumber;
        modal.classList.remove("hidden");
      } else {
        modal.classList.add("hidden");
      }
      updateBodyLock();
    }

    function saveStoreSettings() {
      const raw = document.getElementById("store-whatsapp-input").value.replace(/\D/g, "");
      if (raw.length < 10) {
        showToast("Please enter a valid 10-to-12 digit WhatsApp number");
        return;
      }
      STORE_CONFIG.whatsappNumber = raw;
      localStorage.setItem("aura_store_whatsapp", raw);
      toggleSettingsModal(false);
      showToast("Boutique WhatsApp number updated!");
    }

    // 9. Toast Helper
    let toastTimer;
    function showToast(text) {
      const toast = document.getElementById("toast");
      document.getElementById("toast-msg").textContent = text;
      toast.classList.remove("opacity-0");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.add("opacity-0");
      }, 2500);
    }

    // Initialize Storefront on Load
    window.addEventListener("DOMContentLoaded", () => {
      renderProducts();
      updateCartUI();
      saveWishlist();
      updateSoundToggleUI();
      initInteractions();
      initScrollEffects();
      initFaceCursor();
    });
  

// Expose storefront actions for inline HTML event handlers
Object.assign(window, {
  renderProducts,
  filterCategory,
  resetFilters,
  selectSize,
  addToCart,
  updateQty,
  updateCartUI,
  toggleCart,
  checkoutViaWhatsApp,
  openDirectWhatsAppInquiry,
  toggleSettingsModal,
  saveStoreSettings,
  showToast,
  toggleSound,
  toggleWishlist,
  showWishlist,
  toggleCardView,
  toggleQuickViewImage,
  openQuickView,
  closeQuickView,
  setQuickViewSize,
  addToCartFromQuickView,
  scrollToTop
});
