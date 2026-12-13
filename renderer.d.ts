import type { HapticPattern, Playable, PlayOptions, PresetName } from './index'

/** What `expose()` puts in the pages of a window. The trackpad lives in the main process, so every answer is a promise. */
export interface RendererHaptics {
  /** Resolves when the pattern is over, or when something else cut it short. */
  play (pattern: Playable, options?: PlayOptions): Promise<void>
  stop (): Promise<void>
  vibrate (pattern: number | number[]): Promise<boolean>
  isSupported (): Promise<boolean>
  presets (): Promise<Record<PresetName, HapticPattern>>
}

declare global {
  interface Window { haptics: RendererHaptics }
  const haptics: RendererHaptics
}
