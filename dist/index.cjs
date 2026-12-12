'use strict';

// src/catalog.ts
var def = (category, label, description, duration, run) => ({ category, label, description, duration, run });
var arp = (e, notes, step, d, g, type = "triangle") => notes.forEach((f, i) => e.tone({ f, t: i * step, d, type, g }));
var SOUNDS = {
  // ---- clicks ----
  click: def("clicks", "Click", "A short, dry button press. The default for every button.", 0.06, (e) => e.tone({ f: 900, f2: 560, d: 0.05, type: "square", g: 0.05 })),
  tick: def("clicks", "Tick", "A light, high tick. Good for steppers and list selection.", 0.04, (e) => e.tone({ f: 1200, f2: 900, d: 0.03, type: "triangle", g: 0.08 })),
  tap: def("clicks", "Tap", "A soft, rounded tap that feels at home on touch screens.", 0.06, (e) => e.tone({ f: 700, f2: 420, d: 0.045, type: "triangle", g: 0.11 })),
  pop: def("clicks", "Pop", "A bubbly pop. Friendly confirmation for small actions.", 0.1, (e) => e.tone({ f: 420, f2: 760, d: 0.09, g: 0.18 })),
  toggle: def("clicks", "Toggle", "Two quick blips for a switch that changes state.", 0.12, (e) => {
    e.tone({ f: 700, d: 0.04, type: "square", g: 0.05 });
    e.tone({ f: 1e3, t: 0.05, d: 0.05, type: "square", g: 0.05 });
  }),
  toggleOn: def("clicks", "Toggle on", "Rising blip pair: something was switched on.", 0.15, (e) => {
    e.tone({ f: 520, d: 0.05, type: "square", g: 0.05 });
    e.tone({ f: 780, t: 0.05, d: 0.07, type: "square", g: 0.06 });
  }),
  toggleOff: def("clicks", "Toggle off", "Falling blip pair: something was switched off.", 0.15, (e) => {
    e.tone({ f: 780, d: 0.05, type: "square", g: 0.05 });
    e.tone({ f: 520, t: 0.05, d: 0.07, type: "square", g: 0.06 });
  }),
  typing: def("clicks", "Typing", "A keystroke with natural variation. Different every time.", 0.06, (e) => {
    e.noise({ from: 2600, d: 0.035, g: 0.12, q: 2 });
    e.tone({ f: 180 * (0.9 + e.rand() * 0.3), d: 0.03, type: "triangle", g: 0.06 });
  }),
  spinTick: def("clicks", "Spin tick", "A fast mechanical tick for wheels and counters.", 0.04, (e) => e.tone({ f: 1500, f2: 1100, d: 0.025, type: "square", g: 0.05 })),
  // ---- hover ----
  hover: def("hover", "Hover", "A barely-there tick when the pointer enters a control.", 0.04, (e) => e.tone({ f: 1700, f2: 2e3, d: 0.03, g: 0.035 })),
  // ---- feedback ----
  success: def("feedback", "Success", "A bright four-note rise. The job is done.", 0.6, (e) => arp(e, [523.25, 659.25, 783.99, 1046.5], 0.085, 0.28, 0.2)),
  error: def("feedback", "Error", "Two low buzzes. Something went wrong.", 0.45, (e) => {
    e.tone({ f: 190, f2: 150, d: 0.16, type: "sawtooth", g: 0.12 });
    e.tone({ f: 170, f2: 120, t: 0.2, d: 0.22, type: "sawtooth", g: 0.12 });
  }),
  warning: def("feedback", "Warning", "Two even beeps then a lower one. Pay attention.", 0.45, (e) => {
    e.tone({ f: 740, d: 0.1, type: "triangle", g: 0.15 });
    e.tone({ f: 740, t: 0.14, d: 0.1, type: "triangle", g: 0.15 });
    e.tone({ f: 587, t: 0.28, d: 0.16, type: "triangle", g: 0.15 });
  }),
  info: def("feedback", "Info", "A gentle two-note nudge for neutral messages.", 0.3, (e) => {
    e.tone({ f: 784, d: 0.12, type: "triangle", g: 0.14 });
    e.tone({ f: 1175, t: 0.09, d: 0.18, g: 0.12 });
  }),
  confirm: def("feedback", "Confirm", "A quick rising pair. Saved, sent, done.", 0.3, (e) => {
    e.tone({ f: 659, d: 0.1, type: "triangle", g: 0.16 });
    e.tone({ f: 988, t: 0.08, d: 0.2, type: "triangle", g: 0.16 });
  }),
  // ---- notifications ----
  notify: def("notifications", "Notify", "A pleasant two-bell chime for any new notification.", 1, (e) => {
    e.bell(1174.66, 0, 0.8, 0.14);
    e.bell(1568, 0.12, 0.9, 0.14);
  }),
  message: def("notifications", "Message sent", "An upward whoop, like a message leaving.", 0.25, (e) => {
    e.tone({ f: 500, f2: 1100, d: 0.12, g: 0.14 });
    e.tone({ f: 1100, t: 0.08, d: 0.1, type: "triangle", g: 0.08 });
  }),
  received: def("notifications", "Message received", "Two soft notes, falling. A reply arrived.", 0.3, (e) => {
    e.tone({ f: 784, d: 0.1, type: "triangle", g: 0.13 });
    e.tone({ f: 659, t: 0.09, d: 0.16, g: 0.12 });
  }),
  bell: def("notifications", "Bell", "A service bell, struck twice. Order up.", 1.6, (e) => {
    e.bell(880, 0, 1.4, 0.2);
    e.bell(880, 0.45, 1.2, 0.14);
  }),
  newOrder: def("notifications", "New order", "A two-note bell that is hard to miss.", 1.3, (e) => {
    e.bell(987.77, 0, 0.9, 0.16);
    e.bell(739.99, 0.22, 1.1, 0.16);
  }),
  delivery: def("notifications", "Delivery", "Two horn beeps and an arrival ding.", 1.6, (e) => {
    e.tone({ f: 520, d: 0.13, type: "square", g: 0.07 });
    e.tone({ f: 520, t: 0.2, d: 0.13, type: "square", g: 0.07 });
    e.bell(1318.5, 0.5, 1, 0.16);
  }),
  // ---- motion ----
  whoosh: def("motion", "Whoosh", "A rising rush of air for big transitions.", 0.3, (e) => e.noise({ from: 300, to: 3200, d: 0.28, g: 0.28 })),
  open: def("motion", "Open", "Rising air and tone. A panel, modal or drawer opens.", 0.25, (e) => {
    e.noise({ from: 400, to: 2600, d: 0.18, g: 0.16 });
    e.tone({ f: 440, f2: 880, d: 0.12, g: 0.1 });
  }),
  close: def("motion", "Close", "Falling air and tone. The panel closes.", 0.25, (e) => {
    e.noise({ from: 2600, to: 400, d: 0.18, g: 0.16 });
    e.tone({ f: 880, f2: 440, d: 0.12, g: 0.1 });
  }),
  swipe: def("motion", "Swipe", "A short bright swish for swipes and dismissals.", 0.15, (e) => e.noise({ from: 1200, to: 5e3, d: 0.12, g: 0.14, q: 0.8 })),
  drop: def("motion", "Drop", "A low thud. Something landed in place.", 0.2, (e) => {
    e.tone({ f: 320, f2: 90, d: 0.16, g: 0.25 });
    e.noise({ from: 200, d: 0.05, g: 0.08 });
  }),
  // ---- commerce ----
  add: def("commerce", "Add", "A rising double pop. Added to the cart.", 0.2, (e) => {
    e.tone({ f: 520, f2: 880, d: 0.1, g: 0.2 });
    e.tone({ f: 1040, t: 0.07, d: 0.12, type: "triangle", g: 0.12 });
  }),
  remove: def("commerce", "Remove", "A falling blip. Taken away.", 0.15, (e) => e.tone({ f: 440, f2: 200, d: 0.12, type: "triangle", g: 0.16 })),
  cash: def("commerce", "Cash register", "A drawer snap and two bright rings. Cha-ching.", 1.1, (e) => {
    e.noise({ from: 4e3, d: 0.04, g: 0.22, q: 3 });
    e.bell(2093, 0.06, 0.9, 0.15);
    e.bell(3136, 0.18, 1.1, 0.13);
  }),
  coin: def("commerce", "Coin", "A two-note arcade coin. Points, rewards, credits.", 0.5, (e) => {
    e.tone({ f: 988, d: 0.07, type: "square", g: 0.07 });
    e.tone({ f: 1319, t: 0.07, d: 0.38, type: "square", g: 0.07 });
  }),
  scan: def("commerce", "Barcode scan", "The sharp single beep of a scanner reading a code.", 0.12, (e) => e.tone({ f: 2600, d: 0.1, type: "square", g: 0.09 })),
  // ---- games ----
  win: def("games", "Win", "A five-note fanfare with a shimmer on top.", 1.4, (e) => {
    arp(e, [523.25, 659.25, 783.99, 1046.5, 1318.5], 0.09, 0.32, 0.2);
    e.bell(1567.98, 0.5, 1, 0.12);
  }),
  lose: def("games", "Lose", "Four notes stepping down. Better luck next time.", 0.9, (e) => arp(e, [392, 349.23, 311.13, 261.63], 0.14, 0.24, 0.16)),
  levelUp: def("games", "Level up", "A fast six-note climb ending in a bell.", 1.3, (e) => {
    arp(e, [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], 0.06, 0.22, 0.17);
    e.bell(2093, 0.4, 0.9, 0.1);
  }),
  countdown: def("games", "Countdown", "A crisp beep for each second counted down.", 0.08, (e) => e.tone({ f: 880, d: 0.07, type: "square", g: 0.07 })),
  // ---- security ----
  lock: def("security", "Lock", "A falling click and a dull clunk. Locked.", 0.18, (e) => {
    e.tone({ f: 330, f2: 220, d: 0.06, type: "triangle", g: 0.12 });
    e.tone({ f: 180, t: 0.07, d: 0.08, type: "square", g: 0.08 });
  }),
  unlock: def("security", "Unlock", "A rising click and a bright note. Unlocked.", 0.2, (e) => {
    e.tone({ f: 220, f2: 330, d: 0.06, type: "triangle", g: 0.12 });
    e.tone({ f: 660, t: 0.07, d: 0.1, type: "triangle", g: 0.1 });
  })
};

// src/dom.ts
var DEFAULT_SELECTOR = 'button, a[href], summary, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], label, select, input[type="checkbox"], input[type="radio"]';
var disabled = (el) => el.disabled === true || el.getAttribute("aria-disabled") === "true";
function attachDom(s, root, o = {}) {
  const selector = o.selector ?? DEFAULT_SELECTOR;
  const clickName = typeof o.click === "string" ? o.click : "click";
  const hoverName = typeof o.hover === "string" ? o.hover : "hover";
  const clicks = o.click !== false;
  const hovers = !!o.hover;
  const keys = o.keyboard !== false;
  let hovered = null;
  const control = (t) => t instanceof Element ? t.closest(selector) : null;
  const pick = (el, attr, fallback) => {
    const tagged = (attr === "sound" ? el.closest("[data-sound]")?.dataset.sound : el.closest("[data-sound-hover]")?.dataset.soundHover) ?? "";
    if (tagged === "off") return null;
    return tagged && s.has(tagged) ? tagged : fallback;
  };
  const onDown = (e) => {
    s.unlock();
    if (!clicks) return;
    const el = control(e.target);
    if (!el || disabled(el)) return;
    const name = pick(el, "sound", clickName);
    if (name) s.play(name);
  };
  const onKey = (e) => {
    const k = e;
    s.unlock();
    if (!clicks || !keys || k.repeat || k.key !== "Enter" && k.key !== " ") return;
    const el = control(k.target);
    if (!el || disabled(el)) return;
    const name = pick(el, "sound", clickName);
    if (name) s.play(name);
  };
  const onOver = (e) => {
    if (!hovers) return;
    const type = e.pointerType;
    if (type && type !== "mouse") return;
    const el = control(e.target);
    if (!el || el === hovered || disabled(el)) return;
    hovered = el;
    const name = pick(el, "soundHover", hoverName);
    if (name) s.play(name);
  };
  const onOut = (e) => {
    if (hovered && !hovered.contains(e.relatedTarget)) hovered = null;
  };
  root.addEventListener("pointerdown", onDown, true);
  root.addEventListener("keydown", onKey, true);
  root.addEventListener("pointerover", onOver, true);
  root.addEventListener("pointerout", onOut, true);
  return () => {
    root.removeEventListener("pointerdown", onDown, true);
    root.removeEventListener("keydown", onKey, true);
    root.removeEventListener("pointerover", onOver, true);
    root.removeEventListener("pointerout", onOut, true);
  };
}

// src/packs.ts
var PACKS = {
  classic: { label: "Classic", description: "The original set: bright, friendly and a little retro.", pitch: 1, decay: 1, gain: 1 },
  soft: { label: "Soft", description: "Rounded sine tones with a gentle fade-in. Easy on the ears for all-day apps.", pitch: 0.92, decay: 1.25, gain: 0.8, wave: "sine", attack: 0.02 },
  crisp: { label: "Crisp", description: "Higher, shorter and sharper. Snappy dashboards and tools.", pitch: 1.18, decay: 0.75, gain: 1, wave: "triangle" },
  retro: { label: "Retro", description: "Pure square waves. Arcade and 8-bit flavour.", pitch: 1, decay: 0.8, gain: 0.7, wave: "square" },
  glass: { label: "Glass", description: "High, airy sines that ring a little longer.", pitch: 1.5, decay: 1.6, gain: 0.7, wave: "sine" },
  wood: { label: "Wood", description: "Low, short and warm. Feels like tapping a desk.", pitch: 0.62, decay: 0.6, gain: 1.1, wave: "triangle" }
};

// src/engine.ts
var clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
var nowMs = () => typeof performance !== "undefined" ? performance.now() : Date.now();
function createSounds(options = {}) {
  const storageKey = options.storageKey ?? "apsoundly";
  const persist = options.persist ?? true;
  const throttle = options.throttleMs ?? 35;
  const rand = options.random ?? Math.random;
  const custom = /* @__PURE__ */ new Map();
  const listeners = /* @__PURE__ */ new Set();
  const last = /* @__PURE__ */ new Map();
  let volume = clamp(options.volume ?? 0.55);
  let muted = options.muted ?? false;
  let pack = options.pack ?? "classic";
  let hydrated = false;
  let ctx = options.context ?? null;
  let owned = !options.context;
  let master = null;
  let masterFor = null;
  let unlocked = !!options.context;
  let primed = null;
  const emit = () => listeners.forEach((l) => l());
  const save = () => {
    if (!persist || typeof window === "undefined" || typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ muted, volume, pack }));
    } catch {
    }
  };
  const hydrate = () => {
    if (hydrated) return;
    hydrated = true;
    if (!persist || typeof window === "undefined" || typeof localStorage === "undefined") return;
    try {
      const s = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (!s || typeof s !== "object") return;
      if (options.muted === void 0 && typeof s.muted === "boolean") muted = s.muted;
      if (options.volume === void 0 && typeof s.volume === "number") volume = clamp(s.volume);
      if (options.pack === void 0 && typeof s.pack === "string" && s.pack in PACKS) pack = s.pack;
    } catch {
    }
  };
  let keepAlive = null;
  const silentSwitchFix = () => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    try {
      const as = navigator.audioSession;
      if (as) as.type = "playback";
    } catch {
    }
    if (keepAlive || typeof Audio === "undefined") return;
    try {
      const a = new Audio("data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==");
      a.loop = true;
      a.volume = 0.01;
      a.setAttribute("playsinline", "");
      a.preload = "auto";
      keepAlive = a;
      const r = a.play();
      if (r && typeof r.catch === "function") r.catch(() => {
        keepAlive = null;
      });
    } catch {
      keepAlive = null;
    }
  };
  const audio = () => {
    if (ctx) return ctx;
    if (typeof window === "undefined") return null;
    const C = window.AudioContext ?? window.webkitAudioContext;
    if (!C) return null;
    try {
      ctx = new C();
      owned = true;
    } catch {
      return null;
    }
    return ctx;
  };
  const output = (c) => {
    if (!master || masterFor !== c) {
      master = c.createGain();
      master.gain.value = volume;
      const comp = c.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(c.destination);
      masterFor = c;
    }
    return master;
  };
  const env = (c, out, t0, fx) => {
    const tone = ({ f, f2, t = 0, d = 0.1, type = "sine", g = 0.2 }) => {
      const o = c.createOscillator(), e = c.createGain(), s = t0 + t, dur = d * fx.decay, peak = Math.max(2e-4, g * fx.gain);
      o.type = fx.wave ?? type;
      o.frequency.setValueAtTime(f * fx.pitch, s);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2 * fx.pitch, s + dur);
      e.gain.setValueAtTime(1e-4, s);
      e.gain.exponentialRampToValueAtTime(peak, s + Math.min(fx.attack ?? 8e-3, dur / 2));
      e.gain.exponentialRampToValueAtTime(1e-4, s + dur);
      o.connect(e);
      e.connect(out);
      o.start(s);
      o.stop(s + dur + 0.05);
    };
    const noise = ({ t = 0, d = 0.1, from, to, g = 0.2, q = 1 }) => {
      const s = t0 + t, dur = d * fx.decay, len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (rand() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), filt = c.createBiquadFilter(), e = c.createGain();
      src.buffer = buf;
      filt.type = "bandpass";
      filt.Q.value = q;
      filt.frequency.setValueAtTime(from * fx.pitch, s);
      if (to) filt.frequency.exponentialRampToValueAtTime(to * fx.pitch, s + dur);
      e.gain.setValueAtTime(Math.max(2e-4, g * fx.gain), s);
      e.gain.exponentialRampToValueAtTime(1e-4, s + dur);
      src.connect(filt);
      filt.connect(e);
      e.connect(out);
      src.start(s);
    };
    const bell = (f, t = 0, d = 1.1, g = 0.18) => [[1, 1], [2.76, 0.5], [5.4, 0.25]].forEach(([m, k]) => tone({ f: f * m, t, d: d / m ** 0.3, g: g * k }));
    return { c, out, t: t0, fx, rand, tone, noise, bell };
  };
  const find = (name) => custom.get(name) ?? SOUNDS[name];
  const self = {
    play(name, o = {}) {
      hydrate();
      if (muted) return false;
      const sound = find(name);
      if (!sound) return false;
      const c = audio();
      if (!c) return false;
      const state = c.state;
      if (state === "closed") return false;
      const resumable = state === "suspended" || state === "interrupted";
      if (state !== "running" && !(unlocked && resumable)) return false;
      if (resumable && "resume" in c) void c.resume().catch(() => {
      });
      const t = nowMs();
      if (t - (last.get(name) ?? -Infinity) < throttle) return false;
      last.set(name, t);
      const base = PACKS[pack];
      const fx = { ...base, pitch: base.pitch * (o.pitch ?? 1), gain: base.gain * clamp(o.volume ?? 1) };
      try {
        sound.run(env(c, output(c), c.currentTime + Math.max(0, o.delay ?? 0), fx));
      } catch {
        return false;
      }
      return true;
    },
    unlock() {
      unlocked = true;
      const c = audio();
      if (!c) return;
      const state = c.state;
      if ("resume" in c && (state === "suspended" || state === "interrupted")) void c.resume().catch(() => {
      });
      if (primed !== c && owned) {
        primed = c;
        try {
          const src = c.createBufferSource();
          src.buffer = c.createBuffer(1, 1, 22050);
          src.connect(c.destination);
          src.start(0);
        } catch {
        }
        silentSwitchFix();
      }
    },
    status() {
      hydrate();
      const has = typeof window !== "undefined" && !!(window.AudioContext ?? window.webkitAudioContext);
      return { supported: has || !!ctx, state: ctx ? ctx.state : "none", unlocked, muted, volume, pack };
    },
    mute() {
      hydrate();
      if (!muted) {
        muted = true;
        save();
        emit();
      }
    },
    unmute() {
      hydrate();
      if (muted) {
        muted = false;
        save();
        emit();
      }
    },
    toggleMuted() {
      hydrate();
      muted = !muted;
      save();
      emit();
      return muted;
    },
    isMuted() {
      hydrate();
      return muted;
    },
    setVolume(v) {
      hydrate();
      volume = clamp(v);
      if (master) master.gain.value = volume;
      save();
      emit();
    },
    getVolume() {
      hydrate();
      return volume;
    },
    setPack(name) {
      if (!(name in PACKS)) throw new TypeError(`apsoundly: unknown pack "${name}". Use one of: ${Object.keys(PACKS).join(", ")}`);
      hydrate();
      pack = name;
      save();
      emit();
    },
    getPack() {
      hydrate();
      return pack;
    },
    subscribe(l) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    has: (name) => !!find(name),
    list() {
      const rows = [];
      for (const [name, d] of [...Object.entries(SOUNDS), ...custom]) rows.push({ name, category: d.category, label: d.label, description: d.description, duration: d.duration });
      return rows;
    },
    register(name, d) {
      custom.set(name, { category: d.category ?? "clicks", label: d.label ?? name, description: d.description ?? "A custom sound.", duration: d.duration ?? 0.3, run: d.run });
    },
    speak(text, o = {}) {
      hydrate();
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return false;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = o.rate ?? 0.95;
      u.pitch = o.pitch ?? 1;
      u.volume = clamp(o.volume ?? 1);
      if (o.lang) u.lang = o.lang;
      window.speechSynthesis.speak(u);
      return true;
    },
    attach(root, o) {
      const target = root ?? (typeof document !== "undefined" ? document : null);
      if (!target) return () => {
      };
      return attachDom(self, target, o);
    },
    destroy() {
      if (ctx && owned && "close" in ctx) void ctx.close().catch(() => {
      });
      if (owned) {
        ctx = null;
        master = null;
        masterFor = null;
        unlocked = false;
        primed = null;
        if (keepAlive) {
          try {
            keepAlive.pause();
          } catch {
          }
          keepAlive = null;
        }
      }
      last.clear();
    }
  };
  return self;
}

// src/index.ts
var sounds = createSounds();

exports.DEFAULT_SELECTOR = DEFAULT_SELECTOR;
exports.PACKS = PACKS;
exports.SOUNDS = SOUNDS;
exports.attachDom = attachDom;
exports.createSounds = createSounds;
exports.sounds = sounds;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map