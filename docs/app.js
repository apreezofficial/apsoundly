/* apsoundly landing page. Uses the library itself for every sound, and to render the waveforms you see. */
(() => {
  const { createSounds, PACKS } = window.Apsoundly;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const sounds = createSounds({ storageKey: "apsoundly:site", volume: 0.6 });
  const CATS = { clicks: "Clicks", hover: "Hover", feedback: "Feedback", notifications: "Notifications", motion: "Motion", commerce: "Commerce", games: "Games", security: "Security" };
  const catalog = sounds.list();
  const byName = Object.fromEntries(catalog.map((s) => [s.name, s]));

  /* ---------- waveforms, rendered offline from the real sounds ---------- */
  const SR = 22050, BARS = 96;
  const peaks = new Map();
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  async function renderPeaks(name, pack) {
    const key = pack + ":" + name;
    if (peaks.has(key)) return peaks.get(key);
    const off = new OfflineAudioContext(1, Math.ceil(SR * (byName[name].duration * 1.7 + 0.5)), SR);
    createSounds({ context: off, persist: false, pack, throttleMs: 0, random: rng(7) }).play(name);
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
    peaks.set(key, out);
    return out;
  }
  const flat = new Float32Array(BARS).fill(0.08);

  function draw(canvas, pk, progress = -1, boost = 1) {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const g = canvas.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const n = pk.length, gap = Math.max(1.5, w / 260), bw = Math.max(1.5, (w - gap * (n - 1)) / n);
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#a78bfa"); grad.addColorStop(1, "#22d3ee");
    for (let i = 0; i < n; i++) {
      const played = progress >= 0 && i / n <= progress;
      const a = Math.max(0.05, pk[i] * boost) * h * 0.46, x = i * (bw + gap);
      g.fillStyle = played ? grad : progress >= 0 ? "rgba(255,255,255,.2)" : "rgba(167,139,250,.5)";
      g.beginPath();
      if (g.roundRect) g.roundRect(x, h / 2 - a, bw, a * 2, Math.min(bw / 2, 3)); else g.rect(x, h / 2 - a, bw, a * 2);
      g.fill();
    }
  }

  /* ---------- "now playing" toast ---------- */
  const nowEl = $("#now");
  let nowTimer;
  const toast = (text, muted) => {
    nowEl.textContent = text; nowEl.hidden = false; nowEl.classList.toggle("muted-note", !!muted);
    clearTimeout(nowTimer); nowTimer = setTimeout(() => (nowEl.hidden = true), 1500);
  };

  /* ---------- the hero scope ---------- */
  const scopeCanvas = $("#hero-canvas");
  const scope = { name: "success", pk: flat, start: -1e9, dur: 1 };
  let visible = true;
  function scopeFrame(t) {
    const age = (t - scope.start) / 1000;
    if (age < scope.dur) draw(scopeCanvas, scope.pk, age / scope.dur, 1);
    else if (reduced) draw(scopeCanvas, scope.pk, -1, 0.9);
    else {
      const pk = Float32Array.from(scope.pk, (v, i) => v * 0.55 + 0.06 + 0.07 * Math.sin(t / 520 + i * 0.4));
      draw(scopeCanvas, pk, -1, 1);
    }
    if (visible && !reduced) requestAnimationFrame(scopeFrame);
  }
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(scopeFrame); }).observe($(".hero"));

  const setScope = async (name) => {
    scope.name = name; $("#scope-name").textContent = name; $("#scope-pack").textContent = PACKS[sounds.getPack()].label;
    scope.pk = await renderPeaks(name, sounds.getPack());
    scope.dur = byName[name].duration * 1.15 + 0.1; scope.start = performance.now();
    if (reduced) requestAnimationFrame(scopeFrame);
  };

  /* ---------- every play, from anywhere on the page, lights up the UI ---------- */
  const rawPlay = sounds.play.bind(sounds);
  sounds.play = (name, opts) => {
    const ok = rawPlay(name, opts);
    if (ok && byName[name]) { setScope(name); pulseCard(name); toast(name); }
    return ok;
  };
  sounds.attach(document, { hover: false }); // dogfooding: the whole site clicks

  /* ---------- gallery ---------- */
  const grid = $("#grid");
  const cards = new Map();
  let filter = "all", query = "";

  function pulseCard(name) {
    const c = cards.get(name);
    if (!c || reduced) return;
    c.el.classList.add("playing");
    const dur = byName[name].duration * 1.15 + 0.1, start = performance.now();
    cancelAnimationFrame(c.raf);
    const tick = (t) => {
      const p = (t - start) / 1000 / dur;
      if (p >= 1) { c.el.classList.remove("playing"); draw(c.canvas, c.pk); return; }
      draw(c.canvas, c.pk, p); c.raf = requestAnimationFrame(tick);
    };
    c.raf = requestAnimationFrame(tick);
  }

  function play(name) {
    if (sounds.isMuted()) { toast("Sounds are off. Use the speaker button to turn them on.", true); return; }
    sounds.unlock();
    if (!sounds.play(name)) setTimeout(() => sounds.play(name), 60); // the very first press also unlocks audio
  }

  function buildGrid() {
    catalog.forEach((s) => {
      const el = document.createElement("article");
      el.className = "card"; el.dataset.name = s.name; el.dataset.cat = s.category; el.dataset.sound = "off";
      el.innerHTML = `
        <div class="card-top"><div><h3></h3><span class="name"></span></div>
          <button type="button" class="play" data-sound="off" aria-label=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button></div>
        <canvas aria-hidden="true"></canvas>
        <p class="desc"></p>
        <div class="card-foot"><span class="tag"></span><button type="button" class="snip" data-sound="off" aria-label=""></button></div>`;
      $("h3", el).textContent = s.label;
      $(".name", el).textContent = s.name;
      $(".desc", el).textContent = s.description;
      $(".tag", el).textContent = CATS[s.category];
      $(".play", el).setAttribute("aria-label", `Play ${s.label}`);
      const snip = $(".snip", el), code = `sounds.play("${s.name}")`;
      snip.textContent = "copy"; snip.setAttribute("aria-label", `Copy ${code}`); snip.dataset.copy = code;
      el.addEventListener("click", (e) => { if (e.target.closest(".snip")) return; play(s.name); });
      grid.appendChild(el);
      cards.set(s.name, { el, canvas: $("canvas", el), pk: flat, raf: 0 });
    });
  }
  function refreshWaves() {
    return Promise.all(catalog.map(async (s) => {
      const c = cards.get(s.name);
      c.pk = await renderPeaks(s.name, sounds.getPack());
      draw(c.canvas, c.pk);
    }));
  }
  function applyFilter() {
    let shown = 0;
    cards.forEach((c, name) => {
      const s = byName[name];
      const ok = (filter === "all" || s.category === filter) && (!query || (s.name + " " + s.label + " " + s.description + " " + s.category).toLowerCase().includes(query));
      c.el.hidden = !ok; if (ok) shown++;
    });
    $("#empty").hidden = shown > 0;
    cards.forEach((c, name) => { if (!c.el.hidden) draw(c.canvas, c.pk); });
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
  $("#count").textContent = catalog.length;

  /* ---------- packs ---------- */
  const packsGrid = $("#packs-grid");
  function buildPacks() {
    Object.entries(PACKS).forEach(([id, p]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "pack"; b.setAttribute("role", "radio"); b.dataset.pack = id; b.dataset.sound = "off";
      b.setAttribute("aria-checked", sounds.getPack() === id);
      b.innerHTML = `<h3><span></span><i class="tick"></i></h3><p></p><div class="specs"></div>`;
      $("h3 span", b).textContent = p.label; $("p", b).textContent = p.description;
      [`pitch x${p.pitch}`, `length x${p.decay}`, p.wave ? `${p.wave} wave` : "mixed waves"].forEach((t) => { const s = document.createElement("span"); s.textContent = t; $(".specs", b).appendChild(s); });
      b.addEventListener("click", async () => {
        sounds.setPack(id);
        $$(".pack", packsGrid).forEach((x) => x.setAttribute("aria-checked", x === b));
        await refreshWaves(); setScope(scope.name);
        if (!sounds.isMuted()) { sounds.unlock(); sounds.play("click"); sounds.play("success", { delay: 0.2 }); } else toast("Sounds are off. Turn them on to hear this pack.", true);
      });
      packsGrid.appendChild(b);
    });
  }

  /* ---------- header controls ---------- */
  const vol = $("#volume"), muteBtn = $("#mute");
  const syncControls = () => {
    vol.value = Math.round(sounds.getVolume() * 100);
    const on = !sounds.isMuted();
    muteBtn.setAttribute("aria-pressed", on); muteBtn.setAttribute("aria-label", on ? "Turn sounds off" : "Turn sounds on");
    $("#mute-on").hidden = !on; $("#mute-off").hidden = on;
  };
  vol.addEventListener("input", () => sounds.setVolume(vol.value / 100));
  vol.addEventListener("change", () => play("tick"));
  muteBtn.addEventListener("click", () => { const m = sounds.toggleMuted(); if (!m) setTimeout(() => play("pop"), 30); });
  sounds.subscribe(syncControls);
  syncControls();

  /* ---------- hero + copy helpers ---------- */
  const showcase = ["success", "notify", "cash", "coin", "win", "newOrder", "levelUp", "bell", "confirm"];
  let showIdx = 0;
  $("#play-hero").addEventListener("click", () => play(showcase[showIdx++ % showcase.length]));

  async function copy(text, btn, label) {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    const old = btn.textContent;
    btn.classList.add("done"); if (label) btn.textContent = "copied";
    setTimeout(() => { btn.classList.remove("done"); if (label) btn.textContent = old; }, 1400);
  }
  document.addEventListener("click", (e) => {
    const snip = e.target.closest("[data-copy]");
    if (snip) copy(snip.dataset.copy, snip.classList.contains("snip") ? snip : $(".copy", snip) || snip, snip.classList.contains("snip"));
    const ct = e.target.closest(".copy-text");
    if (ct) copy($("pre", ct.closest(".codebox")).innerText, ct, true);
  });
  $(".chip").addEventListener("click", (e) => { if (!e.target.closest(".copy")) copy($(".chip").dataset.copy, $(".chip .copy")); });

  /* ---------- install tabs ---------- */
  $$("#install-tabs [role=tab]").forEach((tab) => tab.addEventListener("click", () => {
    $$("#install-tabs [role=tab]").forEach((t) => t.setAttribute("aria-selected", t === tab));
    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
  }));

  /* ---------- playground: no sound code below except where the feedback depends on a result ---------- */
  const lab = $("#lab");
  let detachHover = null;
  $("#hover-toggle").addEventListener("click", (e) => {
    const on = e.currentTarget.getAttribute("aria-checked") !== "true";
    e.currentTarget.setAttribute("aria-checked", on);
    if (detachHover) { detachHover(); detachHover = null; }
    if (on) detachHover = sounds.attach(lab, { click: false, hover: true });
    play(on ? "toggleOn" : "toggleOff");
  });

  let qty = 1, inCart = 0;
  const cart = () => ($("#cart").textContent = inCart ? `Cart: ${inCart} x Jollof rice = GH₵${(inCart * 120).toFixed(2)}` : "Cart: empty");
  $("#qty-minus").addEventListener("click", () => { qty = Math.max(1, qty - 1); $("#qty").textContent = qty; });
  $("#qty-plus").addEventListener("click", () => { qty = Math.min(9, qty + 1); $("#qty").textContent = qty; });
  $("#add-cart").addEventListener("click", () => { inCart += qty; cart(); });
  $("#remove-cart").addEventListener("click", () => { inCart = 0; cart(); });
  $("#pay").addEventListener("click", () => { $("#cart").textContent = inCart ? `Paid GH₵${(inCart * 120).toFixed(2)}. Order sent to the kitchen.` : "Add something first."; if (inCart) inCart = 0; });

  $("#form").addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = /^\S+@\S+\.\S+$/.test($("#email").value.trim()), msg = $("#form-msg");
    msg.className = "hint " + (ok ? "ok" : "bad");
    msg.textContent = ok ? "Subscribed. That was the success sound." : "That email does not look right. That was the error sound.";
    play(ok ? "success" : "error");
  });
  $("#typing").addEventListener("keydown", (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length <= 12) play("typing"); });

  $$("[data-switch]").forEach((sw) => sw.addEventListener("click", () => {
    const on = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", on); play(on ? "toggleOn" : "toggleOff");
  }));
  $$(".tabs:not(.big) [role=tab]").forEach((t) => t.addEventListener("click", () => $$("[role=tab]", t.parentElement).forEach((x) => x.setAttribute("aria-selected", x === t))));
  $("#lock").addEventListener("click", (e) => {
    const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
    e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "Unlock" : "Lock"; play(on ? "lock" : "unlock");
  });
  const modal = $("#modal");
  $("#open-modal").addEventListener("click", () => { modal.hidden = false; $("#close-modal").focus(); });
  $("#close-modal").addEventListener("click", () => { modal.hidden = true; $("#open-modal").focus(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) { modal.hidden = true; play("close"); } });

  /* ---------- go ---------- */
  buildFilters(); buildGrid(); buildPacks(); cart();
  refreshWaves().then(() => { setScope("success"); requestAnimationFrame(scopeFrame); });
  addEventListener("resize", () => cards.forEach((c) => !c.el.hidden && draw(c.canvas, c.pk)));
  requestAnimationFrame(scopeFrame);
})();
