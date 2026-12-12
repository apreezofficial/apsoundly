import * as react from 'react';
import { ReactNode } from 'react';
import { SoundsOptions, Sounds, AttachOptions, PackName } from 'apsoundly';

interface SoundsProviderProps {
    children?: ReactNode;
    /** Options for the player this provider creates. */
    options?: SoundsOptions;
    /** Use an existing player instead of creating one. */
    instance?: Sounds;
    /** Auto-bind click (and optionally hover) sounds to every control. Default true. Pass `false` to wire sounds yourself. */
    attach?: boolean | AttachOptions;
}
/** Put this once near the root. Every button and link below it gets a click sound, with no other changes. */
declare function SoundsProvider({ children, options, instance, attach }: SoundsProviderProps): react.FunctionComponentElement<react.ProviderProps<Sounds | null>>;
/** The player from the nearest provider, or the shared one if there is no provider. */
declare function useSounds(): Sounds;
/** `[muted, setMuted]`. Re-renders when the mute switch changes anywhere. */
declare function useMuted(): readonly [boolean, (muted: boolean) => void];
declare function useVolume(): readonly [number, (volume: number) => void];
declare function usePack(): readonly [PackName, (pack: PackName) => void];
interface SoundToggleProps {
    className?: string;
    /** Replace the default label. Receives the current muted state. */
    children?: (muted: boolean) => ReactNode;
}
/** An unstyled mute button. Style it with `className`. */
declare function SoundToggle({ className, children }: SoundToggleProps): react.DetailedReactHTMLElement<{
    type: string;
    className: string | undefined;
    "data-sound": string;
    "aria-pressed": boolean;
    "aria-label": string;
    onClick: () => void;
}, HTMLElement>;

export { SoundToggle, SoundsProvider, useMuted, usePack, useSounds, useVolume };
export type { SoundToggleProps, SoundsProviderProps };
