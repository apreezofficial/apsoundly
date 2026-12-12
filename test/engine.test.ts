import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSounds, PACKS, SOUNDS, type SoundName } from "../src/index";
import { fake, FakeCtx } from "./fake-audio";

const make = (o: Parameters<typeof createSounds>[0] = {}) => {
  const ctx = fake();
  const s = createSounds({ context: ctx, throttleMs: 0, persist: false, random: () => 0.5, ...o });
  return { s, ctx };
};

beforeEach(() => localStorage.clear());

describe("catalog", () => {
  it("has every sound documented with a category, label, description and duration", () => {
    const names = Object.keys(SOUNDS);
    expect(names.length).toBeGreaterThanOrEqual(37);
    for (const n of names) {
      const d = SOUNDS[n as SoundName];
      expect(d.label, n).toBeTruthy();
      expect(d.description.length, n).toBeGreaterThan(10);
      expect(d.duration, n).toBeGreaterThan(0);
    }
  });

  it("keeps the original fifteen sound names so existing projects can migrate", () => {
    for (const n of ["click", "tick", "pop", "add", "remove", "toggle", "whoosh", "success", "error", "newOrder", "bell", "delivery", "win", "lose", "spinTick"]) expect(Object.keys(SOUNDS)).toContain(n);
  });

  it("every sound plays under every pack, schedules audio, and never produces a non-finite value", () => {
    for (const pack of Object.keys(PACKS) as Array<keyof typeof PACKS>) {
      for (const name of Object.keys(SOUNDS)) {
        const { s, ctx } = make({ pack });
        expect(s.play(name), `${pack}/${name}`).toBe(true);
        expect(ctx.scheduled, `${pack}/${name}`).toBeGreaterThan(0);
        for (const o of ctx.oscillators) {
          for (const [, v, t] of o.frequency.calls) { expect(Number.isFinite(v)).toBe(true); expect(Number.isFinite(t)).toBe(true); }
        }
        for (const g of ctx.gains) for (const [, v] of g.gain.calls) expect(v).toBeGreaterThan(0); // exponential ramps need a positive target
      }
    }
  });
});

describe("play", () => {
  it("returns false for an unknown sound and does not throw", () => {
    const { s, ctx } = make();
    expect(s.play("nope")).toBe(false);
    expect(ctx.scheduled).toBe(0);
  });

  it("is silent while muted, and speaks again once unmuted", () => {
    const { s, ctx } = make();
    s.mute();
    expect(s.play("click")).toBe(false);
    expect(ctx.scheduled).toBe(0);
    s.unmute();
    expect(s.play("click")).toBe(true);
  });

  it("throttles the same sound but not different ones", () => {
    const { s, ctx } = make({ throttleMs: 1000 });
    expect(s.play("click")).toBe(true);
    expect(s.play("click")).toBe(false);
    expect(s.play("pop")).toBe(true);
    expect(ctx.oscillators.length).toBe(2);
  });

  it("applies master volume, per-play volume and per-play pitch", () => {
    const { s, ctx } = make({ volume: 0.3 });
    s.play("click");
    expect(ctx.gains[0].gain.value).toBeCloseTo(0.3); // master gain node is created first
    const quiet = make();
    const loud = make();
    quiet.s.play("pop", { volume: 0.25 });
    loud.s.play("pop", { volume: 1 });
    const peak = (c: FakeCtx) => Math.max(...c.gains.flatMap((g) => g.gain.calls.map(([, v]) => v)));
    expect(peak(quiet.ctx)).toBeLessThan(peak(loud.ctx));
    const hi = make();
    hi.s.play("pop", { pitch: 2 });
    expect(hi.ctx.oscillators[0].frequency.calls[0][1]).toBeCloseTo(loud.ctx.oscillators[0].frequency.calls[0][1] * 2);
  });

  it("delays a sound when asked", () => {
    const { s, ctx } = make();
    s.play("click", { delay: 0.5 });
    expect(ctx.oscillators[0].started[0]).toBeCloseTo(0.5);
  });

  it("clamps volume to 0..1", () => {
    const { s } = make();
    s.setVolume(7);
    expect(s.getVolume()).toBe(1);
    s.setVolume(-3);
    expect(s.getVolume()).toBe(0);
    s.setVolume(Number.NaN);
    expect(s.getVolume()).toBe(0);
  });

  it("puts a compressor on the output so stacked sounds do not clip", () => {
    const { s, ctx } = make();
    s.play("success");
    expect(ctx.compressors).toBe(1);
  });

  it("swallows errors from a broken custom sound", () => {
    const { s } = make();
    s.register("boom", { run: () => { throw new Error("bad"); } });
    expect(() => s.play("boom")).not.toThrow();
    expect(s.play("boom")).toBe(false);
  });
});

describe("browser audio lock", () => {
  class Locked extends FakeCtx { state: "running" | "suspended" | "closed" = "suspended"; }
  beforeEach(() => { (window as unknown as { AudioContext: unknown }).AudioContext = Locked; });

  it("drops sounds before the first user gesture instead of queueing them", () => {
    const s = createSounds({ persist: false, throttleMs: 0 });
    expect(s.play("click")).toBe(false); // e.g. a hover before any tap
  });

  it("plays once unlock() has been called from a gesture", () => {
    const s = createSounds({ persist: false, throttleMs: 0 });
    s.unlock();
    expect(s.play("click")).toBe(true);
  });
});

describe("unlocking audio on Safari and iPhone", () => {
  class Locked extends FakeCtx { state: "running" | "suspended" | "closed" = "suspended"; }
  const made: FakeCtx[] = [];
  beforeEach(() => { made.length = 0; (window as unknown as { AudioContext: unknown }).AudioContext = class extends Locked { constructor() { super(); made.push(this); } }; });

  it("starts a silent one-frame sound inside the tap, only once per context", () => {
    const s = createSounds({ persist: false, throttleMs: 0 });
    s.unlock(); s.unlock(); s.unlock();
    expect(made.length).toBe(1);
    expect(made[0].primers).toBe(1);
    expect(made[0].scheduled).toBe(0); // priming is silent: it is not a played sound
    expect(made[0].resume).toHaveBeenCalled();
  });

  it("primes a fresh context after destroy()", () => {
    const s = createSounds({ persist: false, throttleMs: 0 });
    s.unlock(); s.destroy(); s.unlock();
    expect(made.length).toBe(2);
    expect(made[1].primers).toBe(1);
  });

  it("does not prime a context you supplied yourself", () => {
    const ctx = fake();
    createSounds({ context: ctx, persist: false }).unlock();
    expect(ctx.primers).toBe(0);
  });

  it('treats Safari\'s "interrupted" state like suspended: it resumes and plays once unlocked', () => {
    const s = createSounds({ persist: false, throttleMs: 0 });
    expect(s.play("click")).toBe(false); // nothing has been pressed yet
    s.unlock();
    (made[0] as unknown as { state: string }).state = "interrupted";
    expect(s.play("click")).toBe(true);
    expect(made[0].resume).toHaveBeenCalled();
  });

  it("reports why audio might be silent through status()", () => {
    const s = createSounds({ persist: false, throttleMs: 0 });
    expect(s.status()).toMatchObject({ supported: true, state: "none", unlocked: false, muted: false });
    s.unlock();
    expect(s.status().unlocked).toBe(true);
    expect(s.status().state).toBe("running"); // the fake resumes immediately
    s.mute(); s.setVolume(0.2); s.setPack("soft");
    expect(s.status()).toMatchObject({ muted: true, volume: 0.2, pack: "soft" });
  });

  it("status() says unsupported when the browser has no Web Audio", () => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    expect(createSounds({ persist: false }).status()).toMatchObject({ supported: false, state: "none" });
  });
});

describe("environments without a browser", () => {
  it("never touches localStorage when there is no window (server rendering)", () => {
    const get = vi.spyOn(Storage.prototype, "getItem"), set = vi.spyOn(Storage.prototype, "setItem");
    vi.stubGlobal("window", undefined);
    try {
      const s = createSounds({ persist: true });
      expect(s.isMuted()).toBe(false);
      s.mute();
      s.setVolume(0.3);
      expect(s.play("click")).toBe(false);
    } finally { vi.unstubAllGlobals(); }
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
    get.mockRestore(); set.mockRestore();
  });
});

describe("environments without audio", () => {
  it("returns false instead of throwing when AudioContext does not exist", () => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    const s = createSounds({ persist: false });
    expect(s.play("click")).toBe(false);
    expect(() => s.unlock()).not.toThrow();
    expect(s.speak("hi")).toBe(false);
  });
});

describe("settings", () => {
  it("remembers mute, volume and pack across players", () => {
    const a = createSounds({ context: fake(), storageKey: "t1" });
    a.mute(); a.setVolume(0.2); a.setPack("retro");
    const b = createSounds({ context: fake(), storageKey: "t1" });
    expect([b.isMuted(), b.getVolume(), b.getPack()]).toEqual([true, 0.2, "retro"]);
  });

  it("lets explicit options beat saved settings", () => {
    createSounds({ context: fake(), storageKey: "t2" }).mute();
    const s = createSounds({ context: fake(), storageKey: "t2", muted: false });
    expect(s.isMuted()).toBe(false);
  });

  it("ignores corrupt saved settings", () => {
    localStorage.setItem("t3", "{not json");
    expect(() => createSounds({ context: fake(), storageKey: "t3" }).isMuted()).not.toThrow();
    localStorage.setItem("t4", JSON.stringify({ muted: "yes", volume: "loud", pack: "bogus" }));
    const s = createSounds({ context: fake(), storageKey: "t4" });
    expect([s.isMuted(), s.getVolume(), s.getPack()]).toEqual([false, 0.55, "classic"]);
  });

  it("does not write storage when persist is off", () => {
    createSounds({ context: fake(), persist: false, storageKey: "t5" }).mute();
    expect(localStorage.getItem("t5")).toBeNull();
  });

  it("rejects an unknown pack with a helpful error", () => {
    const { s } = make();
    expect(() => s.setPack("nope" as never)).toThrow(/unknown pack "nope"/);
  });

  it("changes the sound when the pack changes", () => {
    const retro = make({ pack: "retro" });
    retro.s.play("pop");
    expect(retro.ctx.oscillators[0].type).toBe("square");
    const soft = make({ pack: "soft" });
    soft.s.play("click");
    expect(soft.ctx.oscillators[0].type).toBe("sine");
    const classic = make();
    classic.s.play("click");
    expect(classic.ctx.oscillators[0].type).toBe("square");
  });

  it("notifies subscribers once per change and stops after unsubscribe", () => {
    const { s } = make();
    const l = vi.fn();
    const off = s.subscribe(l);
    s.mute(); s.mute(); // second mute is a no-op
    s.setVolume(0.5); s.setPack("glass");
    expect(l).toHaveBeenCalledTimes(3);
    off();
    s.unmute();
    expect(l).toHaveBeenCalledTimes(3);
  });
});

describe("registry", () => {
  it("lists built-in sounds and custom ones, and can play a custom sound", () => {
    const { s, ctx } = make();
    s.register("blip", { category: "games", label: "Blip", description: "A custom blip for this app.", duration: 0.1, run: (e) => e.tone({ f: 600, d: 0.05 }) });
    expect(s.has("blip")).toBe(true);
    expect(s.list().find((x) => x.name === "blip")?.category).toBe("games");
    expect(s.list().length).toBe(Object.keys(SOUNDS).length + 1);
    expect(s.play("blip")).toBe(true);
    expect(ctx.oscillators.length).toBe(1);
  });
});

describe("typing", () => {
  it("varies from one keystroke to the next", () => {
    const a = make({ random: () => 0.1 });
    const b = make({ random: () => 0.9 });
    a.s.play("typing"); b.s.play("typing");
    expect(a.ctx.oscillators[0].frequency.calls[0][1]).not.toBe(b.ctx.oscillators[0].frequency.calls[0][1]);
  });
});

describe("destroy", () => {
  it("closes a context it created and lets a later play start a fresh one", () => {
    const made: FakeCtx[] = [];
    (window as unknown as { AudioContext: unknown }).AudioContext = class extends FakeCtx { constructor() { super(); made.push(this); } };
    const s = createSounds({ persist: false, throttleMs: 0 });
    s.unlock();
    s.play("click");
    s.destroy();
    expect(made[0].close).toHaveBeenCalled();
    s.unlock();
    expect(s.play("click")).toBe(true);
    expect(made.length).toBe(2);
  });

  it("leaves a context you passed in alone", () => {
    const { s, ctx } = make();
    s.destroy();
    expect((ctx as unknown as FakeCtx).close).not.toHaveBeenCalled();
  });
});
