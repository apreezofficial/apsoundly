import { vi } from "vitest";

/** Records what a sound schedules, so tests can check behaviour without speakers. */
export class FakeParam {
  value = 0;
  calls: Array<[string, number, number]> = [];
  setValueAtTime(v: number, t: number) { this.value = v; this.calls.push(["set", v, t]); return this; }
  exponentialRampToValueAtTime(v: number, t: number) { this.calls.push(["ramp", v, t]); return this; }
}
export class FakeNode { connect<T>(n: T) { return n; } }
export class FakeOsc extends FakeNode { type = "sine"; frequency = new FakeParam(); started: number[] = []; stopped: number[] = []; start(t: number) { this.started.push(t); } stop(t: number) { this.stopped.push(t); } }
export class FakeGain extends FakeNode { gain = new FakeParam(); }
export class FakeFilter extends FakeNode { type = ""; Q = { value: 1 }; frequency = new FakeParam(); }
export class FakeSrc extends FakeNode { buffer: unknown = null; connect<T>(n: T) { return n; } started: number[] = []; start(t: number) { this.started.push(t); } }

export class FakeCtx {
  state: "running" | "suspended" | "closed" = "running";
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  oscillators: FakeOsc[] = [];
  gains: FakeGain[] = [];
  sources: FakeSrc[] = [];
  filters: FakeFilter[] = [];
  compressors = 0;
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });
  createOscillator() { const o = new FakeOsc(); this.oscillators.push(o); return o; }
  createGain() { const g = new FakeGain(); this.gains.push(g); return g; }
  createBiquadFilter() { const f = new FakeFilter(); this.filters.push(f); return f; }
  createBufferSource() { const s = new FakeSrc(); this.sources.push(s); return s; }
  createBuffer(_c: number, len: number) { return { length: len, getChannelData: () => new Float32Array(len) }; }
  createDynamicsCompressor() { this.compressors++; return new FakeNode(); }
  /** Everything the engine scheduled. */
  get scheduled() { return this.oscillators.length + this.sources.filter((s) => ((s.buffer as { length?: number } | null)?.length ?? 0) > 1).length; }
  /** The silent one-frame buffer used to unlock Safari and iPhone. */
  get primers() { return this.sources.filter((s) => ((s.buffer as { length?: number } | null)?.length ?? 0) === 1).length; }
}

export const fake = () => new FakeCtx() as unknown as FakeCtx & BaseAudioContext;
