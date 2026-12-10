/* Rocksurv site — interactions. Vanilla JS, no dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;
  var store = {
    get: function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- language ---------- */
  function setLang(lang, persist) {
    lang = lang === "ru" ? "ru" : "en";
    root.setAttribute("data-lang", lang);
    root.setAttribute("lang", lang);
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === lang));
    });
    document.querySelectorAll("img[data-src-ru][data-src-en]").forEach(function (img) {
      var src = img.getAttribute("data-src-" + lang);
      if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
    });
    document.querySelectorAll("[data-href-ru][data-href-en]").forEach(function (a) {
      var href = a.getAttribute("data-href-" + lang);
      if (href) a.setAttribute("href", href);
    });
    ["alt", "aria-label", "title"].forEach(function (attr) {
      var source = "data-" + attr + "-" + lang;
      document.querySelectorAll("[" + source + "]").forEach(function (el) {
        el.setAttribute(attr, el.getAttribute(source));
      });
    });
    var title = document.querySelector("title[data-page-title-" + lang + "]");
    if (title) document.title = title.getAttribute("data-page-title-" + lang);
    if (persist) store.set("rs-lang", lang);
    updateThemeTitle();
    syncHero3dScreen(lang);
    document.dispatchEvent(new CustomEvent("rs:lang", { detail: { lang: lang } }));
  }
  setLang(store.get("rs-lang", "en"), false);

  /* ---------- theme ---------- */
  function updateThemeTitle() {
    var dark = root.getAttribute("data-theme") === "dark";
    var russian = root.getAttribute("data-lang") === "ru";
    document.querySelectorAll("[data-toggle-theme]").forEach(function (b) {
      b.title = russian ? (dark ? "Солнечная тема" : "Тёмная тема") : (dark ? "Sunlight theme" : "Dark theme");
    });
  }
  function setTheme(theme, persist) {
    theme = theme === "sunlight" ? "sunlight" : "dark";
    root.setAttribute("data-theme", theme);
    updateThemeTitle();
    if (persist) store.set("rs-theme", theme);
  }
  setTheme(store.get("rs-theme", window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "sunlight" : "dark"), false);

  var mobileNav = document.getElementById("mobile-nav");
  var mobileToggle = document.querySelector("[data-menu]");
  function setMenu(open) {
    if (!mobileNav || !mobileToggle) return;
    mobileNav.classList.toggle("is-open", open);
    mobileToggle.setAttribute("aria-expanded", String(open));
  }
  document.addEventListener("click", function (e) {
    var langBtn = e.target.closest("[data-set-lang]");
    if (langBtn) { setLang(langBtn.getAttribute("data-set-lang"), true); return; }
    var themeBtn = e.target.closest("[data-toggle-theme]");
    if (themeBtn) { setTheme(root.getAttribute("data-theme") === "dark" ? "sunlight" : "dark", true); return; }
    if (e.target.closest("[data-menu]") && mobileNav) { setMenu(!mobileNav.classList.contains("is-open")); return; }
    if (e.target.closest(".nav__mobile a") || !e.target.closest(".nav__mobile")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mobileNav && mobileNav.classList.contains("is-open")) {
      setMenu(false);
      mobileToggle.focus();
    }
  });

  /* ---------- nav state ---------- */
  var nav = document.querySelector(".nav");
  function onScroll() {
    if (nav) nav.classList.toggle("is-stuck", window.scrollY > 24);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- whole presentation card is clickable ---------- */
  document.querySelectorAll("[data-deck-link]").forEach(function (deck) {
    var btn = deck.querySelector(".deck__play");
    if (!btn) return;
    deck.setAttribute("tabindex", "0");
    deck.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) return;
      window.location.href = btn.getAttribute("href");
    });
    deck.addEventListener("keydown", function (e) {
      if (e.key === "Enter") window.location.href = btn.getAttribute("href");
    });
  });

  /* ---------- whole product card is clickable ---------- */
  document.querySelectorAll(".card").forEach(function (card) {
    var link = card.querySelector(".card__link");
    if (!link) return;
    card.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) return;
      window.location.href = link.getAttribute("href");
    });
  });

  /* ---------- app pages always open at the top ---------- */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (location.hash === "") window.scrollTo(0, 0);

  /* ---------- card glow ---------- */
  document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- carousels ---------- */
  document.querySelectorAll("[data-carousel]").forEach(function (root) {
    var slides = [].slice.call(root.querySelectorAll(".carousel__slide"));
    var segs = [].slice.call(root.querySelectorAll(".carousel__seg"));
    var count = root.querySelector(".carousel__count");
    if (!slides.length) return;
    var idx = 0;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function go(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) { s.classList.toggle("is-active", j === idx); });
      segs.forEach(function (t, j) {
        t.classList.toggle("is-active", j === idx);
        t.setAttribute("aria-selected", j === idx ? "true" : "false");
      });
      if (count) count.innerHTML = "<b>" + pad(idx + 1) + "</b> / " + pad(slides.length);
      var cap = root.querySelector(".carousel__caption");
      if (cap) {
        var fig = slides[idx].querySelector("figcaption");
        cap.innerHTML = fig ? fig.innerHTML : "";
      }
      root.dispatchEvent(new CustomEvent("carousel:change", { detail: { index: idx } }));
    }
    function userGo(i) {
      go(i);
      root.dispatchEvent(new CustomEvent("carousel:user", { detail: { index: idx } }));
    }
    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-next]")) { userGo(idx + 1); return; }
      if (e.target.closest("[data-prev]")) { userGo(idx - 1); return; }
      var t = e.target.closest(".carousel__seg");
      if (t) userGo(segs.indexOf(t));
    });
    var sx = null;
    root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) userGo(idx + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { userGo(idx + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { userGo(idx - 1); e.preventDefault(); }
      if (e.key === "Home") { userGo(0); e.preventDefault(); }
      if (e.key === "End") { userGo(slides.length - 1); e.preventDefault(); }
    });
    // mouse drag / trackpad swipe
    var dragX = null, dragged = false;
    root.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragX = e.clientX; dragged = false;
    });
    root.addEventListener("pointermove", function (e) {
      if (dragX === null) return;
      if (Math.abs(e.clientX - dragX) > 8) dragged = true;
    });
    root.addEventListener("pointerup", function (e) {
      if (dragX === null) return;
      var dx = e.clientX - dragX;
      dragX = null;
      if (dragged && Math.abs(dx) > 40) userGo(idx + (dx < 0 ? 1 : -1));
    });
    root.addEventListener("pointercancel", function () { dragX = null; });
    root.addEventListener("dragstart", function (e) { e.preventDefault(); });
    if (count) { count.setAttribute("aria-live", "polite"); count.setAttribute("aria-atomic", "true"); }
    root.__go = go;
    go(0);
  });

  /* ---------- sticky screen list (app pages) ---------- */
  var shotWide = window.matchMedia("(min-width: 961px)");
  var shotIndex = 0;
  document.querySelectorAll("[data-shotlist]").forEach(function (root) {
    var car = root.querySelector("[data-carousel]");
    var steps = [].slice.call(root.querySelectorAll(".shotlist__step"));
    if (!car || typeof car.__go !== "function" || steps.length < 2) return;
    var current = 0;

    function mark(i) {
      steps.forEach(function (s, j) {
        s.classList.toggle("is-active", j === i);
        s.setAttribute("aria-current", j === i ? "true" : "false");
      });
    }
    car.addEventListener("carousel:change", function (e) {
      current = e.detail.index;
      mark(current);
      shotIndex = current;
    });

    function focusLine() {
      var v = root.querySelector(".shotlist__view");
      var r = v ? v.getBoundingClientRect() : null;
      if (r && r.top <= 140 && r.height > 120 && r.height < window.innerHeight * 0.92) return r.top + r.height / 2;
      return window.innerHeight * 0.46;
    }
    function pick() {
      var mid = focusLine(), best = 0, bestDist = Infinity;
      steps.forEach(function (s, i) {
        var r = s.getBoundingClientRect();
        if (!r.height) return;
        var d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    }
    var ticking = false, lockUntil = 0;
    function sync() {
      if (!shotWide.matches || root.offsetParent === null) return;
      if (performance.now() < lockUntil) return;
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var i = pick();
        if (i !== current) car.__go(i);
      });
    }
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    if (shotWide.addEventListener) shotWide.addEventListener("change", sync);
    else if (shotWide.addListener) shotWide.addListener(sync);
    document.addEventListener("rs:lang", function () {
      if (shotWide.matches) sync();
      else if (root.offsetParent !== null) car.__go(Math.min(shotIndex, steps.length - 1));
    });

    function scrollToStep(i) {
      var s = steps[i];
      if (!s || !shotWide.matches) return;
      var r = s.getBoundingClientRect();
      var top = window.scrollY + r.top + r.height / 2 - focusLine();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      lockUntil = performance.now() + (reduce ? 120 : 1100);
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    }
    steps.forEach(function (s, i) {
      var b = s.querySelector(".shotlist__btn");
      if (!b) return;
      b.addEventListener("click", function () {
        car.__go(i);
        scrollToStep(i);
      });
    });
    // arrows, swipe, segments and keys on the screen itself move the page to the matching step
    car.addEventListener("carousel:user", function (e) { scrollToStep(e.detail.index); });
    sync();
  });

  /* ---------- lightbox ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
  if (shots.length) {
    var lb = document.getElementById("lb");
    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector(".lb__cap");
    var lbCount = lb.querySelector(".lb__count");
    var idx = 0;

    function render() {
      var s = shots[idx];
      lbImg.src = s.getAttribute("data-full") || s.querySelector("img").src;
      var cap = s.getAttribute("data-cap-" + (root.getAttribute("data-lang") || "en")) || "";
      lbCap.textContent = cap;
      lbCount.textContent = (idx + 1) + " / " + shots.length;
    }
    function open(i) {
      idx = i; render();
      lb.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }
    function close() {
      lb.classList.remove("is-open");
      document.body.style.overflow = "";
    }
    function step(d) { idx = (idx + d + shots.length) % shots.length; render(); }

    shots.forEach(function (s, i) { s.addEventListener("click", function () { open(i); }); });
    lb.querySelector(".lb__close").addEventListener("click", close);
    lb.querySelector("[data-lb-prev]").addEventListener("click", function () { step(-1); });
    lb.querySelector("[data-lb-next]").addEventListener("click", function () { step(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb__stage")) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    });
    document.addEventListener("rs:lang", function () { if (lb.classList.contains("is-open")) render(); });
  }

  /* ---------- count-up stats ---------- */
  var counters = document.querySelectorAll("[data-count]");
  /* ---------- hero: real 3D device mockups ---------- */
  function hero3dFrames() {
    return [].slice.call(document.querySelectorAll(".hero3d__canvas"));
  }
  function syncHero3dScreen(lang) {
    var tablet = document.querySelector(".hero3d__tablet .hero3d__canvas");
    if (!tablet || !tablet.contentWindow) return;
    var src = lang === "en" ? "../img/field-map.webp" : "../img/field-session.webp";
    tablet.contentWindow.postMessage({ type: "screen", src: src }, "*");
  }
  hero3dFrames().forEach(function (frame) {
    var box = frame.closest("[data-hero3d-item]");
    frame.addEventListener("load", function () {
      syncHero3dScreen(root.getAttribute("data-lang") || "en");
    });
  });
  // the scene reports "mockup-ready" only after the model and its screen texture are painted,
  // so the still poster stays untouched until the swap is invisible
  window.addEventListener("message", function (e) {
    if (!e.data || e.data.type !== "mockup-ready") return;
    hero3dFrames().some(function (frame) {
      if (frame.contentWindow !== e.source) return false;
      var box = frame.closest("[data-hero3d-item]");
      if (box) box.classList.add("is-ready");
      return true;
    });
  });

  var hero3d = document.querySelector("[data-hero3d]");
  if (hero3d) {
    // the cursor rotates the real 3D model inside the mockup scene (not a CSS tilt of a picture)
    var MAX_YAW = 0.20;    // ~11.5 deg
    var MAX_PITCH = 0.13;  // ~7.5 deg
    var rig = [].slice.call(hero3d.querySelectorAll("[data-hero3d-item]")).map(function (el) {
      var frame = el.querySelector(".hero3d__canvas");
      return {
        el: el,
        frame: frame,
        weight: parseFloat(el.getAttribute("data-hero3d-item")) || 1,
        ty: 0, tp: 0, cy: 0, cp: 0, sent: null
      };
    });
    var raf = null;
    function push(it) {
      var w = it.frame && it.frame.contentWindow;
      if (!w) return;
      var key = it.cy.toFixed(4) + "," + it.cp.toFixed(4);
      if (it.sent === key) return;
      it.sent = key;
      w.postMessage({ type: "look", yaw: it.cy, pitch: it.cp }, "*");
    }
    function tick() {
      var busy = false;
      rig.forEach(function (it) {
        it.cy += (it.ty - it.cy) * 0.18;
        it.cp += (it.tp - it.cp) * 0.18;
        if (Math.abs(it.ty - it.cy) < 0.0008) it.cy = it.ty;
        if (Math.abs(it.tp - it.cp) < 0.0008) it.cp = it.tp;
        push(it);
        if (it.cy !== it.ty || it.cp !== it.tp) busy = true;
      });
      raf = busy ? requestAnimationFrame(tick) : null;
    }
    function run() { if (!raf) raf = requestAnimationFrame(tick); }
    function update(e) {
      rig.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) { it.ty = 0; it.tp = 0; return; }
        var nx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
        var ny = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
        it.ty = nx * MAX_YAW * it.weight;
        it.tp = -ny * MAX_PITCH * it.weight;
      });
      run();
    }
    hero3d.addEventListener("pointermove", update);
    hero3d.addEventListener("pointerleave", function () {
      rig.forEach(function (it) { it.ty = 0; it.tp = 0; });
      run();
    });
    // some browsers swallow pointermove over iframes; follow the raw mouse as well
    window.addEventListener("mousemove", update, { passive: true });
  }

  /* ---------- card spotlight follows the cursor ---------- */
  document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      card.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", function () {
      card.style.removeProperty("--mx");
      card.style.removeProperty("--my");
    });
  });

  /* ---------- hero devices drift apart on scroll ---------- */
  (function () {
    var hero = document.querySelector("[data-hero3d]");
    if (!hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var tablet = hero.querySelector(".hero3d__tablet");
    var phone = hero.querySelector(".hero3d__phone");
    if (!tablet || !phone) return;
    var pending = false;
    function paint() {
      pending = false;
      var r = hero.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      var p = Math.min(1, Math.max(0, (0 - r.top) / Math.max(r.height, 1)));
      tablet.style.translate = "0 " + (p * -14).toFixed(1) + "px";
      phone.style.translate = "0 " + (p * 22).toFixed(1) + "px";
    }
    window.addEventListener("scroll", function () {
      if (!pending) { pending = true; requestAnimationFrame(paint); }
    }, { passive: true });
    paint();
  })();

  /* ---------- reading progress ---------- */
  var progressBar = document.querySelector(".scroll-progress span");
  if (progressBar) {
    var upd = false;
    function paintProgress() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.width = (p * 100).toFixed(2) + "%";
      upd = false;
    }
    window.addEventListener("scroll", function () {
      if (!upd) { upd = true; requestAnimationFrame(paintProgress); }
    }, { passive: true });
    window.addEventListener("resize", paintProgress);
    paintProgress();
  }

  /* ---------- hero: load the phone scene only when it can be seen ---------- */
  (function () {
    var lazyFrames = [].slice.call(document.querySelectorAll("iframe.hero3d__canvas[data-src]"));
    if (!lazyFrames.length) return;
    function mount(frame) {
      if (frame.getAttribute("src")) return;
      var box = frame.closest("[data-hero3d-item]");
      if (box && box.offsetParent === null) return;   // hidden (mobile) -> skip entirely
      frame.setAttribute("src", frame.getAttribute("data-src"));
    }
    var start = function () {
      lazyFrames.forEach(function (f) {
        var box = f.closest("[data-hero3d-item]");
        if (box && box.offsetParent !== null) mount(f);   // hero is above the fold: start at once
      });
      if (!("IntersectionObserver" in window)) { lazyFrames.forEach(mount); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          mount(en.target);
          io.unobserve(en.target);
        });
      }, { rootMargin: "200px" });
      lazyFrames.forEach(function (f) { if (!f.getAttribute("src")) io.observe(f); });
    };
    start();
  })();

  if (counters.length && "IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseInt(el.getAttribute("data-count"), 10), t0 = null;
        var suffix = el.getAttribute("data-suffix") || "";
        function tick(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / 1100, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        co.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }
})();
