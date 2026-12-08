import "./style.css";
import { PRODUCTS } from "./products.js";

    // 1. Store Configuration (Replace default number with your actual Anantapur store WhatsApp number)
    const STORE_CONFIG = {
      name: "L2M Women's Street ANANTAPUR",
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
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");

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

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch]));
    }

    function splitTextReveals(root = document) {
      if (prefersReducedMotion.matches) return;
      const targets = root.matches?.("[data-text-reveal]")
        ? [root]
        : Array.from(root.querySelectorAll?.("[data-text-reveal]") || []);

      targets.forEach(el => {
        if (el.dataset.trSplit === "true") return;
        const text = (el.dataset.trOriginal || el.textContent || "").trim().replace(/\s+/g, " ");
        if (!text) return;
        el.dataset.trOriginal = text;
        el.innerHTML = text.split(" ").map(word => `<span class="tr-word">${escapeHtml(word)}</span>`).join(" ");

        const words = Array.from(el.querySelectorAll(".tr-word"));
        const lines = [];
        let lastTop = null;
        words.forEach(word => {
          const top = word.offsetTop;
          if (lastTop === null || Math.abs(top - lastTop) > 2) {
            lines.push([]);
            lastTop = top;
          }
          lines[lines.length - 1].push(word.textContent);
        });

        el.innerHTML = lines.map((line, index) =>
          `<span class="tr-line"><span class="tr-line-inner" style="--line-index:${index}">${escapeHtml(line.join(" "))}</span></span>`
        ).join("");
        el.dataset.trSplit = "true";
      });
    }

    function observeReveals(root = document) {
      const targets = root.querySelectorAll(".reveal:not(.is-visible), [data-text-reveal]:not(.is-visible)");
      if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
        targets.forEach(el => el.classList.add("is-visible"));
        return;
      }
      if (!revealObserver) {
        revealObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      }
      targets.forEach(el => revealObserver.observe(el));
    }

    const motionTasks = new Set();
    let motionRaf = 0;
    const pointer = { x: -200, y: -200 };

    function motionLoop() {
      motionRaf = 0;
      if (document.hidden) return;
      motionTasks.forEach(task => task());
      motionRaf = requestAnimationFrame(motionLoop);
    }

    function startMotionLoop() {
      if (!motionRaf && !document.hidden) motionRaf = requestAnimationFrame(motionLoop);
    }

    document.addEventListener("pointermove", event => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { passive: true });
    document.addEventListener("visibilitychange", startMotionLoop);

    let cursorReady = false;
    function initCustomCursor() {
      if (cursorReady || !finePointer.matches || prefersReducedMotion.matches) return;
      const dot = document.getElementById("cursor-dot");
      const ring = document.getElementById("cursor-ring");
      if (!dot || !ring) return;
      cursorReady = true;
      document.body.classList.add("has-custom-cursor");
      let ringX = -200;
      let ringY = -200;

      motionTasks.add(() => {
        dot.style.transform = `translate3d(${pointer.x - 3}px, ${pointer.y - 3}px, 0)`;
        ringX += (pointer.x - ringX) * 0.18;
        ringY += (pointer.y - ringY) * 0.18;
        ring.style.transform = `translate3d(${ringX - 17}px, ${ringY - 17}px, 0)`;
      });
      startMotionLoop();

      document.addEventListener("pointerover", event => {
        const target = event.target;
        const overImage = Boolean(target.closest("img, .product-media, .qv-media"));
        const overControl = Boolean(target.closest("a[href], button, select, [role='button']"));
        document.body.classList.toggle("cursor-image", overImage);
        document.body.classList.toggle("cursor-link", overControl && !overImage);
      }, { passive: true });
      document.documentElement.addEventListener("mouseenter", () => document.body.classList.add("cursor-visible"));
      document.documentElement.addEventListener("mouseleave", () => document.body.classList.remove("cursor-visible"));
    }

    let meshReady = false;
    function initMesh() {
      const hero = document.querySelector("[data-mesh-scene]");
      if (meshReady || !hero || prefersReducedMotion.matches) return;
      meshReady = true;
      const blobs = Array.from(hero.querySelectorAll("[data-mesh]")).map(el => ({
        el,
        depth: parseFloat(el.dataset.mesh) || 0.03,
        x: 0,
        y: 0
      }));
      let targetX = 0;
      let targetY = 0;

      hero.addEventListener("pointermove", event => {
        const rect = hero.getBoundingClientRect();
        targetX = event.clientX - rect.left - rect.width / 2;
        targetY = event.clientY - rect.top - rect.height / 2;
      }, { passive: true });
      hero.addEventListener("pointerleave", () => { targetX = 0; targetY = 0; });

      motionTasks.add(() => {
        blobs.forEach(blob => {
          const nextX = blob.x + (targetX * blob.depth - blob.x) * 0.06;
          const nextY = blob.y + (targetY * blob.depth - blob.y) * 0.06;
          if (Math.abs(nextX - blob.x) < 0.1 && Math.abs(nextY - blob.y) < 0.1) return;
          blob.x = nextX;
          blob.y = nextY;
          blob.el.style.setProperty("--mesh-x", `${blob.x.toFixed(1)}px`);
          blob.el.style.setProperty("--mesh-y", `${blob.y.toFixed(1)}px`);
        });
      });
      startMotionLoop();
    }

    let magneticReady = false;
    function initMagnetic() {
      if (magneticReady || !finePointer.matches || prefersReducedMotion.matches) return;
      magneticReady = true;
      let active = null;
      let origin = null;
      let strength = 0.25;
      let currentX = 0;
      let currentY = 0;
      let targetX = 0;
      let targetY = 0;
      const clamp = (value, max) => Math.max(-max, Math.min(max, value));

      function release(button) {
        if (!button) return;
        button.classList.remove("is-magnetized");
        button.style.setProperty("--mx", "0px");
        button.style.setProperty("--my", "0px");
      }

      document.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        const button = event.target.closest("[data-magnetic]");
        if (button !== active) {
          release(active);
          active = button;
          currentX = 0;
          currentY = 0;
          if (button) {
            origin = button.getBoundingClientRect();
            strength = parseFloat(button.dataset.magnetic) || 0.25;
            button.classList.add("is-magnetized");
          } else {
            origin = null;
          }
        }
        if (!button || !origin) return;
        targetX = clamp((event.clientX - origin.left - origin.width / 2) * strength, 16);
        targetY = clamp((event.clientY - origin.top - origin.height / 2) * strength, 16);
      }, { passive: true });

      document.addEventListener("pointerout", event => {
        if (!active) return;
        if ((event.target === active || active.contains(event.target)) && !active.contains(event.relatedTarget)) {
          release(active);
          active = null;
          origin = null;
          targetX = 0;
          targetY = 0;
        }
      });

      motionTasks.add(() => {
        if (!active) return;
        currentX += (targetX - currentX) * 0.22;
        currentY += (targetY - currentY) * 0.22;
        active.style.setProperty("--mx", `${currentX.toFixed(2)}px`);
        active.style.setProperty("--my", `${currentY.toFixed(2)}px`);
      });
      startMotionLoop();
    }

    let tiltReady = false;
    function initTilt() {
      if (tiltReady || !finePointer.matches || prefersReducedMotion.matches) return;
      tiltReady = true;
      let active = null;
      let origin = null;
      const current = { rx: 0, ry: 0, sx: -600, sy: -600 };
      const target = { rx: 0, ry: 0, sx: -600, sy: -600 };

      function release(card) {
        if (!card) return;
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--sx", "-600px");
        card.style.setProperty("--sy", "-600px");
      }

      document.addEventListener("pointermove", event => {
        const card = event.target.closest("[data-tilt]");
        if (card !== active) {
          release(active);
          active = card;
          if (card) {
            origin = card.getBoundingClientRect();
            card.classList.add("is-tilting");
          } else {
            origin = null;
          }
        }
        if (!card || !origin) return;
        const px = (event.clientX - origin.left) / origin.width;
        const py = (event.clientY - origin.top) / origin.height;
        target.rx = (0.5 - py) * 7;
        target.ry = (px - 0.5) * 9;
        target.sx = event.clientX - origin.left;
        target.sy = event.clientY - origin.top;
      }, { passive: true });

      document.addEventListener("pointerout", event => {
        if (!active) return;
        if ((event.target === active || active.contains(event.target)) && !active.contains(event.relatedTarget)) {
          release(active);
          active = null;
          origin = null;
        }
      });

      motionTasks.add(() => {
        if (!active) return;
        current.rx += (target.rx - current.rx) * 0.15;
        current.ry += (target.ry - current.ry) * 0.15;
        current.sx += (target.sx - current.sx) * 0.2;
        current.sy += (target.sy - current.sy) * 0.2;
        active.style.setProperty("--rx", `${current.rx.toFixed(2)}deg`);
        active.style.setProperty("--ry", `${current.ry.toFixed(2)}deg`);
        active.style.setProperty("--sx", `${current.sx.toFixed(1)}px`);
        active.style.setProperty("--sy", `${current.sy.toFixed(1)}px`);
      });
      startMotionLoop();
    }

    let smoothScrollReady = false;
    function initSmoothScroll() {
      if (smoothScrollReady || prefersReducedMotion.matches || !finePointer.matches) return;
      smoothScrollReady = true;
      let target = window.scrollY;
      let current = window.scrollY;
      let active = false;

      window.addEventListener("wheel", event => {
        if (event.ctrlKey || event.metaKey) return;
        if (document.body.classList.contains("overflow-hidden")) return;
        if (event.target.closest("select, input, textarea, [data-native-scroll]")) return;
        event.preventDefault();
        const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        target = Math.max(0, Math.min(target + event.deltaY * multiplier, max));
        if (!active) {
          current = window.scrollY;
          active = true;
        }
      }, { passive: false });

      window.addEventListener("scroll", () => {
        if (!active) target = window.scrollY;
      }, { passive: true });

      motionTasks.add(() => {
        if (!active) return;
        current += (target - current) * 0.14;
        if (Math.abs(target - current) < 0.4) {
          current = target;
          active = false;
        }
        window.scrollTo({ top: Math.round(current), behavior: "instant" });
      });
      startMotionLoop();
    }

    const springStates = new WeakMap();
    function spring(el, key, target, apply, config = {}) {
      if (!el) return;
      const stiffness = config.stiffness ?? 0.16;
      const damping = config.damping ?? 0.74;
      let store = springStates.get(el);
      if (!store) {
        store = {};
        springStates.set(el, store);
      }
      let state = store[key];
      if (!state) {
        state = { value: config.initial ?? target, velocity: 0, raf: 0 };
        store[key] = state;
      }
      state.target = target;
      if (prefersReducedMotion.matches) {
        state.value = target;
        state.velocity = 0;
        apply(state.value, el);
        return;
      }
      apply(state.value, el);
      if (state.raf) return;

      function frame() {
        const force = (state.target - state.value) * stiffness;
        state.velocity = (state.velocity + force) * damping;
        state.value += state.velocity;
        apply(state.value, el);
        if (Math.abs(state.target - state.value) < 0.002 && Math.abs(state.velocity) < 0.002) {
          state.value = state.target;
          state.velocity = 0;
          state.raf = 0;
          apply(state.value, el);
          return;
        }
        state.raf = requestAnimationFrame(frame);
      }
      state.raf = requestAnimationFrame(frame);
    }

    function springPanel(panel, open) {
      if (!panel) return;
      const apply = (value, el) => {
        const progress = Math.min(1, Math.max(0, value));
        el.style.setProperty("--spring-scale", (0.94 + progress * 0.06).toFixed(4));
        el.style.setProperty("--spring-y", `${((1 - progress) * 18).toFixed(1)}px`);
        el.style.setProperty("--spring-opacity", progress.toFixed(3));
      };
      spring(panel, "panel", open ? 1 : 0, apply, { stiffness: 0.2, damping: 0.72, initial: 0 });
    }

    function initScrollEffects() {
      const progress = document.getElementById("scroll-progress");
      const header = document.getElementById("site-header");
      const backToTop = document.getElementById("back-to-top");
      const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]")).map(el => ({
        el,
        speed: parseFloat(el.dataset.parallax) || 0,
        scale: parseFloat(el.dataset.parallaxScale) || 1
      }));
      const scroll3dItems = Array.from(document.querySelectorAll("[data-scroll3d]")).map(el => ({
        el,
        strength: parseFloat(el.dataset.scroll3d) || 1
      }));
      let ticking = false;

      function update() {
        const y = window.scrollY || window.pageYOffset || 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progressValue = max > 0 ? Math.min(1, y / max) : 0;
        if (progress) progress.style.transform = `scaleX(${progressValue.toFixed(4)})`;
        if (header) header.classList.toggle("is-scrolled", y > 12);
        if (backToTop) backToTop.classList.toggle("is-visible", y > 600);

        if (!prefersReducedMotion.matches) {
          const viewportHeight = window.innerHeight;
          parallaxItems.forEach(item => {
            const rect = item.el.getBoundingClientRect();
            if (rect.bottom < -120 || rect.top > viewportHeight + 120) return;
            const delta = rect.top + rect.height / 2 - viewportHeight / 2;
            const offset = -delta * item.speed;
            item.el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(${item.scale})`;
          });

          scroll3dItems.forEach(item => {
            const rect = item.el.getBoundingClientRect();
            if (rect.bottom < -200 || rect.top > viewportHeight + 200) return;
            const delta = (rect.top + rect.height / 2 - viewportHeight / 2) / (viewportHeight / 2);
            const progressRatio = Math.max(-1.1, Math.min(1.1, delta));
            const rx = progressRatio * 6 * item.strength;
            const z = -Math.abs(progressRatio) * 32 * item.strength;
            const s = 1 - Math.abs(progressRatio) * 0.012 * item.strength;
            item.el.style.setProperty("--s3d-rx", `${rx.toFixed(2)}deg`);
            item.el.style.setProperty("--s3d-z", `${z.toFixed(1)}px`);
            item.el.style.setProperty("--s3d-s", s.toFixed(4));
          });
        }
        ticking = false;
      }

      let scrollIdleTimer = null;
      window.addEventListener("scroll", () => {
        document.body.classList.add("is-scrolling");
        clearTimeout(scrollIdleTimer);
        scrollIdleTimer = setTimeout(() => document.body.classList.remove("is-scrolling"), 160);
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      }, { passive: true });

      let splitWidth = window.innerWidth;
      window.addEventListener("resize", () => {
        update();
        if (Math.abs(window.innerWidth - splitWidth) < 40) return;
        splitWidth = window.innerWidth;
        document.querySelectorAll("[data-text-reveal]").forEach(el => {
          const wasVisible = el.classList.contains("is-visible");
          delete el.dataset.trSplit;
          splitTextReveals(el);
          if (wasVisible) requestAnimationFrame(() => el.classList.add("is-visible"));
        });
      });

      if (prefersReducedMotion.addEventListener) {
        prefersReducedMotion.addEventListener("change", () => {
          if (prefersReducedMotion.matches) {
            parallaxItems.forEach(item => { item.el.style.transform = ""; });
            scroll3dItems.forEach(item => {
              ["--s3d-rx", "--s3d-z", "--s3d-s"].forEach(name => item.el.style.removeProperty(name));
            });
            document.querySelectorAll(".featured-item").forEach(el => { el.style.transform = ""; });
            document.querySelectorAll("[data-magnetic], .tilt-card").forEach(el => {
              ["--mx", "--my", "--rx", "--ry", "--sx", "--sy"].forEach(name => el.style.removeProperty(name));
            });
            document.body.classList.remove("has-custom-cursor", "cursor-link", "cursor-image", "cursor-visible");
          } else {
            splitTextReveals();
            initCustomCursor();
            initMesh();
            initMagnetic();
            initTilt();
            update();
            updateFeaturedDepth();
          }
        });
      }

      update();
      splitTextReveals();
      observeReveals();
      initCustomCursor();
      initMesh();
      initMagnetic();
      initTilt();
      initSmoothScroll();
    }

    function scrollToTop() {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    let installPrompt = null;

    function initPWA() {
      if (import.meta.env.PROD && "serviceWorker" in navigator) {
        window.addEventListener("load", () => {
          navigator.serviceWorker.register("/sw.js").catch(() => {});
        });
      }

      const button = document.getElementById("install-app");
      if (!button) return;

      window.addEventListener("beforeinstallprompt", event => {
        event.preventDefault();
        installPrompt = event;
        button.classList.remove("hidden");
      });

      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (isIOS) button.classList.remove("hidden");

      button.addEventListener("appinstalled", () => {
        button.classList.add("hidden");
        installPrompt = null;
        showToast("L2M Women's Street installed on your device");
      });
    }

    async function installApp() {
      const button = document.getElementById("install-app");
      if (installPrompt) {
        installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        installPrompt = null;
        button.classList.add("hidden");
        if (choice.outcome === "accepted") showToast("Installing L2M Women's Street…");
        return;
      }
      showToast("On iPhone: tap Share, then 'Add to Home Screen'");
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
        const stagger = (index % 8) * 35;

        return `
          <article class="reveal group" style="--reveal-delay: ${stagger}ms">
            <div class="tilt-card relative bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs flex flex-col justify-between" data-tilt>
              <div>
              <!-- Product Image -->
              <div class="product-media relative aspect-[4/5] bg-stone-100 overflow-hidden ${backViewIds.has(product.id) ? "show-back view-locked" : ""}" data-product-id="${product.id}">
                <img
                  src="${product.image}"
                  onerror="this.src='https://placehold.co/600x750/F2ECE4/9F3A55?text=${encodeURIComponent(product.name)}'"
                  alt="${product.name}"
                  loading="lazy"
                  decoding="async"
                  class="product-photo front-photo"
                />
                <img
                  src="${product.backImage}"
                  onerror="this.src='https://placehold.co/600x750/F2ECE4/9F3A55?text=Back+View'"
                  alt="${product.name} back view"
                  loading="lazy"
                  decoding="async"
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
                  onclick="addToCart('${product.id}', this)"
                  data-sound="add"
                  data-magnetic="0.12"
                  data-add-id="${product.id}"
                  class="add-btn w-full bg-brand-cream hover:bg-brand-rose text-brand-ink hover:text-white border border-stone-200 hover:border-brand-rose font-semibold py-3 rounded-xl text-sm transition flex items-center justify-center gap-2"
                >
                  <span class="btn-label">+ Add to Bag (${currentSize})</span>
                  <span class="btn-check"><svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg> Added to Bag</span>
                </button>
                <a href="product.html?id=${product.id}" class="block text-center text-[11px] font-semibold text-brand-rose hover:text-brand-rose-dark mt-2 transition">View full details →</a>
              </div>
              <span class="card-spotlight" aria-hidden="true"></span>
            </div>
          </article>
        `;
      }).join("");
      observeReveals(grid);
    }

    function renderFeatured() {
      const track = document.getElementById("featured-track");
      if (!track) return;
      track.innerHTML = PRODUCTS.slice(0, 6).map(product => `
        <article class="featured-item">
          <div class="bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs h-full">
            <div class="relative aspect-[4/5] bg-stone-100 overflow-hidden">
              <img
                src="${product.image}"
                onerror="this.src='https://placehold.co/600x750/F2ECE4/9F3A55?text=${encodeURIComponent(product.name)}'"
                alt="${product.name}"
                loading="lazy"
                decoding="async"
                class="w-full h-full object-cover"
              />
              <span class="absolute top-3 left-3 bg-brand-rose text-white text-[10px] font-bold px-2.5 py-1 rounded-full">${product.badge}</span>
            </div>
            <div class="p-4">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-brand-rose">${product.category}</p>
              <h4 class="font-serif text-lg font-bold text-brand-ink leading-snug mt-0.5">${product.name}</h4>
              <div class="flex items-baseline gap-2 mt-2">
                <span class="font-bold text-brand-ink">₹${product.price.toLocaleString("en-IN")}</span>
                <span class="text-xs text-brand-muted line-through">₹${product.mrp.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </article>
      `).join("");
    }

    const featured = { index: 0, offset: 0 };

    function featuredStep() {
      const track = document.getElementById("featured-track");
      const item = track?.querySelector(".featured-item");
      if (!item) return 300;
      const gap = parseFloat(getComputedStyle(track).gap) || 16;
      return item.getBoundingClientRect().width + gap;
    }

    function featuredMax() {
      const track = document.getElementById("featured-track");
      const viewport = document.getElementById("featured-viewport");
      if (!track || !viewport) return 0;
      return Math.max(0, track.scrollWidth - viewport.clientWidth);
    }

    function updateFeaturedDepth() {
      if (prefersReducedMotion.matches) return;
      const track = document.getElementById("featured-track");
      const viewport = document.getElementById("featured-viewport");
      if (!track || !viewport) return;
      const vpRect = viewport.getBoundingClientRect();
      const vpWidth = vpRect.width || 1;
      const vpCenter = vpRect.left + vpWidth / 2;
      Array.from(track.children).forEach(item => {
        const center = vpRect.left + item.offsetLeft + item.offsetWidth / 2 + featured.offset;
        const rel = Math.max(-1.3, Math.min(1.3, ((center - vpCenter) / vpWidth) * 2));
        const ry = -rel * 12;
        const z = -Math.abs(rel) * 70;
        const s = 1 - Math.abs(rel) * 0.05;
        item.style.transform = `rotateY(${ry.toFixed(2)}deg) translateZ(${z.toFixed(1)}px) scale(${s.toFixed(3)})`;
      });
    }

    function applyFeatured(offset, animate = true) {
      const track = document.getElementById("featured-track");
      if (!track) return;
      featured.offset = Math.max(-featuredMax(), Math.min(0, offset));
      track.style.transition = animate && !prefersReducedMotion.matches
        ? "transform 0.55s var(--ease-out)"
        : "none";
      track.style.transform = `translate3d(${featured.offset.toFixed(1)}px, 0, 0)`;
      updateFeaturedDepth();
    }

    function slideFeatured(direction) {
      const step = featuredStep();
      const maxIndex = Math.ceil(featuredMax() / step);
      featured.index = Math.max(0, Math.min(maxIndex, featured.index + direction));
      applyFeatured(-featured.index * step);
    }

    function initCarousel() {
      const track = document.getElementById("featured-track");
      const viewport = document.getElementById("featured-viewport");
      if (!track || !viewport) return;
      let startX = 0;
      let startOffset = 0;
      let dragging = false;

      track.addEventListener("pointerdown", event => {
        if (!finePointer.matches || prefersReducedMotion.matches) return;
        dragging = true;
        startX = event.clientX;
        startOffset = featured.offset;
        track.classList.add("is-dragging");
        track.setPointerCapture(event.pointerId);
      });
      track.addEventListener("pointermove", event => {
        if (!dragging) return;
        applyFeatured(startOffset + event.clientX - startX, false);
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        track.classList.remove("is-dragging");
        const step = featuredStep();
        featured.index = Math.round(-featured.offset / step);
        applyFeatured(-featured.index * step);
      };
      track.addEventListener("pointerup", endDrag);
      track.addEventListener("pointercancel", endDrag);
      window.addEventListener("resize", () => applyFeatured(-featured.index * featuredStep(), false));
      applyFeatured(0, false);
    }

    function initAccordion() {
      const items = Array.from(document.querySelectorAll("[data-accordion-item]"));
      const applyHeight = (value, el) => { el.style.height = `${Math.max(0, value).toFixed(1)}px`; };
      items.forEach(item => {
        const trigger = item.querySelector("[data-accordion-trigger]");
        const panel = item.querySelector("[data-accordion-panel]");
        if (!trigger || !panel) return;
        trigger.addEventListener("click", () => {
          const isOpen = item.classList.contains("is-open");
          items.forEach(other => {
            if (other === item || !other.classList.contains("is-open")) return;
            other.classList.remove("is-open");
            other.querySelector("[data-accordion-trigger]")?.setAttribute("aria-expanded", "false");
            spring(other.querySelector("[data-accordion-panel]"), "height", 0, applyHeight);
          });
          if (isOpen) {
            item.classList.remove("is-open");
            trigger.setAttribute("aria-expanded", "false");
            spring(panel, "height", 0, applyHeight, { initial: panel.scrollHeight });
          } else {
            item.classList.add("is-open");
            trigger.setAttribute("aria-expanded", "true");
            spring(panel, "height", panel.scrollHeight, applyHeight, { initial: 0 });
          }
        });
      });
    }

    function initDrawerSpring() {
      const drawer = document.getElementById("cart-drawer");
      if (!drawer) return;
      const applyX = (value, el) => { el.style.transform = `translate3d(${value.toFixed(2)}px, 0, 0)`; };
      applyX(drawer.offsetWidth || window.innerWidth, drawer);
      window.addEventListener("resize", () => {
        if (drawer.style.transform.includes("100%")) return;
        const state = springStates.get(drawer)?.x;
        if (!state || Math.abs(state.value - state.target) > 1) return;
        applyX(state.value > 1 ? drawer.offsetWidth || window.innerWidth : 0, drawer);
      });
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
      clearTimeout(quickViewCloseTimer);
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      springPanel(document.getElementById("quick-view-panel"), true);
      updateBodyLock();
    }

    let quickViewCloseTimer = null;
    function closeQuickView() {
      const modal = document.getElementById("quick-view-modal");
      if (modal.classList.contains("hidden")) return;
      clearTimeout(quickViewCloseTimer);
      springPanel(document.getElementById("quick-view-panel"), false);
      quickViewCloseTimer = setTimeout(() => {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
        quickViewProductId = null;
        updateBodyLock();
      }, prefersReducedMotion.matches ? 0 : 220);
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

    function addToCartFromQuickView(button) {
      if (!quickViewProductId) return;
      addToCart(quickViewProductId, button);
      closeQuickView();
      renderProducts();
    }

    // 6. Cart Management
    function saveCart() {
      localStorage.setItem("aura_boutique_cart", JSON.stringify(cart));
      updateCartUI();
    }

    function morphAddButton(button) {
      if (!button || prefersReducedMotion.matches || button.classList.contains("is-added")) return;
      button.classList.add("is-added");
      clearTimeout(button._morphTimer);
      button._morphTimer = setTimeout(() => button.classList.remove("is-added"), 1500);
    }

    function addToCart(productId, button) {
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
      morphAddButton(button || document.querySelector(`[data-add-id="${productId}"]`));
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
              decoding="async"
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
      if (!drawer) return;
      const closedX = drawer.offsetWidth || window.innerWidth;
      const applyX = (value, el) => { el.style.transform = `translate3d(${value.toFixed(2)}px, 0, 0)`; };

      if (open) {
        overlay.classList.remove("hidden");
        requestAnimationFrame(() => overlay.classList.add("opacity-100"));
        spring(drawer, "x", 0, applyX, { initial: closedX });
      } else {
        overlay.classList.remove("opacity-100");
        setTimeout(() => {
          if (!overlay.classList.contains("opacity-100")) overlay.classList.add("hidden");
        }, prefersReducedMotion.matches ? 0 : 300);
        spring(drawer, "x", closedX, applyX);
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
    let settingsCloseTimer = null;
    function toggleSettingsModal(show) {
      const modal = document.getElementById("settings-modal");
      const panel = modal.querySelector(".spring-panel");
      clearTimeout(settingsCloseTimer);
      if (show) {
        document.getElementById("store-whatsapp-input").value = STORE_CONFIG.whatsappNumber;
        modal.classList.remove("hidden");
        springPanel(panel, true);
      } else {
        springPanel(panel, false);
        settingsCloseTimer = setTimeout(() => {
          modal.classList.add("hidden");
          updateBodyLock();
        }, prefersReducedMotion.matches ? 0 : 220);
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
      renderFeatured();
      updateCartUI();
      saveWishlist();
      updateSoundToggleUI();
      initInteractions();
      initScrollEffects();
      initAccordion();
      initCarousel();
      initDrawerSpring();
      initPWA();
      observeReveals();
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
  scrollToTop,
  installApp,
  slideFeatured
});
