import type { SoundName } from "./catalog";

export interface AttachOptions {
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
export const DEFAULT_SELECTOR =
  'button, a[href], summary, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], label, select, input[type="checkbox"], input[type="radio"]';

type Player = { play(name: string): boolean; unlock(): void; has(name: string): boolean };

const disabled = (el: Element) => (el as HTMLButtonElement).disabled === true || el.getAttribute("aria-disabled") === "true";

/**
 * Auto-bind sounds to every control inside `root`, with no changes to your markup.
 * Opt out per element with `data-sound="off"`, pick another sound with `data-sound="pop"`,
 * and set a hover sound with `data-sound-hover="tick"`. Returns a function that removes the listeners.
 */
export function attachDom(s: Player, root: Document | HTMLElement, o: AttachOptions = {}): () => void {
  const selector = o.selector ?? DEFAULT_SELECTOR;
  const clickName = typeof o.click === "string" ? o.click : "click";
  const hoverName = typeof o.hover === "string" ? o.hover : "hover";
  const clicks = o.click !== false;
  const hovers = !!o.hover;
  const keys = o.keyboard !== false;
  let hovered: Element | null = null;

  const control = (t: EventTarget | null) => (t instanceof Element ? t.closest(selector) : null);
  const pick = (el: Element, attr: "sound" | "soundHover", fallback: string) => {
    const tagged = (attr === "sound" ? el.closest<HTMLElement>("[data-sound]")?.dataset.sound : el.closest<HTMLElement>("[data-sound-hover]")?.dataset.soundHover) ?? "";
    if (tagged === "off") return null;
    return tagged && s.has(tagged) ? tagged : fallback;
  };

  const onDown = (e: Event) => {
    s.unlock();
    if (!clicks) return;
    const el = control(e.target);
    if (!el || disabled(el)) return;
    const name = pick(el, "sound", clickName);
    if (name) s.play(name);
  };
  const onKey = (e: Event) => {
    const k = e as KeyboardEvent;
    s.unlock();
    if (!clicks || !keys || k.repeat || (k.key !== "Enter" && k.key !== " ")) return;
    const el = control(k.target);
    if (!el || disabled(el)) return;
    const name = pick(el, "sound", clickName);
    if (name) s.play(name);
  };
  const onOver = (e: Event) => {
    if (!hovers) return;
    const type = (e as PointerEvent).pointerType;
    if (type && type !== "mouse") return; // touch and pen never hover
    const el = control(e.target);
    if (!el || el === hovered || disabled(el)) return;
    hovered = el;
    const name = pick(el, "soundHover", hoverName);
    if (name) s.play(name);
  };
  const onOut = (e: Event) => {
    if (hovered && !hovered.contains((e as PointerEvent).relatedTarget as Node | null)) hovered = null;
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
