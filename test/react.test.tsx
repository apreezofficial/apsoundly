import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SoundToggle, SoundsProvider, useMuted, usePack, useSounds, useVolume } from "../src/react";
import { createSounds } from "../src/index";
import { fake, FakeCtx } from "./fake-audio";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLElement;
let ctx: FakeCtx & BaseAudioContext;

beforeEach(() => {
  host = document.createElement("div");
  document.body.innerHTML = "";
  document.body.appendChild(host);
  root = createRoot(host);
  ctx = fake();
});
afterEach(() => act(() => root.unmount()));

const press = (el: Element) => el.dispatchEvent(new Event("pointerdown", { bubbles: true }));
const render = (el: React.ReactElement) => act(() => root.render(el));

describe("SoundsProvider", () => {
  it("gives every button a click sound with no other changes", () => {
    render(createElement(SoundsProvider, { options: { context: ctx, persist: false, throttleMs: 0 } }, createElement("button", { id: "b" }, "Hi")));
    press(document.getElementById("b")!);
    expect(ctx.oscillators.length).toBe(1);
  });

  it("stops after unmount", () => {
    render(createElement(SoundsProvider, { options: { context: ctx, persist: false, throttleMs: 0 } }, createElement("button", { id: "b" }, "Hi")));
    act(() => root.render(createElement("button", { id: "b" }, "Hi")));
    press(document.getElementById("b")!);
    expect(ctx.scheduled).toBe(0);
  });

  it("can skip auto-binding so you wire sounds yourself", () => {
    render(createElement(SoundsProvider, { attach: false, options: { context: ctx, persist: false, throttleMs: 0 } }, createElement("button", { id: "b" }, "Hi")));
    press(document.getElementById("b")!);
    expect(ctx.scheduled).toBe(0);
  });

  it("passes hover options through", () => {
    render(createElement(SoundsProvider, { attach: { hover: true }, options: { context: ctx, persist: false, throttleMs: 0 } }, createElement("button", { id: "b" }, "Hi")));
    document.getElementById("b")!.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(ctx.oscillators.length).toBe(1);
  });
});

describe("hooks", () => {
  it("useSounds returns the provider's player", () => {
    const player = createSounds({ context: ctx, persist: false, throttleMs: 0 });
    let got: unknown;
    const Probe = () => { got = useSounds(); return null; };
    render(createElement(SoundsProvider, { instance: player, attach: false }, createElement(Probe)));
    expect(got).toBe(player);
  });

  it("useSounds falls back to the shared player without a provider", () => {
    let got: unknown;
    const Probe = () => { got = useSounds(); return null; };
    render(createElement(Probe));
    expect(typeof (got as { play: unknown }).play).toBe("function");
  });

  it("useMuted, useVolume and usePack re-render when the player changes", () => {
    const player = createSounds({ context: ctx, persist: false });
    const seen: string[] = [];
    const Probe = () => {
      const [muted] = useMuted(), [vol] = useVolume(), [pack] = usePack();
      seen.push(`${muted}/${vol}/${pack}`);
      return null;
    };
    render(createElement(SoundsProvider, { instance: player, attach: false }, createElement(Probe)));
    act(() => { player.mute(); });
    act(() => { player.setVolume(0.2); });
    act(() => { player.setPack("soft"); });
    expect(seen.at(-1)).toBe("true/0.2/soft");
  });
});

describe("SoundToggle", () => {
  it("toggles mute, reflects state for assistive tech, and is silent itself", () => {
    const player = createSounds({ context: ctx, persist: false, throttleMs: 0 });
    render(createElement(SoundsProvider, { instance: player }, createElement(SoundToggle, { className: "t" })));
    const b = host.querySelector("button")!;
    expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(b.getAttribute("aria-label")).toBe("Turn sounds off");
    expect(b.getAttribute("data-sound")).toBe("off");
    act(() => b.click());
    expect(player.isMuted()).toBe(true);
    expect(b.getAttribute("aria-pressed")).toBe("false");
    expect(b.getAttribute("aria-label")).toBe("Turn sounds on");
    expect(ctx.scheduled).toBe(0);
  });

  it("supports a custom label", () => {
    render(createElement(SoundsProvider, { options: { context: ctx, persist: false } }, createElement(SoundToggle, { children: (m: boolean) => (m ? "Off" : "On") })));
    expect(host.querySelector("button")!.textContent).toBe("On");
  });
});
