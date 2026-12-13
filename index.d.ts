import type { Session } from 'electron'

/** Vibrates the trackpad of a Mac, with or without a finger on it. On any other system every call does nothing. */

/** Small touches, then vibrations of the kind you pick for a ringtone. */
export type PresetName =
  | 'light' | 'medium' | 'heavy' | 'soft' | 'rigid' | 'selection' | 'success' | 'warning' | 'error'
  | 'accent' | 'alert' | 'heartbeat' | 'quick' | 'rapid' | 'sos' | 'staccato' | 'symphony' | 'ring' | 'knock' | 'gallop' | 'riser'

export interface HapticEvent {
  /** Seconds from the start of the pattern. 0 if left out. */
  time?: number
  /** Seconds it lasts. Left out, it is a single tap. */
  duration?: number
  /** How strong it is, from 0 to 1. 1 if left out. */
  intensity?: number
  /** How crisp it feels, from 0 (a dull thud) to 1 (a sharp click). 0.5 if left out. */
  sharpness?: number
}

/** Changes the whole pattern as it plays: `intensity` multiplies the one of every event, `sharpness` is added to it. */
export interface HapticCurve {
  parameter: 'intensity' | 'sharpness'
  /** Seconds from the start of the pattern. 0 if left out. */
  time?: number
  /** Times are seconds from the start of the curve. Values in between are interpolated, and the last one stays. */
  points: Array<{ time: number, value: number }>
}

export interface HapticPattern {
  events: HapticEvent[]
  curves?: HapticCurve[]
}

/** The contents of an AHAP file, the format of Core Haptics. Sounds in it are skipped. */
export interface AHAP {
  Pattern: object[]
}

export type Playable = PresetName | HapticEvent[] | HapticPattern | AHAP

export interface PlayOptions {
  /** Scales the whole pattern, from 0 to 1. 1 if left out. */
  intensity?: number
  /** Starts the pattern over every so many seconds, until `stop()` or another pattern. */
  every?: number
}

/**
 * Plays a pattern, cutting short the one that is playing.
 * Resolves when it is over, or when something else cut it short.
 */
export function play (pattern: Playable, options?: PlayOptions): Promise<void>

export function stop (): void

/** `navigator.vibrate` for the main process: milliseconds of vibration and of rest, in turns. Returns whether it can vibrate. */
export function vibrate (pattern: number | number[]): boolean

/** Whether this computer has a trackpad that can vibrate. */
export function isSupported (): boolean

/** Wakes the motor up ahead of time, so that the first vibration starts without delay. */
export function prepare (): void

/**
 * Gives the pages of your windows `window.haptics`, and a `navigator.vibrate` that works.
 * Call it once in the main process, at the top, before any window opens. It needs nothing in your own preload script.
 */
export function expose (options?: {
  /** The session of the windows that get it. The default one if left out. */
  session?: Session
}): void

/** Every preset as data, to draw, or to change and play. */
export const presets: Readonly<Record<PresetName, HapticPattern>>
