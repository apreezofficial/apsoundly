# apsoundly

**Tiny, zero-dependency UI sound effects for the web.** Clicks, hovers, success, errors, notifications and more, synthesized in the browser with Web Audio. No audio files to download, no dependencies, about 6 KB gzipped.

> Created after repeating the same click, hover and success sounds across 6 or 7 projects. Write it once, install it everywhere.

- **37 sounds** in 8 categories, from `click` and `hover` to `cash`, `scan` and `levelUp`
- **6 sound packs** that re-colour everything at once: `classic`, `soft`, `crisp`, `retro`, `glass`, `wood`
- **Zero wiring:** `sounds.attach()` gives every button and link a sound, and `data-sound` attributes pick specific ones
- **React and Next.js** bindings (App Router ready), plus a one-line CDN script for plain HTML
- **Safe by default:** SSR-safe, respects the browser's audio-unlock rules, remembers the user's mute choice
- **TypeScript** types included, and your own sounds can use the same building blocks as the built-in ones

A landing page that lets you hear and see every sound lives in [`docs/`](docs), and the full documentation with live sound buttons is at [`docs/docs/`](docs/docs/). Run them with `npm run site` (http://localhost:4173, then open `/docs/`), or serve the folder on GitHub Pages.

## Install

```bash
npm i github:apreezofficial/apsoundly
```

No build tools needed: the compiled package is in the repository. Or use a single script tag:

```html
<script src="https://cdn.jsdelivr.net/gh/apreezofficial/apsoundly@main/dist/apsoundly.global.js"></script>
<script>
  const sounds = Apsoundly.createSounds();
  sounds.attach({ hover: true });               // buttons and links now click and hover
  document.querySelector("#save").onclick = () => sounds.play("success");
</script>
```

## Quick start

### Vanilla JS, Vue, Svelte, anything

```js
import { sounds } from "apsoundly";

sounds.attach();            // every button and link clicks
sounds.play("success");     // play on demand
sounds.setPack("soft");     // classic | soft | crisp | retro | glass | wood
sounds.setVolume(0.4);      // 0..1
sounds.mute();              // remembered across visits
```

### React

```tsx
import { SoundsProvider, SoundToggle, useSounds } from "apsoundly/react";

export default function App() {
  return (
    <SoundsProvider attach={{ hover: true }}>
      <Checkout />
      <SoundToggle className="mute" />
    </SoundsProvider>
  );
}

function Checkout() {
  const sounds = useSounds();
  return <button onClick={() => sounds.play("success")}>Pay</button>;
}
```

Hooks: `useSounds()`, `useMuted()`, `useVolume()`, `usePack()`. `SoundToggle` is an unstyled, accessible mute button.

### Next.js (App Router)

`apsoundly/react` is already marked `"use client"`, so you can use it straight from a Server Component layout:

```tsx
// app/layout.tsx
import { SoundsProvider } from "apsoundly/react";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SoundsProvider>{children}</SoundsProvider>
      </body>
    </html>
  );
}
```

## Choose sounds in your markup

`attach()` needs no changes to your HTML. Use attributes when a control should sound different:

```html
<button>Save</button>                              <!-- plays "click" -->
<button data-sound="add">Add to cart</button>      <!-- plays "add" -->
<button data-sound="off">Silent</button>           <!-- no sound -->
<nav data-sound="off"> ... </nav>                  <!-- silences everything inside -->
<a href="/menu" data-sound-hover="tick">Menu</a>   <!-- its own hover sound (needs { hover: true }) -->
```

Text fields are left quiet on purpose. Hover sounds never play on touch screens. Keyboard users get the click sound on Enter and Space.

## The sounds

**Clicks** (9)

| Name | What it is |
| --- | --- |
| `click` | A short, dry button press. The default for every button. |
| `tick` | A light, high tick. Good for steppers and list selection. |
| `tap` | A soft, rounded tap that feels at home on touch screens. |
| `pop` | A bubbly pop. Friendly confirmation for small actions. |
| `toggle` | Two quick blips for a switch that changes state. |
| `toggleOn` | Rising blip pair: something was switched on. |
| `toggleOff` | Falling blip pair: something was switched off. |
| `typing` | A keystroke with natural variation. Different every time. |
| `spinTick` | A fast mechanical tick for wheels and counters. |

**Hover** (1)

| Name | What it is |
| --- | --- |
| `hover` | A barely-there tick when the pointer enters a control. |

**Feedback** (5)

| Name | What it is |
| --- | --- |
| `success` | A bright four-note rise. The job is done. |
| `error` | Two low buzzes. Something went wrong. |
| `warning` | Two even beeps then a lower one. Pay attention. |
| `info` | A gentle two-note nudge for neutral messages. |
| `confirm` | A quick rising pair. Saved, sent, done. |

**Notifications** (6)

| Name | What it is |
| --- | --- |
| `notify` | A pleasant two-bell chime for any new notification. |
| `message` | An upward whoop, like a message leaving. |
| `received` | Two soft notes, falling. A reply arrived. |
| `bell` | A service bell, struck twice. Order up. |
| `newOrder` | A two-note bell that is hard to miss. |
| `delivery` | Two horn beeps and an arrival ding. |

**Motion** (5)

| Name | What it is |
| --- | --- |
| `whoosh` | A rising rush of air for big transitions. |
| `open` | Rising air and tone. A panel, modal or drawer opens. |
| `close` | Falling air and tone. The panel closes. |
| `swipe` | A short bright swish for swipes and dismissals. |
| `drop` | A low thud. Something landed in place. |

**Commerce** (5)

| Name | What it is |
| --- | --- |
| `add` | A rising double pop. Added to the cart. |
| `remove` | A falling blip. Taken away. |
| `cash` | A drawer snap and two bright rings. Cha-ching. |
| `coin` | A two-note arcade coin. Points, rewards, credits. |
| `scan` | The sharp single beep of a scanner reading a code. |

**Games** (4)

| Name | What it is |
| --- | --- |
| `win` | A five-note fanfare with a shimmer on top. |
| `lose` | Four notes stepping down. Better luck next time. |
| `levelUp` | A fast six-note climb ending in a bell. |
| `countdown` | A crisp beep for each second counted down. |

**Security** (2)

| Name | What it is |
| --- | --- |
| `lock` | A falling click and a dull clunk. Locked. |
| `unlock` | A rising click and a bright note. Unlocked. |

## Sound packs

A pack re-colours the whole catalog (pitch, length, loudness, waveform) with one call: `sounds.setPack("soft")`.

| Pack | Feel |
| --- | --- |
| `classic` | The original set: bright, friendly and a little retro. |
| `soft` | Rounded sine tones with a gentle fade-in. Easy on the ears for all-day apps. |
| `crisp` | Higher, shorter and sharper. Snappy dashboards and tools. |
| `retro` | Pure square waves. Arcade and 8-bit flavour. |
| `glass` | High, airy sines that ring a little longer. |
| `wood` | Low, short and warm. Feels like tapping a desk. |

## API

```ts
const sounds = createSounds({ volume: 0.55, pack: "classic", persist: true, storageKey: "apsoundly", throttleMs: 35 });
```

| Call | What it does |
| --- | --- |
| `play(name, { volume, pitch, delay }?)` | Play a sound. Returns `false` if skipped (muted, unknown name, throttled, or audio not unlocked yet). |
| `attach(root?, { click, hover, keyboard, selector }?)` | Auto-bind sounds to controls. Returns a function that detaches it. |
| `mute()` / `unmute()` / `toggleMuted()` / `isMuted()` | The mute switch, saved in `localStorage`. |
| `setVolume(0..1)` / `getVolume()` | Master volume. |
| `setPack(name)` / `getPack()` | Switch pack. Throws a clear error on an unknown name. |
| `register(name, { run, category?, label?, description?, duration? })` | Add your own sound. |
| `list()` / `has(name)` | Every sound with its category and description. |
| `speak(text)` | Read text aloud with the browser voice. Respects mute. |
| `subscribe(fn)` | Be told when mute, volume or pack change (works with `useSyncExternalStore`). |
| `unlock()` / `destroy()` | Allow audio from a gesture / release the audio context. |

Options for `attach`: `click` (`true`, `false`, or the default sound name), `hover` (`false` by default, `true` or a sound name), `keyboard` (default `true`), `selector` (which elements count as controls).

### Your own sounds

```js
sounds.register("levelDone", {
  category: "games",
  label: "Level done",
  description: "Two rising notes.",
  run: (e) => {
    e.tone({ f: 523, d: 0.12 });                          // frequency, duration
    e.tone({ f: 784, t: 0.1, d: 0.3, type: "triangle" }); // t = start offset
    e.bell(1568, 0.25, 0.8);                              // struck-metal bell
    e.noise({ from: 300, to: 3000, d: 0.2 });             // swept noise
  },
});
sounds.play("levelDone");
```

Tones follow the active pack automatically.

### Render a sound to a buffer

Pass your own context, for example an `OfflineAudioContext`, to render a sound without playing it. The landing page uses this to draw each waveform:

```js
const ctx = new OfflineAudioContext(1, 22050, 22050);
createSounds({ context: ctx, persist: false }).play("success");
const buffer = await ctx.startRendering();
```

## Good to know

- **Browsers keep audio locked until the first tap or key press.** `attach()` and `SoundsProvider` unlock it for you. Before that, `play()` returns `false` instead of queuing sounds that would all fire at once.
- **Give users a way to mute.** Use `SoundToggle`, or `mute()`/`unmute()` from your own button. The choice is remembered.
- **Server rendering is safe.** Nothing touches `window` or the audio context until the first `play()`.
- **Overlapping sounds don't clip:** the output goes through a compressor, and the same sound is throttled (35 ms by default).
- **One player per page** is the norm. `import { sounds } from "apsoundly"` is a ready-made shared one, and the React hooks use it unless you pass a provider.

## Troubleshooting: no sound

Ask the player what it sees:

```js
sounds.status();
// { supported: true, state: "running", unlocked: true, muted: false, volume: 0.55, pack: "classic" }
```

| What you see | Why, and the fix |
| --- | --- |
| `state: "none"` or `unlocked: false` | Nothing has been tapped yet. Browsers keep audio locked until a tap, click or key press. `attach()` and `SoundsProvider` unlock it for you. |
| `state: "suspended"` or `"interrupted"` | The browser has not allowed audio yet (or Safari paused it). Tap again. |
| `muted: true` | The user, or an earlier visit, muted it. It is saved in `localStorage`. Call `sounds.unmute()` or clear the `apsoundly` key. |
| `volume: 0` | The saved volume is zero. Call `sounds.setVolume(0.55)`. |
| `supported: false` | This browser has no Web Audio. |
| All fine, still silent | **iPhone:** switch off the silent (ring) switch, since Web Audio follows it. Also check the device volume, the tab is not muted, and Bluetooth output. |

## Development

```bash
npm install
npm test          # vitest: engine, DOM binding, React bindings, built package
npm run build     # tsup: ESM, CJS, types and the browser bundle; copies it into docs/
npm run site      # serve the landing page on http://localhost:4173
```

The built `dist/` is committed so that `npm i github:...` works without a build step; CI checks it is up to date.

## License

MIT
