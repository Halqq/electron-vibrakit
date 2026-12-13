'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const { toAHAP, fromVibration } = require('../lib/patterns')
const presets = require('../lib/presets.json')

const ahap = pattern => toAHAP(pattern, presets)

test('an event with a duration is continuous, one without is a tap', () => {
  const [tap, buzz] = ahap([{}, { time: 0.1, duration: 0.5, intensity: 0.8, sharpness: 0.3 }]).Pattern.map(item => item.Event)
  assert.deepEqual(tap, {
    Time: 0,
    EventType: 'HapticTransient',
    EventParameters: [{ ParameterID: 'HapticIntensity', ParameterValue: 1 }, { ParameterID: 'HapticSharpness', ParameterValue: 0.5 }]
  })
  assert.equal(buzz.EventType, 'HapticContinuous')
  assert.equal(buzz.EventDuration, 0.5)
})

test('curves come after the events', () => {
  const { Pattern } = ahap({ events: [{ duration: 1 }], curves: [{ parameter: 'intensity', points: [{ time: 0, value: 0 }, { time: 1, value: 1 }] }] })
  assert.deepEqual(Pattern[1], {
    ParameterCurve: {
      ParameterID: 'HapticIntensityControl',
      Time: 0,
      ParameterCurveControlPoints: [{ Time: 0, ParameterValue: 0 }, { Time: 1, ParameterValue: 1 }]
    }
  })
})

test('a preset goes by its name, and AHAP goes as it is', () => {
  assert.equal(ahap('success').Pattern.length, 2)
  const file = { Version: 1, Pattern: [] }
  assert.equal(ahap(file), file)
})

test('nonsense is refused with a reason', () => {
  assert.throws(() => ahap('sucess'), /No preset is called "sucess"/)
  assert.throws(() => ahap('toString'), /No preset/)
  assert.throws(() => ahap(undefined), /A pattern is/)
  assert.throws(() => ahap(42), /A pattern is/)
  assert.throws(() => ahap([{ time: '1' }]), /time must be a number/)
  assert.throws(() => ahap([{ intensity: NaN }]), /intensity must be a number/)
  assert.throws(() => ahap({ events: [], curves: [{ parameter: 'volume', points: [] }] }), /"intensity" or "sharpness"/)
  assert.throws(() => ahap({ events: [], curves: [{ parameter: 'sharpness' }] }), /needs points/)
})

test('navigator.vibrate: vibration and rest, in turns', () => {
  assert.deepEqual(fromVibration([200, 100, 300]), [{ time: 0, duration: 0.2 }, { time: 0.30000000000000004, duration: 0.3 }])
  assert.deepEqual(fromVibration(500), [{ time: 0, duration: 0.5 }])
})

test('navigator.vibrate: short ones are taps, harder the longer they are', () => {
  const [[light], [firm]] = [fromVibration(10), fromVibration(30)]
  assert.equal(light.duration, undefined)
  assert.equal(light.intensity, 0.5)
  assert.equal(firm.intensity, 1)
})

test('navigator.vibrate: nothing to play, and more than browsers allow', () => {
  for (const nothing of [0, [], [0], [0, 100], 'x', undefined, -5]) assert.deepEqual(fromVibration(nothing), [])
  assert.equal(fromVibration(60_000)[0].duration, 10)
  assert.equal(fromVibration(Array(500).fill(50)).length, 50)
})
