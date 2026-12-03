/* Live Google reviews (5★ only) → large-quote rotator. Places API (New) via Maps JavaScript API */
(() => {
  const cfg = window.SITE_CONFIG || {};
  const root = document.querySelector("[data-reviews]");
  if (!root) return;
  const stage = root.querySelector("[data-reviews-stage]");
  const cur = root.querySelector("[data-reviews-current]");
  const tot = root.querySelector("[data-reviews-total]");
  const bar = root.querySelector("[data-reviews-bar]");
  const M = window.Motion;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CACHE_KEY = "fl_google_reviews_v1";
  const DURATION = 7;
  const pad = (n) => String(n).padStart(2, "0");

  let i = 0, barAnim = null, onScreen = false, paused = false;
  const slides = () => [...stage.querySelectorAll(".quote")];

  function show(n) {
    const all = slides();
    if (!all.length) return;
    i = (n + all.length) % all.length;
    all.forEach((s, k) => { s.classList.toggle("is-active", k === i); s.setAttribute("aria-hidden", k === i ? "false" : "true"); });
    cur.textContent = pad(i + 1);
    tot.textContent = pad(all.length);
    if (M && !reduced) {
      const p = all[i].querySelector("p");
      M.animate(p, { opacity: [0, 1], transform: ["translateY(18px)", "translateY(0px)"] }, { duration: 0.9, ease: [0.22, 1, 0.36, 1] });
    }
    runBar();
  }
  function runBar() {
    barAnim && barAnim.stop();
    if (!M || reduced) return;
    bar.style.transform = "scaleX(0)";
    const a = (barAnim = M.animate(bar, { transform: ["scaleX(0)", "scaleX(1)"] }, { duration: DURATION, ease: "linear" }));
    if (!onScreen || paused) a.pause();
    a.then(() => { if (a === barAnim && onScreen && !paused) show(i + 1); }).catch(() => {});
  }
  const setPaused = (v) => { paused = v; if (!barAnim) return; v || !onScreen ? barAnim.pause() : barAnim.play(); };

  root.querySelector("[data-reviews-next]").addEventListener("click", () => show(i + 1));
  root.querySelector("[data-reviews-prev]").addEventListener("click", () => show(i - 1));
  ["pointerenter", "focusin"].forEach((ev) => root.addEventListener(ev, () => setPaused(true)));
  ["pointerleave", "focusout"].forEach((ev) => root.addEventListener(ev, () => setPaused(false)));
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; setPaused(paused); }, { threshold: 0.35 }).observe(root);
  // swipe
  let sx = null;
  stage.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(dx > 0 ? i + 1 : i - 1); // RTL: swipe right = next
  });

  /* ---------- rendering ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (s, n = 300) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n)).trim() + "…" : s);

  function render(data) {
    const { reviews, rating, count, url } = data;
    if (rating) document.querySelectorAll("[data-g-rating]").forEach((el) => (el.textContent = rating.toFixed(1)));
    if (count) document.querySelectorAll("[data-g-count]").forEach((el) => (el.textContent = count.toLocaleString("he-IL")));
    if (url) document.querySelectorAll("[data-g-url]").forEach((a) => (a.href = url));
    if (!reviews.length) return;
    stage.innerHTML = reviews.map((r) => {
      const name = r.authorUrl ? `<a href="${esc(r.authorUrl)}" target="_blank" rel="noopener nofollow"><strong>${esc(r.author)}</strong></a>` : `<strong>${esc(r.author)}</strong>`;
      return `<figure class="quote"><blockquote><p>${esc(clamp(r.text))}</p></blockquote>
        <figcaption><span class="stars" aria-label="5 כוכבים">★★★★★</span>${name}<small>${esc(r.when || "ביקורת בגוגל")}</small></figcaption></figure>`;
    }).join("");
    root.classList.add("is-live");
    show(0);
  }

  /* ---------- data: cache → Google ---------- */
  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (c && Date.now() - c.t < (cfg.CACHE_HOURS || 12) * 3600e3) return c.d;
    } catch (_) {}
    return null;
  }
  const writeCache = (d) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d })); } catch (_) {} };

  function loadMaps(key) {
    if (window.google?.maps?.importLibrary) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const cb = "__flMapsReady";
      window[cb] = () => { resolve(); delete window[cb]; };
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=${encodeURIComponent(cfg.REVIEWS_LANGUAGE || "he")}&callback=${cb}`;
      s.async = true;
      s.onerror = () => reject(new Error("Google Maps JS failed to load"));
      document.head.appendChild(s);
    });
  }

  async function fetchLive() {
    const key = cfg.GOOGLE_MAPS_API_KEY;
    if (!key) return null;
    await loadMaps(key);
    const { Place } = await google.maps.importLibrary("places");
    let id = cfg.GOOGLE_PLACE_ID;
    if (!id) {
      const { places } = await Place.searchByText({ textQuery: cfg.PLACE_QUERY, fields: ["id"], language: cfg.REVIEWS_LANGUAGE || "he", maxResultCount: 1 });
      id = places?.[0]?.id;
      if (!id) throw new Error("Place not found");
    }
    const place = new Place({ id, requestedLanguage: cfg.REVIEWS_LANGUAGE || "he" });
    await place.fetchFields({ fields: ["rating", "userRatingCount", "reviews", "googleMapsURI"] });
    const min = cfg.MIN_STARS || 5;
    const reviews = (place.reviews || [])
      .filter((r) => (r.rating || 0) >= min && (r.text || "").trim().length > 20)
      .map((r) => ({
        text: (r.text || "").replace(/\s+/g, " ").trim(),
        author: r.authorAttribution?.displayName || "לקוח/ה",
        authorUrl: r.authorAttribution?.uri || "",
        when: r.relativePublishTimeDescription || ""
      }));
    return { reviews, rating: place.rating, count: place.userRatingCount, url: place.googleMapsURI };
  }

  show(0);
  const cached = readCache();
  if (cached) render(cached);
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (cached) return;
    try {
      const data = await fetchLive();
      if (data) { writeCache(data); render(data); }
    } catch (err) {
      console.warn("[reviews] live Google reviews unavailable, showing fallback:", err.message);
    }
  }, { rootMargin: "600px 0px" });
  io.observe(root);
})();
