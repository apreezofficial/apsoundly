import type { Fx } from "./catalog";

export interface Pack extends Fx {
  label: string;
  description: string;
}

/** Sound packs recolour the whole catalog at once. Switch with `sounds.setPack("soft")`. */
export const PACKS = {
  classic: { label: "Classic", description: "The original set: bright, friendly and a little retro.", pitch: 1, decay: 1, gain: 1 },
  soft: { label: "Soft", description: "Rounded sine tones with a gentle fade-in. Easy on the ears for all-day apps.", pitch: 0.92, decay: 1.25, gain: 0.8, wave: "sine", attack: 0.02 },
  crisp: { label: "Crisp", description: "Higher, shorter and sharper. Snappy dashboards and tools.", pitch: 1.18, decay: 0.75, gain: 1, wave: "triangle" },
  retro: { label: "Retro", description: "Pure square waves. Arcade and 8-bit flavour.", pitch: 1, decay: 0.8, gain: 0.7, wave: "square" },
  glass: { label: "Glass", description: "High, airy sines that ring a little longer.", pitch: 1.5, decay: 1.6, gain: 0.7, wave: "sine" },
  wood: { label: "Wood", description: "Low, short and warm. Feels like tapping a desk.", pitch: 0.62, decay: 0.6, gain: 1.1, wave: "triangle" },
} as const satisfies Record<string, Pack>;

export type PackName = keyof typeof PACKS;
