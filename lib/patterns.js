'use strict'

/**
 * Turns anything `play` accepts into AHAP, the format of Core Haptics: the name of a preset, a list of events, events with
 * curves, or AHAP itself.
 */
function toAHAP (pattern, presets) {
  if (typeof pattern === 'string') {
    if (!Object.hasOwn(presets, pattern)) throw new TypeError(`No preset is called "${pattern}". There are: ${Object.keys(presets).join(', ')}`)
    return toAHAP(presets[pattern], presets)
  }
  if (Array.isArray(pattern?.Pattern)) return pattern
  const { events, curves = [] } = Array.isArray(pattern) ? { events: pattern } : pattern ?? {}
  if (!Array.isArray(events) || !Array.isArray(curves)) {
    throw new TypeError('A pattern is the name of a preset, a list of events, an object with events and curves, or an AHAP object')
  }
  return { Version: 1, Pattern: [...events.map(eventToAHAP), ...curves.map(curveToAHAP)] }
}

function eventToAHAP (event) {
  const { time = 0, duration = 0, intensity = 1, sharpness = 0.5 } = event ?? {}
  for (const [name, value] of Object.entries({ time, duration, intensity, sharpness })) number(value, name)
  return {
    Event: {
      Time: time,
      EventType: duration > 0 ? 'HapticContinuous' : 'HapticTransient',
      ...(duration > 0 && { EventDuration: duration }),
      EventParameters: [
        { ParameterID: 'HapticIntensity', ParameterValue: intensity },
        { ParameterID: 'HapticSharpness', ParameterValue: sharpness }
      ]
    }
  }
}

const CURVES = { intensity: 'HapticIntensityControl', sharpness: 'HapticSharpnessControl' }

function curveToAHAP (curve) {
  const { parameter, time = 0, points } = curve ?? {}
  if (!Object.hasOwn(CURVES, parameter)) throw new TypeError(`A curve changes "intensity" or "sharpness", not "${parameter}"`)
  if (!Array.isArray(points)) throw new TypeError('A curve needs points, each with a time and a value')
  return {
    ParameterCurve: {
      ParameterID: CURVES[parameter],
      Time: number(time, 'time'),
      ParameterCurveControlPoints: points.map(point => ({ Time: number(point?.time, 'time'), ParameterValue: number(point?.value, 'value') }))
    }
  }
}

function number (value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be a number, not ${value}`)
  return value
}

/**
 * The argument of `navigator.vibrate` as events: milliseconds of vibration and of rest, in turns. It knows nothing of
 * intensity, but everyone writes `vibrate(10)` for a light touch, so the short ones become taps that grow with their length.
 */
function fromVibration (pattern) {
  // The same limits browsers have.
  const turns = [pattern].flat().slice(0, 99).map(turn => Math.min(Math.max(Math.trunc(Number(turn)) || 0, 0), 10_000))
  const events = []
  let time = 0
  turns.forEach((length, index) => {
    if (index % 2 === 0 && length > 0) {
      events.push(length <= LONGEST_TAP ? { time, intensity: 0.25 + 0.75 * length / LONGEST_TAP } : { time, duration: length / 1000 })
    }
    time += length / 1000
  })
  return events
}

const LONGEST_TAP = 30

module.exports = { toAHAP, fromVibration }
