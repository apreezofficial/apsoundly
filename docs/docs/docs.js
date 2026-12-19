/* Docs page: builds the sound list from the library itself, wires the live buttons, search and the side menu. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { createSounds } = window.Apsoundly;
  const sounds = createSounds({ storageKey: "apsoundly:docs", volume: 0.6 });
  const CATS = { clicks: "Clicks", hover: "Hover", feedback: "Feedback", notifications: "Notifications", motion: "Motion", commerce: "Commerce", games: "Games", security: "Security" };
  const toast = (text, off) => {
    const n = $("#now"); n.textContent = text; n.hidden = false; n.classList.toggle("off", !!off);
    clearTimeout(n._t); n._t = setTimeout(() => (n.hidden = true), 1400);
  };
  const play = (name) => {
    if (sounds.isMuted()) return toast("Sounds are off. Use the speaker button.", true);
    sounds.unlock();
    if (sounds.play(name)) toast(name);
    else toast("Tap once more to unlock sound.", true);
  };
  sounds.attach(document, { hover: false });

  // the sound list, straight from the library
  const groups = {};
  sounds.list().forEach((s) => { (groups[s.category] ||= []).push(s); });
  $("#sound-groups").innerHTML = Object.keys(CATS).filter((c) => groups[c]).map((c) => `
    <div class="sound-group"><h3>${CATS[c]} <span style="opacity:.5;font-weight:500">(${groups[c].length})</span></h3>
      <div class="sound-list">${groups[c].map((s) => `
        <div class="sound-item" data-find="${s.name} ${s.label} ${s.description}">
          <div><b>${s.name}</b><small>${s.description}</small></div>
          <button class="sound-btn" type="button" data-play="${s.name}" data-sound="off" aria-label="Play ${s.name}">Play</button>
        </div>`).join("")}</div></div>`).join("");

  $$("[data-play]").forEach((b) => b.addEventListener("click", () => play(b.dataset.play)));
  $$("[data-try]").forEach((b) => b.addEventListener("click", () => play(b.dataset.try)));
  // pack previews: switch briefly, play, then go back to the player's own pack
  $$(".pack-try").forEach((b) => b.addEventListener("click", () => {
    const old = sounds.getPack();
    sounds.setPack(b.dataset.pack);
    play("success");
    setTimeout(() => sounds.setPack(old), 900);
  }));

  // copy buttons on every code block
  $$(".copy-text").forEach((b) => b.addEventListener("click", async () => {
    const text = b.closest(".codewin").querySelector("pre").innerText;
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    const old = b.textContent; b.textContent = "Copied"; setTimeout(() => (b.textContent = old), 1200);
  }));

  // find: filters the sound list
  const find = $("#find");
  find.addEventListener("input", () => {
    const q = find.value.trim().toLowerCase();
    $$(".sound-item").forEach((el) => el.classList.toggle("hidden", !!q && !el.dataset.find.toLowerCase().includes(q)));
  });

  // side menu: highlight the section in view
  const links = $$("#toc a");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-30% 0px -60% 0px" });
  links.map((a) => $(a.getAttribute("href"))).filter(Boolean).forEach((s) => io.observe(s));

  // mute button, same as the landing page
  const muteBtn = $("#mute");
  const syncMute = () => {
    const on = !sounds.isMuted();
    muteBtn.setAttribute("aria-pressed", on); muteBtn.setAttribute("aria-label", on ? "Turn sounds off" : "Turn sounds on");
    $("#mute-on").hidden = !on; $("#mute-off").hidden = on;
  };
  muteBtn.addEventListener("click", () => { if (!sounds.toggleMuted()) play("pop"); });
  sounds.subscribe(syncMute); syncMute();
})();
