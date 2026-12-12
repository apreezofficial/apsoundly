"use client";
import { createContext, useState, useEffect, createElement, useContext, useSyncExternalStore } from 'react';
import { createSounds, sounds } from 'apsoundly';

// src/react.tsx
var Ctx = createContext(null);
function SoundsProvider({ children, options, instance, attach = true }) {
  const [player] = useState(() => instance ?? createSounds(options));
  const hover = typeof attach === "object" ? attach.hover : void 0;
  const click = typeof attach === "object" ? attach.click : void 0;
  const keyboard = typeof attach === "object" ? attach.keyboard : void 0;
  const selector = typeof attach === "object" ? attach.selector : void 0;
  useEffect(() => {
    if (attach === false) return;
    return player.attach(document, { hover, click, keyboard, selector });
  }, [player, attach === false, hover, click, keyboard, selector]);
  return createElement(Ctx.Provider, { value: player }, children);
}
function useSounds() {
  return useContext(Ctx) ?? sounds;
}
function useMuted() {
  const s = useSounds();
  const muted = useSyncExternalStore(s.subscribe, s.isMuted, () => false);
  return [muted, (v) => v ? s.mute() : s.unmute()];
}
function useVolume() {
  const s = useSounds();
  const v = useSyncExternalStore(s.subscribe, s.getVolume, () => 0.55);
  return [v, s.setVolume];
}
function usePack() {
  const s = useSounds();
  const p = useSyncExternalStore(s.subscribe, s.getPack, () => "classic");
  return [p, s.setPack];
}
function SoundToggle({ className, children }) {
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
        if (!nowMuted) setTimeout(() => s.play("pop"), 30);
      }
    },
    children ? children(muted) : muted ? "Sounds off" : "Sounds on"
  );
}

export { SoundToggle, SoundsProvider, useMuted, usePack, useSounds, useVolume };
