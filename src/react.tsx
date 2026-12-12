import { createContext, createElement, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
// The core is imported by name (not by path) so the React bindings and your own `import { sounds } from "apsoundly"`
// share one player, one mute switch and one set of settings.
import { createSounds, sounds as shared, type AttachOptions, type PackName, type Sounds, type SoundsOptions } from "apsoundly";

const Ctx = createContext<Sounds | null>(null);

export interface SoundsProviderProps {
  children?: ReactNode;
  /** Options for the player this provider creates. */
  options?: SoundsOptions;
  /** Use an existing player instead of creating one. */
  instance?: Sounds;
  /** Auto-bind click (and optionally hover) sounds to every control. Default true. Pass `false` to wire sounds yourself. */
  attach?: boolean | AttachOptions;
}

/** Put this once near the root. Every button and link below it gets a click sound, with no other changes. */
export function SoundsProvider({ children, options, instance, attach = true }: SoundsProviderProps) {
  const [player] = useState<Sounds>(() => instance ?? createSounds(options));
  const hover = typeof attach === "object" ? attach.hover : undefined;
  const click = typeof attach === "object" ? attach.click : undefined;
  const keyboard = typeof attach === "object" ? attach.keyboard : undefined;
  const selector = typeof attach === "object" ? attach.selector : undefined;
  useEffect(() => {
    if (attach === false) return;
    return player.attach(document, { hover, click, keyboard, selector });
  }, [player, attach === false, hover, click, keyboard, selector]); // eslint-disable-line react-hooks/exhaustive-deps
  return createElement(Ctx.Provider, { value: player }, children);
}

/** The player from the nearest provider, or the shared one if there is no provider. */
export function useSounds(): Sounds {
  return useContext(Ctx) ?? shared;
}

/** `[muted, setMuted]`. Re-renders when the mute switch changes anywhere. */
export function useMuted(): readonly [boolean, (muted: boolean) => void] {
  const s = useSounds();
  const muted = useSyncExternalStore(s.subscribe, s.isMuted, () => false);
  return [muted, (v: boolean) => (v ? s.mute() : s.unmute())] as const;
}

export function useVolume(): readonly [number, (volume: number) => void] {
  const s = useSounds();
  const v = useSyncExternalStore(s.subscribe, s.getVolume, () => 0.55);
  return [v, s.setVolume] as const;
}

export function usePack(): readonly [PackName, (pack: PackName) => void] {
  const s = useSounds();
  const p = useSyncExternalStore(s.subscribe, s.getPack, () => "classic" as PackName);
  return [p, s.setPack] as const;
}

export interface SoundToggleProps {
  className?: string;
  /** Replace the default label. Receives the current muted state. */
  children?: (muted: boolean) => ReactNode;
}

/** An unstyled mute button. Style it with `className`. */
export function SoundToggle({ className, children }: SoundToggleProps) {
  const s = useSounds();
  const [muted] = useMuted();
  return createElement(
    "button",
    {
      type: "button",
      className,
      "data-sound": "off",
      "aria-pressed": !muted,
      "aria-label": muted ? "Turn sounds on" : "Turn sounds off",
      onClick: () => {
        const nowMuted = s.toggleMuted();
        if (!nowMuted) setTimeout(() => s.play("pop"), 30); // confirm they are back on
      },
    },
    children ? children(muted) : muted ? "Sounds off" : "Sounds on",
  );
}
