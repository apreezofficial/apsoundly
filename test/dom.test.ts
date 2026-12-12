import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSounds } from "../src/index";
import { fake, FakeCtx } from "./fake-audio";

let ctx: FakeCtx & BaseAudioContext;
let s: ReturnType<typeof createSounds>;
let off: () => void = () => {};

const press = (el: Element, type = "pointerdown", extra: Record<string, unknown> = {}) => {
  const e = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(e, extra);
  el.dispatchEvent(e);
};
const key = (el: Element, k: string, repeat = false) => el.dispatchEvent(Object.assign(new Event("keydown", { bubbles: true }), { key: k, repeat }));
const used = () => ctx.oscillators.map((o) => o.type + ":" + o.frequency.calls[0]?.[1]);

beforeEach(() => {
  document.body.innerHTML = "";
  ctx = fake();
  s = createSounds({ context: ctx, persist: false, throttleMs: 0 });
});
afterEach(() => off());

const html = (h: string) => { document.body.innerHTML = h; return document.body; };

describe("attach: clicks", () => {
  it("plays a click on any button, link and checkbox with no markup changes", () => {
    html('<button id="b">Go</button><a id="a" href="/x">Link</a><input id="c" type="checkbox"><div id="plain">no</div>');
    off = s.attach(document);
    press(document.getElementById("b")!);
    press(document.getElementById("a")!);
    press(document.getElementById("c")!);
    expect(ctx.oscillators.length).toBe(3);
    press(document.getElementById("plain")!);
    expect(ctx.oscillators.length).toBe(3);
  });

  it("finds the control when the press lands on a child, like an icon inside a button", () => {
    html('<button><svg><path id="p"/></svg></button>');
    off = s.attach(document);
    press(document.getElementById("p")!);
    expect(ctx.oscillators.length).toBe(1);
  });

  it("is silent for data-sound=off, on the element or any ancestor", () => {
    html('<button id="a" data-sound="off">x</button><section data-sound="off"><button id="b">y</button></section>');
    off = s.attach(document);
    press(document.getElementById("a")!);
    press(document.getElementById("b")!);
    expect(ctx.scheduled).toBe(0);
  });

  it("plays the sound named in data-sound, and falls back to click for an unknown name", () => {
    html('<button id="a" data-sound="success">x</button><button id="b" data-sound="no-such">y</button>');
    off = s.attach(document);
    press(document.getElementById("a")!);
    const afterSuccess = ctx.oscillators.length;
    expect(afterSuccess).toBe(4); // the four-note success arpeggio
    press(document.getElementById("b")!);
    expect(ctx.oscillators.length).toBe(afterSuccess + 1); // plain click
  });

  it("does not play for disabled controls", () => {
    html('<button id="a" disabled>x</button><button id="b" aria-disabled="true">y</button>');
    off = s.attach(document);
    press(document.getElementById("a")!);
    press(document.getElementById("b")!);
    expect(ctx.scheduled).toBe(0);
  });

  it("lets you choose the default click sound or turn clicks off", () => {
    html('<button id="a">x</button>');
    off = s.attach(document, { click: "pop" });
    press(document.getElementById("a")!);
    const popFreq = ctx.oscillators[0].frequency.calls[0][1];
    off();
    ctx = fake();
    s = createSounds({ context: ctx, persist: false, throttleMs: 0 });
    off = s.attach(document, { click: false });
    press(document.getElementById("a")!);
    expect(ctx.scheduled).toBe(0);
    expect(popFreq).toBe(420);
  });

  it("works for keyboard users on Enter and Space, but not on key repeat or other keys", () => {
    html('<button id="a">x</button>');
    off = s.attach(document);
    const b = document.getElementById("a")!;
    key(b, "Enter"); key(b, " ");
    expect(ctx.oscillators.length).toBe(2);
    key(b, "Enter", true); key(b, "a");
    expect(ctx.oscillators.length).toBe(2);
  });

  it("can be limited to a custom selector", () => {
    html('<button id="a">x</button><div class="tap" id="b">y</div>');
    off = s.attach(document, { selector: ".tap" });
    press(document.getElementById("a")!);
    expect(ctx.scheduled).toBe(0);
    press(document.getElementById("b")!);
    expect(ctx.scheduled).toBeGreaterThan(0);
  });

  it("stops everything after the returned function is called", () => {
    html('<button id="a">x</button>');
    const detach = s.attach(document);
    detach();
    press(document.getElementById("a")!);
    expect(ctx.scheduled).toBe(0);
  });

  it("can be attached to a single container", () => {
    html('<div id="box"><button id="in">x</button></div><button id="out">y</button>');
    off = s.attach(document.getElementById("box")!);
    press(document.getElementById("out")!);
    expect(ctx.scheduled).toBe(0);
    press(document.getElementById("in")!);
    expect(ctx.scheduled).toBeGreaterThan(0);
  });
});

describe("attach: hover", () => {
  it("is off by default", () => {
    html('<button id="a">x</button>');
    off = s.attach(document);
    press(document.getElementById("a")!, "pointerover");
    expect(ctx.scheduled).toBe(0);
  });

  it("plays once when the mouse enters, and again only after leaving", () => {
    html('<button id="a"><span id="inner">x</span></button>');
    off = s.attach(document, { hover: true });
    const a = document.getElementById("a")!, inner = document.getElementById("inner")!;
    press(a, "pointerover", { pointerType: "mouse" });
    press(inner, "pointerover", { pointerType: "mouse" }); // moving onto a child is not a new hover
    expect(ctx.oscillators.length).toBe(1);
    press(a, "pointerout", { relatedTarget: document.body });
    press(a, "pointerover", { pointerType: "mouse" });
    expect(ctx.oscillators.length).toBe(2);
  });

  it("never plays for touch or pen", () => {
    html('<button id="a">x</button>');
    off = s.attach(document, { hover: true });
    press(document.getElementById("a")!, "pointerover", { pointerType: "touch" });
    press(document.getElementById("a")!, "pointerover", { pointerType: "pen" });
    expect(ctx.scheduled).toBe(0);
  });

  it("honours data-sound-hover, including off", () => {
    html('<button id="a" data-sound-hover="tick">x</button><button id="b" data-sound-hover="off">y</button>');
    off = s.attach(document, { hover: true });
    press(document.getElementById("a")!, "pointerover", { pointerType: "mouse" });
    expect(used()).toEqual(["triangle:1200"]);
    press(document.getElementById("b")!, "pointerover", { pointerType: "mouse" });
    expect(ctx.oscillators.length).toBe(1);
  });
});

describe("attach: audio unlock", () => {
  it("unlocks audio on the first press even when the control makes no sound", () => {
    html('<button id="a" data-sound="off">x</button>');
    (ctx as unknown as FakeCtx).state = "suspended";
    off = s.attach(document);
    press(document.getElementById("a")!);
    expect((ctx as unknown as FakeCtx).resume).toHaveBeenCalled();
  });
});
