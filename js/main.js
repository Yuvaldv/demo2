/* Florentino · interactions (Motion + Lenis, vanilla) */
(() => {
  const M = window.Motion;
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const ease = [0.22, 1, 0.36, 1];
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  window.__siteReady = true;

  const ready = () => { root.classList.add("is-ready"); const l = $(".loader"); l && l.remove(); };
  if (!M || reduced) { ready(); }

  /* ---------- Lenis ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const el = id.length > 1 ? $(id) : document.body;
    if (!el) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(el, { offset: id === "#top" ? 0 : -10, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }));

  /* ---------- nav ---------- */
  const nav = $("[data-nav]");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 20);
    if (y > innerHeight * 0.8 && y > lastY + 4 && !document.body.classList.contains("menu-open")) nav.classList.add("is-hidden");
    else if (y < lastY - 4 || y <= innerHeight * 0.8) nav.classList.remove("is-hidden");
    lastY = y;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const toggle = $("[data-menu-toggle]");
  const menu = $("[data-menu]");
  function openMenu() {
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add("is-open"));
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    lenis && lenis.stop();
    if (M && !reduced) M.animate($$("nav a", menu), { opacity: [0, 1], transform: ["translateY(30px)", "translateY(0px)"] }, { delay: M.stagger(0.06, { startDelay: 0.2 }), duration: 0.7, ease });
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    lenis && lenis.start();
    setTimeout(() => { if (!menu.classList.contains("is-open")) menu.hidden = true; }, 700);
  }
  toggle.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { closeMenu(); toggle.focus(); } });

  /* ---------- open now (Israel time) ---------- */
  (() => {
    const el = $("[data-open-now]");
    if (!el) return;
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const mins = +get("hour") * 60 + +get("minute");
    const hours = { 0: [600, 1080], 1: [600, 900], 2: [600, 1080], 3: [600, 1080], 4: [600, 1080], 5: [600, 840] };
    $$("[data-hours] tr").forEach((tr) => tr.dataset.days.split(",").map(Number).includes(day) && tr.classList.add("is-today"));
    const h = hours[day];
    const open = h && mins >= h[0] && mins < h[1];
    el.textContent = open ? "פתוח עכשיו" : "סגור כעת";
    el.classList.add(open ? "is-open" : "is-closed");
    el.hidden = false;
  })();

  /* ---------- lightbox ---------- */
  (() => {
    const dlg = $("[data-lightbox-dialog]");
    const items = $$("a[data-lightbox]");
    if (!dlg || !items.length || typeof dlg.showModal !== "function") return;
    const img = $("[data-lb-img]", dlg);
    const cap = $("[data-lb-cap]", dlg);
    let i = 0, opener = null;
    function show(n, dir = 0) {
      i = (n + items.length) % items.length;
      const a = items[i];
      const thumb = $("img", a);
      img.src = thumb.currentSrc || thumb.src;
      img.alt = thumb.alt;
      const big = new Image();
      big.onload = () => { if (items[i] === a) img.src = big.src; };
      big.src = a.href;
      const h3 = a.parentElement.querySelector("h3");
      cap.textContent = `${String(i + 1).padStart(2, "0")} · ${h3 ? h3.textContent : ""}`;
      if (M && !reduced) M.animate(img, { opacity: [0, 1], transform: [`translateX(${dir * -40}px) scale(.98)`, "translateX(0px) scale(1)"] }, { duration: 0.5, ease });
    }
    const close = () => dlg.close();
    items.forEach((a, n) => a.addEventListener("click", (e) => {
      if (a.dataset.dragged === "1") { e.preventDefault(); return; }
      e.preventDefault(); opener = a; show(n); dlg.showModal(); lenis && lenis.stop();
    }));
    dlg.addEventListener("close", () => { lenis && lenis.start(); opener && opener.focus({ preventScroll: true }); });
    $("[data-lb-close]", dlg).addEventListener("click", close);
    $("[data-lb-next]", dlg).addEventListener("click", () => show(i + 1, 1));
    $("[data-lb-prev]", dlg).addEventListener("click", () => show(i - 1, -1));
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.tagName === "FIGURE") close(); });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(i + 1, 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(i - 1, -1); }
    });
    let sx = null;
    dlg.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    dlg.addEventListener("touchend", (e) => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) dx > 0 ? show(i + 1, 1) : show(i - 1, -1);
    });
  })();

  /* ---------- custom cursor ---------- */
  if (fine && !reduced) {
    const cur = $(".cursor"), label = $(".cursor__label");
    root.classList.add("has-cursor");
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor]");
      if (t) { label.textContent = t.dataset.cursor; cur.classList.add("is-big"); }
    });
    document.addEventListener("pointerout", (e) => {
      const t = e.target.closest("[data-cursor]");
      if (t && !t.contains(e.relatedTarget)) cur.classList.remove("is-big");
    });
  }

  /* ---------- magnetic ---------- */
  if (fine && !reduced && M) {
    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        M.animate(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4 }, { duration: 0.4, ease });
      });
      el.addEventListener("pointerleave", () => M.animate(el, { x: 0, y: 0 }, { type: "spring", stiffness: 300, damping: 15 }));
    });
  }

  if (!M || reduced) return;
  /* ================= Motion-only below ================= */

  const rise = (els, opts = {}) => M.animate(els, { transform: ["translateY(105%)", "translateY(0%)"] }, { duration: 1.1, ease, delay: M.stagger(opts.stagger ?? 0.08, { startDelay: opts.delay || 0 }) });

  /* ---------- preloader → intro ---------- */
  const loader = $(".loader");
  const counter = $("[data-loader-count]");
  M.animate($(".loader__line span"), { transform: ["scaleX(0)", "scaleX(1)"] }, { duration: 1.4, ease: [0.65, 0, 0.35, 1] });
  M.animate(0, 100, { duration: 1.4, ease: [0.65, 0, 0.35, 1], onUpdate: (v) => (counter.textContent = Math.round(v)) }).then(async () => {
    await M.animate(loader, { clipPath: ["inset(0 0 0 0)", "inset(0 0 100% 0)"] }, { duration: 0.9, ease: [0.76, 0, 0.24, 1] });
    loader.remove();
    rise($(".hero__word > span"), {});
    rise($$(".hero__he .line > span"), { delay: 0.25, stagger: 0.1 });
    M.animate(".hero__meta", { opacity: [0, 1] }, { duration: 1, delay: 0.5 });
  });

  /* ---------- hero window expands on scroll ---------- */
  const win = $("[data-hero-window]");
  const heroImg = $("[data-hero-img]");
  const baseInset = () => (innerWidth <= 720 ? 6 : 14);
  M.scroll((p) => {
    const ins = baseInset() * (1 - p);
    win.style.clipPath = `inset(0 ${ins}% 0 ${ins}% round ${4 * (1 - p)}px)`;
    heroImg.style.transform = `scale(${1.18 - 0.18 * p})`;
  }, { target: win, offset: ["start 75%", "start 5%"] });

  /* ---------- line reveals ---------- */
  M.inView(".manifesto__text", (el) => { rise($$(".mline > span", el), { stagger: 0.1 }); }, { amount: 0.3 });
  M.inView(".visit__title", (el) => { rise($$(".line > span", el), { stagger: 0.12 }); }, { amount: 0.4 });
  $$(".pill").forEach((p) => M.scroll(M.animate(p, { width: ["0.6em", p.offsetWidth ? getComputedStyle(p).width : "1.9em"] }, { ease: "linear" }), { target: p, offset: ["start end", "center 55%"] }));

  /* ---------- fade-up reveals ---------- */
  const fadeGroups = [".manifesto__aside", ".atelier__head", ".host__text > *", ".reviews__head", ".vcol", ".visit__map", ".visit .btn", ".footer__row"];
  fadeGroups.forEach((sel) => {
    const els = $$(sel);
    els.forEach((el) => { el.style.opacity = 0; el.style.transform = "translateY(28px)"; });
    els.forEach((el) => M.inView(el, () => { M.animate(el, { opacity: 1, transform: "translateY(0)" }, { duration: 1, ease, delay: (els.indexOf(el) % 4) * 0.08 }); }, { amount: 0.2 }));
  });
  // steps: line draws + text in
  $$(".step").forEach((el) => {
    el.style.opacity = 0; el.style.transform = "translateY(36px)";
    M.inView(el, () => { M.animate(el, { opacity: 1, transform: "translateY(0)" }, { duration: 1, ease }); }, { amount: 0.4 });
  });

  /* ---------- clip reveal + parallax ---------- */
  $$("[data-clip]").forEach((el) => {
    el.style.clipPath = "inset(100% 0 0 0)";
    // observe the parent: a fully clipped element never reports as intersecting
    M.inView(el.parentElement, () => { M.animate(el, { clipPath: "inset(0% 0 0 0)" }, { duration: 1.4, ease: [0.76, 0, 0.24, 1] }); }, { amount: 0.2 });
  });
  $$("[data-parallax]").forEach((img) => {
    const v = +img.dataset.parallax;
    M.scroll(M.animate(img, { transform: [`translateY(${-v}%)`, `translateY(${v}%)`] }, { ease: "linear" }), { target: img.parentElement, offset: ["start end", "end start"] });
  });

  /* ---------- footer wordmark ---------- */
  M.scroll(M.animate(".footer__word", { transform: ["translateY(40%)", "translateY(0%)"], opacity: [0.2, 1] }, { ease: "linear" }), { target: $(".footer"), offset: ["start end", "end end"] });

  /* ---------- pinned horizontal collection (desktop, fine pointer) ---------- */
  (() => {
    const sec = $("[data-hscroll]");
    const track = $("[data-hscroll-track]");
    const bar = $("[data-hscroll-bar]");
    const mq = matchMedia("(min-width: 901px) and (hover: hover)");
    let dist = 0, stop = null;
    function setup() {
      stop && stop(); stop = null;
      track.style.transform = ""; sec.style.height = "";
      if (!mq.matches) return;
      const r = track.getBoundingClientRect();
      dist = Math.max(0, Math.ceil(-r.left + 40));
      sec.style.height = `${dist + innerHeight}px`;
      stop = M.scroll((p) => {
        track.style.transform = `translate3d(${p * dist}px,0,0)`;
        bar.style.transform = `scaleX(${p})`;
      }, { target: sec, offset: ["start start", "end end"] });
      lenis && lenis.resize && lenis.resize();
    }
    setup();
    let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(setup, 200); });
    addEventListener("load", setup);
    // image zoom-out as each piece enters
    $$(".piece__img img").forEach((img) => (img.style.transition = "transform 1.2s cubic-bezier(.22,1,.36,1), filter .6s"));
  })();

  /* ---------- steps hover image (desktop) ---------- */
  if (fine) {
    const box = $(".steps__float"), fimg = $("img", box), list = $("[data-steps]");
    let x = 0, y = 0, cx = 0, cy = 0, on = false, raf = null;
    const loop = () => { cx += (x - cx) * 0.14; cy += (y - cy) * 0.14; box.style.left = cx + "px"; box.style.top = cy + "px"; raf = on ? requestAnimationFrame(loop) : null; };
    list.addEventListener("pointermove", (e) => { x = e.clientX + 40; y = e.clientY; });
    $$(".step", list).forEach((s) => s.addEventListener("pointerenter", (e) => {
      fimg.src = s.dataset.img;
      if (!on) { cx = x = e.clientX + 40; cy = y = e.clientY; on = true; loop(); M.animate(box, { opacity: 1, transform: "translate(-50%,-50%) scale(1)" }, { duration: 0.5, ease }); }
      M.animate(fimg, { transform: ["scale(1.15)", "scale(1)"] }, { duration: 0.8, ease });
    }));
    list.addEventListener("pointerleave", () => { on = false; M.animate(box, { opacity: 0, transform: "translate(-50%,-50%) scale(.8)" }, { duration: 0.4, ease }); });
  }
})();
