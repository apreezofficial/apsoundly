"use client";
'use strict';

var react = require('react');
var apsoundly = require('apsoundly');

// src/react.tsx
var Ctx = react.createContext(null);
function SoundsProvider({ children, options, instance, attach = true }) {
  const [player] = react.useState(() => instance ?? apsoundly.createSounds(options));
  const hover = typeof attach === "object" ? attach.hover : void 0;
  const click = typeof attach === "object" ? attach.click : void 0;
  const keyboard = typeof attach === "object" ? attach.keyboard : void 0;
  const selector = typeof attach === "object" ? attach.selector : void 0;
  react.useEffect(() => {
    if (attach === false) return;
    return player.attach(document, { hover, click, keyboard, selector });
  }, [player, attach === false, hover, click, keyboard, selector]);
  return react.createElement(Ctx.Provider, { value: player }, children);
}
function useSounds() {
  return react.useContext(Ctx) ?? apsoundly.sounds;
}
function useMuted() {
  const s = useSounds();
  const muted = react.useSyncExternalStore(s.subscribe, s.isMuted, () => false);
  return [muted, (v) => v ? s.mute() : s.unmute()];
}
function useVolume() {
  const s = useSounds();
  const v = react.useSyncExternalStore(s.subscribe, s.getVolume, () => 0.55);
  return [v, s.setVolume];
}
function usePack() {
  const s = useSounds();
  const p = react.useSyncExternalStore(s.subscribe, s.getPack, () => "classic");
  return [p, s.setPack];
}
function SoundToggle({ className, children }) {
  const s = useSounds();
  const [muted] = useMuted();
  return react.createElement(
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

exports.SoundToggle = SoundToggle;
exports.SoundsProvider = SoundsProvider;
exports.useMuted = useMuted;
exports.usePack = usePack;
exports.useSounds = useSounds;
exports.useVolume = useVolume;
