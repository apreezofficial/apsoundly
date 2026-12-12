/** Categories used to group sounds in docs and UIs. */
type Category = "clicks" | "hover" | "feedback" | "notifications" | "motion" | "commerce" | "games" | "security";
/** How the active sound pack colours every sound. */
interface Fx {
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
interface ToneSpec {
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
interface NoiseSpec {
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
interface Env {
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
interface SoundDef {
    category: Category;
    label: string;
    description: string;
    /** Approximate length in seconds (used for previews). */
    duration: number;
    run(e: Env): void;
}
/**
 * Every built-in sound. Each is synthesized, so there are no audio files to download.
 * The first fifteen come from the sounds repeated across earlier projects.
 */
declare const SOUNDS: {
    click: SoundDef;
    tick: SoundDef;
    tap: SoundDef;
    pop: SoundDef;
    toggle: SoundDef;
    toggleOn: SoundDef;
    toggleOff: SoundDef;
    typing: SoundDef;
    spinTick: SoundDef;
    hover: SoundDef;
    success: SoundDef;
    error: SoundDef;
    warning: SoundDef;
    info: SoundDef;
    confirm: SoundDef;
    notify: SoundDef;
    message: SoundDef;
    received: SoundDef;
    bell: SoundDef;
    newOrder: SoundDef;
    delivery: SoundDef;
    whoosh: SoundDef;
    open: SoundDef;
    close: SoundDef;
    swipe: SoundDef;
    drop: SoundDef;
    add: SoundDef;
    remove: SoundDef;
    cash: SoundDef;
    coin: SoundDef;
    scan: SoundDef;
    win: SoundDef;
    lose: SoundDef;
    levelUp: SoundDef;
    countdown: SoundDef;
    lock: SoundDef;
    unlock: SoundDef;
};
type SoundName = keyof typeof SOUNDS;

interface AttachOptions {
    /** Play a sound on press. `true` (default) uses "click", a name picks another sound, `false` turns clicks off. */
    click?: boolean | SoundName | (string & {});
    /** Play a sound when a mouse pointer enters a control. Off by default. `true` uses "hover". Touch devices never hover. */
    hover?: boolean | SoundName | (string & {});
    /** Also play on Enter and Space for keyboard users. Default true. */
    keyboard?: boolean;
    /** Which elements count as controls. */
    selector?: string;
}
/** Controls that get a sound by default. Text fields are left alone on purpose. */
declare const DEFAULT_SELECTOR = "button, a[href], summary, [role=\"button\"], [role=\"tab\"], [role=\"switch\"], [role=\"menuitem\"], label, select, input[type=\"checkbox\"], input[type=\"radio\"]";
type Player = {
    play(name: string): boolean;
    unlock(): void;
    has(name: string): boolean;
};
/**
 * Auto-bind sounds to every control inside `root`, with no changes to your markup.
 * Opt out per element with `data-sound="off"`, pick another sound with `data-sound="pop"`,
 * and set a hover sound with `data-sound-hover="tick"`. Returns a function that removes the listeners.
 */
declare function attachDom(s: Player, root: Document | HTMLElement, o?: AttachOptions): () => void;

interface Pack extends Fx {
    label: string;
    description: string;
}
/** Sound packs recolour the whole catalog at once. Switch with `sounds.setPack("soft")`. */
declare const PACKS: {
    readonly classic: {
        readonly label: "Classic";
        readonly description: "The original set: bright, friendly and a little retro.";
        readonly pitch: 1;
        readonly decay: 1;
        readonly gain: 1;
    };
    readonly soft: {
        readonly label: "Soft";
        readonly description: "Rounded sine tones with a gentle fade-in. Easy on the ears for all-day apps.";
        readonly pitch: 0.92;
        readonly decay: 1.25;
        readonly gain: 0.8;
        readonly wave: "sine";
        readonly attack: 0.02;
    };
    readonly crisp: {
        readonly label: "Crisp";
        readonly description: "Higher, shorter and sharper. Snappy dashboards and tools.";
        readonly pitch: 1.18;
        readonly decay: 0.75;
        readonly gain: 1;
        readonly wave: "triangle";
    };
    readonly retro: {
        readonly label: "Retro";
        readonly description: "Pure square waves. Arcade and 8-bit flavour.";
        readonly pitch: 1;
        readonly decay: 0.8;
        readonly gain: 0.7;
        readonly wave: "square";
    };
    readonly glass: {
        readonly label: "Glass";
        readonly description: "High, airy sines that ring a little longer.";
        readonly pitch: 1.5;
        readonly decay: 1.6;
        readonly gain: 0.7;
        readonly wave: "sine";
    };
    readonly wood: {
        readonly label: "Wood";
        readonly description: "Low, short and warm. Feels like tapping a desk.";
        readonly pitch: 0.62;
        readonly decay: 0.6;
        readonly gain: 1.1;
        readonly wave: "triangle";
    };
};
type PackName = keyof typeof PACKS;

interface SoundsOptions {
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
interface PlayOptions {
    /** Loudness for this play only, 0..1 (multiplies the master volume). */
    volume?: number;
    /** Pitch multiplier for this play only. */
    pitch?: number;
    /** Delay in seconds. */
    delay?: number;
}
interface SoundInfo {
    name: string;
    category: Category;
    label: string;
    description: string;
    duration: number;
}
interface SoundsStatus {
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
interface SpeakOptions {
    rate?: number;
    pitch?: number;
    lang?: string;
    volume?: number;
}
interface Sounds {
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
    register(name: string, def: {
        run: (e: Env) => void;
        category?: Category;
        label?: string;
        description?: string;
        duration?: number;
    }): void;
    /** Read text aloud with the browser's voice. Respects mute. */
    speak(text: string, options?: SpeakOptions): boolean;
    /** Give every button and link a click sound automatically (and hover sounds if you ask). Returns a detach function. */
    attach(root?: Document | HTMLElement, options?: AttachOptions): () => void;
    /** Stop everything and release the audio context. A later play() starts a fresh one. */
    destroy(): void;
}
/**
 * Create a sound player. It is safe on the server (nothing touches the browser until you play),
 * and the audio context is only created on first use.
 */
declare function createSounds(options?: SoundsOptions): Sounds;

/** A ready-to-use shared player: `import { sounds } from "apsoundly"`. Safe to import on the server. */
declare const sounds: Sounds;

export { DEFAULT_SELECTOR, PACKS, SOUNDS, attachDom, createSounds, sounds };
export type { AttachOptions, Category, Env, Fx, NoiseSpec, Pack, PackName, PlayOptions, SoundDef, SoundInfo, SoundName, Sounds, SoundsOptions, SoundsStatus, SpeakOptions, ToneSpec };
