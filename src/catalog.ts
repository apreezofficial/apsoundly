/** Categories used to group sounds in docs and UIs. */
export type Category = "clicks" | "hover" | "feedback" | "notifications" | "motion" | "commerce" | "games" | "security";

/** How the active sound pack colours every sound. */
export interface Fx {
  /** Pitch multiplier. */
  pitch: number;
  /** Length multiplier. */
  decay: number;
  /** Loudness multiplier. */
  gain: number;
  /** Force one oscillator shape on every tone. */
  wave?: OscillatorType;
  /** Fade-in time in seconds (default 0.008). */
  attack?: number;
}

export interface ToneSpec {
  /** Start frequency in Hz. */
  f: number;
  /** Slide to this frequency over the tone. */
  f2?: number;
  /** Start offset in seconds. */
  t?: number;
  /** Duration in seconds. */
  d?: number;
  type?: OscillatorType;
  /** Peak gain 0..1. */
  g?: number;
}

export interface NoiseSpec {
  t?: number;
  d?: number;
  /** Band-pass centre frequency to start at. */
  from: number;
  /** Sweep the band-pass to this frequency. */
  to?: number;
  g?: number;
  q?: number;
}

/** What a sound gets to work with. Use it to write your own with `sounds.register()`. */
export interface Env {
  c: BaseAudioContext;
  out: AudioNode;
  /** Start time on the audio clock. */
  t: number;
  fx: Fx;
  rand: () => number;
  tone(spec: ToneSpec): void;
  /** A struck-metal bell: the note plus two inharmonic partials. */
  bell(f: number, t?: number, d?: number, g?: number): void;
  noise(spec: NoiseSpec): void;
}

export interface SoundDef {
  category: Category;
  label: string;
  description: string;
  /** Approximate length in seconds (used for previews). */
  duration: number;
  run(e: Env): void;
}

const def = (category: Category, label: string, description: string, duration: number, run: (e: Env) => void): SoundDef => ({ category, label, description, duration, run });
const arp = (e: Env, notes: number[], step: number, d: number, g: number, type: OscillatorType = "triangle") => notes.forEach((f, i) => e.tone({ f, t: i * step, d, type, g }));

/**
 * Every built-in sound. Each is synthesized, so there are no audio files to download.
 * The first fifteen come from the sounds repeated across earlier projects.
 */
export const SOUNDS = {
  // ---- clicks ----
  click: def("clicks", "Click", "A short, dry button press. The default for every button.", 0.06, (e) => e.tone({ f: 900, f2: 560, d: 0.05, type: "square", g: 0.05 })),
  tick: def("clicks", "Tick", "A light, high tick. Good for steppers and list selection.", 0.04, (e) => e.tone({ f: 1200, f2: 900, d: 0.03, type: "triangle", g: 0.08 })),
  tap: def("clicks", "Tap", "A soft, rounded tap that feels at home on touch screens.", 0.06, (e) => e.tone({ f: 700, f2: 420, d: 0.045, type: "triangle", g: 0.11 })),
  pop: def("clicks", "Pop", "A bubbly pop. Friendly confirmation for small actions.", 0.1, (e) => e.tone({ f: 420, f2: 760, d: 0.09, g: 0.18 })),
  toggle: def("clicks", "Toggle", "Two quick blips for a switch that changes state.", 0.12, (e) => {
    e.tone({ f: 700, d: 0.04, type: "square", g: 0.05 });
    e.tone({ f: 1000, t: 0.05, d: 0.05, type: "square", g: 0.05 });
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
  hover: def("hover", "Hover", "A barely-there tick when the pointer enters a control.", 0.04, (e) => e.tone({ f: 1700, f2: 2000, d: 0.03, g: 0.035 })),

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
  notify: def("notifications", "Notify", "A pleasant two-bell chime for any new notification.", 1.0, (e) => {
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
  swipe: def("motion", "Swipe", "A short bright swish for swipes and dismissals.", 0.15, (e) => e.noise({ from: 1200, to: 5000, d: 0.12, g: 0.14, q: 0.8 })),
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
    e.noise({ from: 4000, d: 0.04, g: 0.22, q: 3 });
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
  }),
} satisfies Record<string, SoundDef>;

export type SoundName = keyof typeof SOUNDS;
