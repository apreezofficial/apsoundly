import { SOUNDS, type Category, type Env, type Fx, type NoiseSpec, type SoundDef, type SoundName, type ToneSpec } from "./catalog";
import { attachDom, type AttachOptions } from "./dom";
import { PACKS, type PackName } from "./packs";

export interface SoundsOptions {
  /** Master volume 0..1. Default 0.55. */
  volume?: number;
  /** Start muted. */
  muted?: boolean;
  /** Starting sound pack. Default "classic". */
  pack?: PackName;
  /** Remember mute, volume and pack in localStorage. Default true. */
  persist?: boolean;
  /** localStorage key. Default "apsoundly". */
  storageKey?: string;
  /** Ignore the same sound if it is triggered again within this many ms. Default 35. */
  throttleMs?: number;
  /** Bring your own AudioContext (or OfflineAudioContext, to render sounds to a buffer). */
  context?: BaseAudioContext;
  /** Random source, for deterministic tests. */
  random?: () => number;
}

export interface PlayOptions {
  /** Loudness for this play only, 0..1 (multiplies the master volume). */
  volume?: number;
  /** Pitch multiplier for this play only. */
  pitch?: number;
  /** Delay in seconds. */
  delay?: number;
}

export interface SoundInfo {
  name: string;
  category: Category;
  label: string;
  description: string;
  duration: number;
}

export interface SoundsStatus {
  /** Whether this browser has Web Audio at all. */
  supported: boolean;
  /** The audio context's state: "running" means sounds can play. "none" means it has not been created yet (nothing has been pressed). */
  state: "none" | "running" | "suspended" | "interrupted" | "closed";
  /** True once a tap, click or key press has allowed audio. */
  unlocked: boolean;
  muted: boolean;
  volume: number;
  pack: PackName;
}

export interface SpeakOptions { rate?: number; pitch?: number; lang?: string; volume?: number }

export interface Sounds {
  /** Play a sound. Returns false if it was skipped (muted, unknown, throttled, or the browser has not allowed audio yet). */
  play(name: SoundName | (string & {}), options?: PlayOptions): boolean;
  /** Call from a click or key press so the browser allows audio. `attach()` does this for you. */
  unlock(): void;
  /** Why might sound not be playing? Reports the audio state, mute, volume and pack. */
  status(): SoundsStatus;
  mute(): void;
  unmute(): void;
  toggleMuted(): boolean;
  isMuted(): boolean;
  setVolume(v: number): void;
  getVolume(): number;
  setPack(name: PackName): void;
  getPack(): PackName;
  /** Be told when mute, volume or pack change. Returns an unsubscribe function. Works with React's useSyncExternalStore. */
  subscribe(listener: () => void): () => void;
  has(name: string): boolean;
  /** Every sound with its category and description. */
  list(): SoundInfo[];
  /** Add your own sound, built from the same tone, bell and noise helpers. */
  register(name: string, def: { run: (e: Env) => void; category?: Category; label?: string; description?: string; duration?: number }): void;
  /** Read text aloud with the browser's voice. Respects mute. */
  speak(text: string, options?: SpeakOptions): boolean;
  /** Give every button and link a click sound automatically (and hover sounds if you ask). Returns a detach function. */
  attach(root?: Document | HTMLElement, options?: AttachOptions): () => void;
  /** Stop everything and release the audio context. A later play() starts a fresh one. */
  destroy(): void;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/**
 * Create a sound player. It is safe on the server (nothing touches the browser until you play),
 * and the audio context is only created on first use.
 */
export function createSounds(options: SoundsOptions = {}): Sounds {
  const storageKey = options.storageKey ?? "apsoundly";
  const persist = options.persist ?? true;
  const throttle = options.throttleMs ?? 35;
  const rand = options.random ?? Math.random;
  const custom = new Map<string, SoundDef>();
  const listeners = new Set<() => void>();
  const last = new Map<string, number>();

  let volume = clamp(options.volume ?? 0.55);
  let muted = options.muted ?? false;
  let pack: PackName = options.pack ?? "classic";
  let hydrated = false;
  let ctx: BaseAudioContext | null = options.context ?? null;
  let owned = !options.context;
  let master: GainNode | null = null;
  let masterFor: BaseAudioContext | null = null;
  let unlocked = !!options.context; // a context you pass in is yours to drive (an offline context renders on demand)
  let primed: BaseAudioContext | null = null; // the context we already started a silent sound on

  const emit = () => listeners.forEach((l) => l());
  const save = () => {
    if (!persist || typeof window === "undefined" || typeof localStorage === "undefined") return;
    try { localStorage.setItem(storageKey, JSON.stringify({ muted, volume, pack })); } catch { /* storage blocked */ }
  };
  // Saved settings load on first use, so creating a player never touches the browser.
  const hydrate = () => {
    if (hydrated) return;
    hydrated = true;
    if (!persist || typeof window === "undefined" || typeof localStorage === "undefined") return;
    try {
      const s = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (!s || typeof s !== "object") return;
      if (options.muted === undefined && typeof s.muted === "boolean") muted = s.muted;
      if (options.volume === undefined && typeof s.volume === "number") volume = clamp(s.volume);
      if (options.pack === undefined && typeof s.pack === "string" && s.pack in PACKS) pack = s.pack as PackName;
    } catch { /* corrupt value: ignore */ }
  };

  // iPhones mute Web Audio when the ringer switch is on silent. Playing a silent <audio> element (and asking for the "playback" audio session)
  // moves the page onto the media channel, so sounds are heard like music is. Must start inside a tap.
  let keepAlive: HTMLAudioElement | null = null;
  const silentSwitchFix = () => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    try { const as = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (as) as.type = "playback"; } catch { /* unsupported */ }
    if (keepAlive || typeof Audio === "undefined") return;
    try {
      const a = new Audio("data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==");
      a.loop = true; a.volume = 0.01; a.setAttribute("playsinline", ""); a.preload = "auto";
      keepAlive = a;
      const r = a.play() as Promise<void> | undefined;
      if (r && typeof r.catch === "function") r.catch(() => { keepAlive = null; });
    } catch { keepAlive = null; }
  };

  const audio = (): BaseAudioContext | null => {
    if (ctx) return ctx;
    if (typeof window === "undefined") return null;
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); owned = true; } catch { return null; }
    return ctx;
  };
  const output = (c: BaseAudioContext): AudioNode => {
    if (!master || masterFor !== c) {
      master = c.createGain();
      master.gain.value = volume;
      const comp = c.createDynamicsCompressor(); // keeps stacked sounds from clipping
      master.connect(comp);
      comp.connect(c.destination);
      masterFor = c;
    }
    return master;
  };

  const env = (c: BaseAudioContext, out: AudioNode, t0: number, fx: Fx): Env => {
    const tone = ({ f, f2, t = 0, d = 0.1, type = "sine", g = 0.2 }: ToneSpec) => {
      const o = c.createOscillator(), e = c.createGain(), s = t0 + t, dur = d * fx.decay, peak = Math.max(0.0002, g * fx.gain);
      o.type = fx.wave ?? type;
      o.frequency.setValueAtTime(f * fx.pitch, s);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2 * fx.pitch, s + dur);
      e.gain.setValueAtTime(0.0001, s);
      e.gain.exponentialRampToValueAtTime(peak, s + Math.min(fx.attack ?? 0.008, dur / 2));
      e.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(e);
      e.connect(out);
      o.start(s);
      o.stop(s + dur + 0.05);
    };
    const noise = ({ t = 0, d = 0.1, from, to, g = 0.2, q = 1 }: NoiseSpec) => {
      const s = t0 + t, dur = d * fx.decay, len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (rand() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), filt = c.createBiquadFilter(), e = c.createGain();
      src.buffer = buf;
      filt.type = "bandpass";
      filt.Q.value = q;
      filt.frequency.setValueAtTime(from * fx.pitch, s);
      if (to) filt.frequency.exponentialRampToValueAtTime(to * fx.pitch, s + dur);
      e.gain.setValueAtTime(Math.max(0.0002, g * fx.gain), s);
      e.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      src.connect(filt);
      filt.connect(e);
      e.connect(out);
      src.start(s);
    };
    const bell = (f: number, t = 0, d = 1.1, g = 0.18) =>
      ([[1, 1], [2.76, 0.5], [5.4, 0.25]] as const).forEach(([m, k]) => tone({ f: f * m, t, d: d / m ** 0.3, g: g * k }));
    return { c, out, t: t0, fx, rand, tone, noise, bell };
  };

  const find = (name: string): SoundDef | undefined => custom.get(name) ?? (SOUNDS as Record<string, SoundDef>)[name];

  const self: Sounds = {
    play(name, o = {}) {
      hydrate();
      if (muted) return false;
      const sound = find(name);
      if (!sound) return false;
      const c = audio();
      if (!c) return false;
      const state = (c as AudioContext).state as string;
      if (state === "closed") return false;
      // Safari reports "interrupted" (a phone call, the tab was backgrounded) and recovers like "suspended".
      const resumable = state === "suspended" || state === "interrupted";
      // Before the first tap or key press the browser keeps audio locked; playing then would queue sounds and release them all at once.
      if (state !== "running" && !(unlocked && resumable)) return false;
      if (resumable && "resume" in c) void (c as AudioContext).resume().catch(() => {});
      const t = nowMs();
      if (t - (last.get(name) ?? -Infinity) < throttle) return false;
      last.set(name, t);
      const base = PACKS[pack] as Fx;
      const fx: Fx = { ...base, pitch: base.pitch * (o.pitch ?? 1), gain: base.gain * clamp(o.volume ?? 1) };
      try {
        sound.run(env(c, output(c), c.currentTime + Math.max(0, o.delay ?? 0), fx));
      } catch {
        return false; // a broken custom sound must never break the page
      }
      return true;
    },
    unlock() {
      unlocked = true;
      const c = audio();
      if (!c) return;
      const state = (c as AudioContext).state as string;
      if ("resume" in c && (state === "suspended" || state === "interrupted")) void (c as AudioContext).resume().catch(() => {});
      // iPhone and Safari only unlock audio when a sound is started inside the tap itself. A silent one-frame buffer does that, once per context.
      if (primed !== c && owned) {
        primed = c;
        try {
          const src = c.createBufferSource();
          src.buffer = c.createBuffer(1, 1, 22050);
          src.connect(c.destination);
          src.start(0);
        } catch { /* nothing to prime */ }
        silentSwitchFix();
      }
    },
    status() {
      hydrate();
      const has = typeof window !== "undefined" && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);
      return { supported: has || !!ctx, state: ctx ? ((ctx as AudioContext).state as SoundsStatus["state"]) : "none", unlocked, muted, volume, pack };
    },
    mute() { hydrate(); if (!muted) { muted = true; save(); emit(); } },
    unmute() { hydrate(); if (muted) { muted = false; save(); emit(); } },
    toggleMuted() { hydrate(); muted = !muted; save(); emit(); return muted; },
    isMuted() { hydrate(); return muted; },
    setVolume(v) {
      hydrate();
      volume = clamp(v);
      if (master) master.gain.value = volume;
      save();
      emit();
    },
    getVolume() { hydrate(); return volume; },
    setPack(name) {
      if (!(name in PACKS)) throw new TypeError(`apsoundly: unknown pack "${name}". Use one of: ${Object.keys(PACKS).join(", ")}`);
      hydrate();
      pack = name;
      save();
      emit();
    },
    getPack() { hydrate(); return pack; },
    subscribe(l) { listeners.add(l); return () => { listeners.delete(l); }; },
    has: (name) => !!find(name),
    list() {
      const rows: SoundInfo[] = [];
      for (const [name, d] of [...Object.entries(SOUNDS as Record<string, SoundDef>), ...custom]) rows.push({ name, category: d.category, label: d.label, description: d.description, duration: d.duration });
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
      if (!target) return () => {};
      return attachDom(self, target, o);
    },
    destroy() {
      if (ctx && owned && "close" in ctx) void (ctx as AudioContext).close().catch(() => {});
      if (owned) { ctx = null; master = null; masterFor = null; unlocked = false; primed = null; if (keepAlive) { try { keepAlive.pause(); } catch { /* ignore */ } keepAlive = null; } }
      last.clear();
    },
  };
  return self;
}
