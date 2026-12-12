import { createSounds } from "./engine";

export { createSounds } from "./engine";
export type { PlayOptions, SoundInfo, Sounds, SoundsOptions, SoundsStatus, SpeakOptions } from "./engine";
export { SOUNDS } from "./catalog";
export type { Category, Env, Fx, NoiseSpec, SoundDef, SoundName, ToneSpec } from "./catalog";
export { PACKS } from "./packs";
export type { Pack, PackName } from "./packs";
export { attachDom, DEFAULT_SELECTOR } from "./dom";
export type { AttachOptions } from "./dom";

/** A ready-to-use shared player: `import { sounds } from "apsoundly"`. Safe to import on the server. */
export const sounds = createSounds();
