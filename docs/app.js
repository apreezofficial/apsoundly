/* apsoundly landing page. Every sound, and every waveform you see, comes from the library itself. */
(() => {
  const { createSounds, PACKS } = window.Apsoundly;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const sounds = createSounds({ storageKey: "apsoundly:site", volume: 0.6 });
  const CATS = { clicks: "Clicks", hover: "Hover", feedback: "Feedback", notifications: "Notifications", motion: "Motion", commerce: "Commerce", games: "Games", security: "Security" };
  const catalog = sounds.list();
  const byName = Object.fromEntries(catalog.map((s) => [s.name, s]));
  const PACK_ORDER = Object.keys(PACKS);

  /* ---------- waveforms, rendered offline from the real sounds ---------- */
  const SR = 22050, BARS = 96;
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cache = new Map();
  async function renderDef(cacheKey, name, pack, duration, register) {
    if (cacheKey && cache.has(cacheKey)) return cache.get(cacheKey);
    const off = new OfflineAudioContext(1, Math.ceil(SR * (duration * 1.7 + 0.5)), SR);
    const s = createSounds({ context: off, persist: false, pack, throttleMs: 0, random: rng(7) });
    if (register) s.register(name, register);
    s.play(name);
    const data = (await off.startRendering()).getChannelData(0);
    let end = data.length - 1;
    while (end > 0 && Math.abs(data[end]) < 0.003) end--;
    end = Math.max(end, Math.floor(SR * 0.05));
    const win = Math.ceil((end + 1) / BARS), out = new Float32Array(BARS);
    let max = 0;
    for (let i = 0; i < BARS; i++) {
      let m = 0;
      for (let j = i * win; j < Math.min((i + 1) * win, data.length); j++) m = Math.max(m, Math.abs(data[j]));
      out[i] = m; max = Math.max(max, m);
    }
    if (max > 0) for (let i = 0; i < BARS; i++) out[i] /= max;
    if (cacheKey) cache.set(cacheKey, out);
    return out;
  }
  const peaksFor = (name, pack = sounds.getPack()) => renderDef(`${pack}:${name}`, name, pack, byName[name].duration);
  const flat = new Float32Array(BARS).fill(0.08);

  const THEMES = {
    night: { on: ["#8aa4ff", "#d3b8ff"], off: "rgba(255,255,255,.2)", idle: "rgba(170,188,255,.55)" },
    light: { on: ["#5b5bf5", "#8b5cf6"], off: "rgba(12,18,52,.13)", idle: "rgba(91,91,245,.5)" },
  };
  function draw(canvas, pk, progress = -1, theme = "light") {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const g = canvas.getContext("2d"), T = THEMES[theme];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const n = pk.length, gap = Math.max(1.5, w / 280), bw = Math.max(1.5, (w - gap * (n - 1)) / n);
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, T.on[0]); grad.addColorStop(1, T.on[1]);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0.05, pk[i]) * h * 0.46, x = i * (bw + gap);
      g.fillStyle = progress >= 0 ? (i / n <= progress ? grad : T.off) : T.idle;
      g.beginPath();
      if (g.roundRect) g.roundRect(x, h / 2 - a, bw, a * 2, Math.min(bw / 2, 3)); else g.rect(x, h / 2 - a, bw, a * 2);
      g.fill();
    }
  }
  /* sweep a playhead across a canvas for the length of the sound */
  function sweep(canvas, pk, seconds, theme) {
    cancelAnimationFrame(canvas._raf);
    if (reduced) { draw(canvas, pk, 1, theme); setTimeout(() => draw(canvas, pk, -1, theme), seconds * 1000); return; }
    const t0 = performance.now();
    const tick = (t) => {
      const p = (t - t0) / 1000 / seconds;
      if (p >= 1) { draw(canvas, pk, -1, theme); return; }
      draw(canvas, pk, p, theme);
      canvas._raf = requestAnimationFrame(tick);
    };
    canvas._raf = requestAnimationFrame(tick);
  }

  /* ---------- small helpers: toast, copy ---------- */
  const nowEl = $("#now");
  let nowTimer;
  const toast = (text, off) => { nowEl.textContent = text; nowEl.hidden = false; nowEl.classList.toggle("off", !!off); clearTimeout(nowTimer); nowTimer = setTimeout(() => (nowEl.hidden = true), 1500); };
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
  }
  function flashDone(el, label) {
    const old = el.textContent;
    el.classList.add("done"); if (label) el.textContent = label;
    setTimeout(() => { el.classList.remove("done"); if (label) el.textContent = old; }, 1400);
  }

  /* ---------- horizon rings in the hero ---------- */
  const horizon = $("#horizon");
  let heroVisible = true;
  const RING = { clicks: "#8aa4ff", hover: "#8aa4ff", feedback: "#4ade80", notifications: "#fbbf24", motion: "#c084fc", commerce: "#22d3ee", games: "#f0abfc", security: "#cbd5e1" };
  const RING_NAME = { error: "#fb7185", warning: "#fbbf24", info: "#38bdf8" };
  function ring(name) {
    if (reduced || !heroVisible || !byName[name]) return;
    const el = document.createElement("div");
    el.className = "ring";
    el.style.setProperty("--rc", RING_NAME[name] || RING[byName[name].category] || "#fff");
    horizon.appendChild(el);
    el.addEventListener("animationend", () => el.remove());
  }
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe($(".hero"));

  /* ---------- every play, from anywhere on the page, lights up the UI ---------- */
  const rows = new Map();
  let bigName = "success";
  const rawPlay = sounds.play.bind(sounds);
  sounds.play = (name, opts) => {
    const ok = rawPlay(name, opts);
    if (ok && byName[name]) { ring(name); rowPulse(name); bigShow(name, true); toast(name); }
    return ok;
  };
  sounds.attach(document, { hover: false }); // dogfooding: the whole page clicks

  /* If audio will not play, say why instead of failing silently. */
  function whyQuiet() {
    const st = sounds.status();
    if (!st.supported) return "This browser has no Web Audio, so sounds cannot play here.";
    if (st.muted) return "Sounds are off. Use the speaker button.";
    if (st.volume === 0) return "The volume is at zero.";
    if (st.state !== "running") return "Audio is locked. Tap again. On iPhone, also switch off the silent switch.";
    return null;
  }
  function play(name, opts) {
    if (sounds.isMuted()) { toast("Sounds are off. Use the speaker button.", true); return false; }
    sounds.unlock();
    const ok = sounds.play(name, opts);
    if (!ok) setTimeout(() => { if (!sounds.play(name, opts)) { const m = whyQuiet(); if (m) toast(m, true); } }, 60); // the very first press also unlocks audio
    return ok;
  }
  // After the first press, check that the browser really let audio through.
  addEventListener("pointerdown", () => setTimeout(() => { const m = whyQuiet(); if (m && !sounds.isMuted()) toast(m, true); }, 600), { once: true, capture: true });

  /* ---------- one shared, rAF-throttled scroll loop: nav tone + tuck, hero parallax, frame tilt ---------- */
  document.documentElement.classList.add("js");
  const nav = $("#nav"), hero = $(".hero"), frame = $("#frame"), glow = $("#hero-glow");
  const menuBtn = $("#menu-btn"), menu = $("#menu");
  const par = $$("[data-parallax]");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let lastY = scrollY, ticking = false;
  function frameUpdate() {
    const y = scrollY, p = clamp(y / 600);
    // dark glass over the sky, white glass once the hero's light end is under the nav
    nav.dataset.tone = hero.getBoundingClientRect().bottom < 380 ? "light" : "dark";
    // tuck away when scrolling down, return when scrolling up (never while the menu or focus is in it)
    const busy = !menu.hidden || nav.contains(document.activeElement);
    if (y > 120 && y > lastY + 2 && !busy) nav.setAttribute("data-tucked", "");
    else if (y < lastY - 2 || y <= 120 || busy) nav.removeAttribute("data-tucked");
    lastY = y;
    if (reduced) return;
    glow.style.transform = `translateY(${(37 * p).toFixed(1)}px) scale(${1 + 0.06 * p})`;
    par.forEach((el) => { el.style.translate = `0 ${(y * +el.dataset.parallax).toFixed(1)}px`; });
    frame.style.transform = `scale(${0.84 + 0.16 * p}) rotateX(${(26 * (1 - p)).toFixed(2)}deg) translateY(${(40 * (1 - p)).toFixed(1)}px)`;
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; frameUpdate(); }); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  new IntersectionObserver(([e]) => hero.toggleAttribute("data-offscreen", !e.isIntersecting)).observe(hero);
  frameUpdate();

  /* mobile menu */
  const setMenu = (open) => { menu.hidden = !open; menuBtn.setAttribute("aria-expanded", open); menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
  menuBtn.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !nav.contains(e.target)) setMenu(false); });
  addEventListener("scroll", () => { if (!menu.hidden) setMenu(false); }, { passive: true });

  /* ---------- GitHub star count in the nav (cached for an hour; hidden if the request fails) ---------- */
  (async () => {
    const KEY = "apsoundly:stars", el = $("#stars");
    const show = (n) => { $("#stars-n").textContent = n >= 1000 ? (n / 1000).toFixed(1).replace(".0", "") + "k" : String(n); el.hidden = false; };
    try {
      const c = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (c && Date.now() - c.t < 36e5) return show(c.n);
      const r = await fetch("https://api.github.com/repos/apreezofficial/apsoundly");
      if (!r.ok) return;
      const n = (await r.json()).stargazers_count;
      if (typeof n !== "number") return;
      sessionStorage.setItem(KEY, JSON.stringify({ n, t: Date.now() }));
      show(n);
    } catch {}
  })();

  /* ---------- header mute + install copy ---------- */
  const muteBtn = $("#mute");
  const syncMute = () => {
    const on = !sounds.isMuted();
    muteBtn.setAttribute("aria-pressed", on); muteBtn.setAttribute("aria-label", on ? "Turn sounds off" : "Turn sounds on");
    $("#mute-on").hidden = !on; $("#mute-off").hidden = on;
  };
  muteBtn.addEventListener("click", () => { const m = sounds.toggleMuted(); if (!m) setTimeout(() => play("pop"), 30); });
  sounds.subscribe(syncMute); syncMute();

  $(".install").addEventListener("click", async (e) => {
    await copyText(e.currentTarget.dataset.copy);
    e.currentTarget.classList.add("done"); setTimeout(() => e.currentTarget.classList.remove("done"), 1400);
    play("confirm");
  });

  /* ---------- hero: try it ---------- */
  $$("[data-try]").forEach((b) => b.addEventListener("click", () => play(b.dataset.try)));

  /* ---------- the app window: no sound code, only attributes ---------- */
  const win = { count: 0, total: 0 };
  const money = (n) => `GH₵${n}`;
  const renderOrder = () => {
    $("#order-count").textContent = win.count ? `${win.count} item${win.count > 1 ? "s" : ""} in this order` : "Nothing added yet";
    $("#order-total").textContent = money(win.total);
    $("#pay").setAttribute("aria-disabled", !win.total);
  };
  $$("[data-add]").forEach((b) => b.addEventListener("click", () => { win.count++; win.total += +b.dataset.add; renderOrder(); }));
  $("#clear").addEventListener("click", () => { win.count = 0; win.total = 0; renderOrder(); });
  let toastTimer;
  const winToast = (text) => { const t = $("#toast"); $("#toast-text").textContent = text; t.hidden = true; void t.offsetWidth; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600); };
  $("#pay").addEventListener("click", () => {
    if (!win.total) { play("warning"); winToast("Add something first"); return; }
    play("cash"); setTimeout(() => play("success"), 380);
    winToast(`Payment received: ${money(win.total)}. Sent to the kitchen.`);
    win.count = 0; win.total = 0; renderOrder();
    const n = $("#bell-n"); n.textContent = +n.textContent + 1; n.hidden = false;
  });
  $("#bell").addEventListener("click", () => { $("#bell-n").hidden = true; $("#bell-n").textContent = "0"; });
  $$(".win-tabs [role=tab]").forEach((t) => t.addEventListener("click", () => $$(".win-tabs [role=tab]").forEach((x) => x.setAttribute("aria-selected", x === t))));
  let detachHover = null;
  $("#hover-toggle").addEventListener("click", (e) => {
    const on = e.currentTarget.getAttribute("aria-checked") !== "true";
    e.currentTarget.setAttribute("aria-checked", on);
    if (detachHover) { detachHover(); detachHover = null; }
    if (on) detachHover = sounds.attach($("#lab"), { click: false, hover: true });
    play(on ? "toggleOn" : "toggleOff");
  });
  renderOrder();

  /* ---------- feature 1: zero wiring (the Run button presses the buttons for you) ---------- */
  $("#run-wiring").addEventListener("click", () => {
    $$("#wiring-demo .d-btn").forEach((b, i) => {
      setTimeout(() => { b.classList.add("pressed"); play(b.dataset.sound); setTimeout(() => b.classList.remove("pressed"), 280); }, i * 700);
    });
  });

  /* ---------- feature 2: a sound you can see ---------- */
  const big = $("#wave-big"), pillsEl = $("#wave-pills");
  const PILLS = ["success", "error", "notify", "cash", "coin", "win", "scan", "lock"];
  PILLS.forEach((n) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = n; b.dataset.n = n; b.dataset.sound = "off"; b.setAttribute("aria-pressed", n === bigName);
    b.addEventListener("click", () => play(n));
    pillsEl.appendChild(b);
  });
  let bigPk = flat;
  async function bigShow(name, animate) {
    bigName = name;
    $$("button", pillsEl).forEach((b) => b.setAttribute("aria-pressed", b.dataset.n === name));
    $("#chip-play").textContent = `sounds.play("${name}")`;
    bigPk = await peaksFor(name);
    if (animate) sweep(big, bigPk, byName[name].duration * 1.15 + 0.1, "night"); else draw(big, bigPk, -1, "night");
  }
  $("#run-wave").addEventListener("click", () => play(bigName));

  /* ---------- feature 3: packs ---------- */
  const tilesEl = $("#pack-tiles");
  const tiles = new Map();
  PACK_ORDER.forEach((id) => {
    const p = PACKS[id];
    const b = document.createElement("button");
    b.type = "button"; b.className = "pack"; b.setAttribute("role", "radio"); b.dataset.pack = id; b.dataset.sound = "off";
    b.setAttribute("aria-checked", sounds.getPack() === id);
    b.innerHTML = `<b></b><canvas aria-hidden="true"></canvas><small></small>`;
    $("b", b).textContent = p.label; $("small", b).textContent = p.wave ? `${p.wave} wave` : "mixed waves";
    b.addEventListener("click", () => choosePack(id));
    tilesEl.appendChild(b);
    tiles.set(id, { el: b, canvas: $("canvas", b), pk: flat });
  });
  async function choosePack(id) {
    sounds.setPack(id);
    tiles.forEach((t, k) => t.el.setAttribute("aria-checked", k === id));
    $("#chip-pack").textContent = `sounds.setPack("${id}")`;
    await refreshWaves();
    play("success");
  }
  $("#run-pack").addEventListener("click", () => choosePack(PACK_ORDER[(PACK_ORDER.indexOf(sounds.getPack()) + 1) % PACK_ORDER.length]));
  $("#chip-pack").textContent = `sounds.setPack("${sounds.getPack()}")`;

  /* ---------- feature 4: design your own ---------- */
  const D = { type: "sine", f: 440, f2: 880, d: 250, g: 20 };
  const dCanvas = $("#wave-design");
  const spec = () => ({ f: D.f, ...(D.f2 !== D.f ? { f2: D.f2 } : {}), d: D.d / 1000, type: D.type, g: D.g / 100 });
  const defOf = () => ({ category: "games", label: "Custom", description: "Your custom sound.", duration: D.d / 1000, run: (e) => e.tone(spec()) });
  function designCode() {
    const s = spec();
    return `sounds.register("blip", {\n  run: (e) => e.tone({ f: ${s.f}${s.f2 ? `, f2: ${s.f2}` : ""}, d: ${s.d}, type: "${s.type}", g: ${s.g} }),\n});\nsounds.play("blip");`;
  }
  let dTimer, dPk = flat;
  function designUpdate() {
    $("#o-f").textContent = `${D.f} Hz`; $("#o-f2").textContent = `${D.f2} Hz`; $("#o-d").textContent = `${D.d} ms`; $("#o-g").textContent = `${D.g}%`;
    $("#d-code").textContent = designCode();
    clearTimeout(dTimer);
    dTimer = setTimeout(async () => { dPk = await renderDef(null, "custom", sounds.getPack(), D.d / 1000, defOf()); draw(dCanvas, dPk, -1, "night"); }, 90);
  }
  function designPlay() {
    if (sounds.isMuted()) { toast("Sounds are off. Use the speaker button.", true); return; }
    sounds.register("custom", defOf());
    sounds.unlock(); rawPlay("custom");
    ring("click"); toast("custom");
    sweep(dCanvas, dPk, D.d / 1000 * 1.2 + 0.1, "night");
  }
  [["#d-f", "f"], ["#d-f2", "f2"], ["#d-d", "d"], ["#d-g", "g"]].forEach(([sel, key]) => {
    const el = $(sel);
    el.addEventListener("input", () => { D[key] = +el.value; designUpdate(); });
    el.addEventListener("change", () => setTimeout(designPlay, 100));
  });
  $$("#d-wave button").forEach((b) => b.addEventListener("click", () => {
    $$("#d-wave button").forEach((x) => x.setAttribute("aria-checked", x === b));
    D.type = b.dataset.v; designUpdate(); setTimeout(designPlay, 120);
  }));
  $("#run-design").addEventListener("click", designPlay);
  $("#d-copy").addEventListener("click", async (e) => { await copyText(designCode()); flashDone(e.currentTarget, "Copied"); });
  designUpdate();

  /* ---------- the library list ---------- */
  const listEl = $("#list");
  let filter = "all", query = "";
  function rowPulse(name) {
    const r = rows.get(name);
    if (!r) return;
    r.el.classList.add("playing");
    sweep(r.canvas, r.pk, byName[name].duration * 1.15 + 0.1, "light");
    clearTimeout(r.t); r.t = setTimeout(() => r.el.classList.remove("playing"), byName[name].duration * 1150 + 100);
  }
  function buildList() {
    catalog.forEach((s) => {
      const li = document.createElement("li");
      li.className = "row"; li.dataset.name = s.name; li.dataset.sound = "off";
      li.innerHTML = `<button type="button" class="rplay" data-sound="off"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>
        <div class="rname"><b></b><span></span></div><canvas aria-hidden="true"></canvas><p class="rdesc"></p><span class="rtag"></span>
        <button type="button" class="rcopy" data-sound="off">copy</button>`;
      $("b", li).textContent = s.label; $(".rname span", li).textContent = s.name; $(".rdesc", li).textContent = s.description; $(".rtag", li).textContent = CATS[s.category];
      $(".rplay", li).setAttribute("aria-label", `Play ${s.label}`);
      const cp = $(".rcopy", li), code = `sounds.play("${s.name}")`;
      cp.setAttribute("aria-label", `Copy ${code}`);
      cp.addEventListener("click", async (e) => { e.stopPropagation(); await copyText(code); flashDone(cp, "copied"); });
      li.addEventListener("click", () => play(s.name));
      listEl.appendChild(li);
      rows.set(s.name, { el: li, canvas: $("canvas", li), pk: flat, t: 0 });
    });
  }
  function applyFilter() {
    let shown = 0;
    rows.forEach((r, name) => {
      const s = byName[name];
      const ok = (filter === "all" || s.category === filter) && (!query || `${s.name} ${s.label} ${s.description} ${s.category}`.toLowerCase().includes(query));
      r.el.hidden = !ok; if (ok) shown++;
    });
    $("#empty").hidden = shown > 0;
    rows.forEach((r) => !r.el.hidden && draw(r.canvas, r.pk, -1, "light"));
  }
  function buildFilters() {
    const wrap = $("#filters");
    const counts = catalog.reduce((a, s) => ((a[s.category] = (a[s.category] || 0) + 1), a), {});
    [["all", "All", catalog.length], ...Object.keys(CATS).filter((k) => counts[k]).map((k) => [k, CATS[k], counts[k]])].forEach(([id, label, n]) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", id === "all"); b.dataset.sound = "tap";
      b.innerHTML = `${label}<small>${n}</small>`;
      b.addEventListener("click", () => { filter = id; $$("button", wrap).forEach((x) => x.setAttribute("aria-selected", x === b)); applyFilter(); });
      wrap.appendChild(b);
    });
  }
  $("#search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); applyFilter(); });

  /* ---------- re-render every waveform (first load, and whenever the pack changes) ---------- */
  async function refreshWaves() {
    await Promise.all([
      ...catalog.map(async (s) => { const r = rows.get(s.name); r.pk = await peaksFor(s.name); if (!r.el.hidden) draw(r.canvas, r.pk, -1, "light"); }),
      ...PACK_ORDER.map(async (id) => { const t = tiles.get(id); t.pk = await peaksFor("success", id); draw(t.canvas, t.pk, -1, "light"); }),
    ]);
    bigPk = await peaksFor(bigName); draw(big, bigPk, -1, "night");
    dPk = await renderDef(null, "custom", sounds.getPack(), D.d / 1000, defOf()); draw(dCanvas, dPk, -1, "night");
  }

  /* ---------- install tabs, copy buttons ---------- */
  const ind = $("#tab-ind");
  const moveInd = () => { const t = $("#install-tabs [aria-selected=true]"); if (t) { ind.style.width = t.offsetWidth + "px"; ind.style.transform = `translateX(${t.offsetLeft}px)`; } };
  $$("#install-tabs [role=tab]").forEach((tab) => tab.addEventListener("click", () => {
    $$("#install-tabs [role=tab]").forEach((t) => t.setAttribute("aria-selected", t === tab));
    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
    moveInd();
  }));
  moveInd(); addEventListener("resize", moveInd);
  if (document.fonts) document.fonts.ready.then(moveInd);
  $$(".copy-text").forEach((b) => b.addEventListener("click", async () => { await copyText($("pre", b.closest(".codewin")).innerText); flashDone(b, "Copied"); }));

  /* ---------- go ---------- */
  buildFilters(); buildList();
  refreshWaves().then(() => { applyFilter(); bigShow("success", false); });
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => {
    rows.forEach((r) => !r.el.hidden && draw(r.canvas, r.pk, -1, "light"));
    tiles.forEach((t) => draw(t.canvas, t.pk, -1, "light"));
    draw(big, bigPk, -1, "night"); draw(dCanvas, dPk, -1, "night");
  }, 120); });
})();
