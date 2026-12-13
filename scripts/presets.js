'use strict'

// Writes lib/presets.json with what VibraKit has built in, so that the presets are known, and can be changed, on any system.
const fs = require('node:fs')
const path = require('node:path')
const native = require('../prebuilds/vibrakit.node')

const parameter = (list, id) => list.find(({ ParameterID }) => ParameterID === id)?.ParameterValue
const round = value => Math.round(value * 1e4) / 1e4

function fromAHAP ({ Pattern }) {
  const events = Pattern.filter(item => item.Event).map(({ Event }) => ({
    time: round(Event.Time),
    ...(Event.EventDuration && { duration: round(Event.EventDuration) }),
    intensity: round(parameter(Event.EventParameters, 'HapticIntensity')),
    sharpness: round(parameter(Event.EventParameters, 'HapticSharpness'))
  }))
  const curves = Pattern.filter(item => item.ParameterCurve).map(({ ParameterCurve: curve }) => ({
    parameter: curve.ParameterID === 'HapticIntensityControl' ? 'intensity' : 'sharpness',
    time: round(curve.Time),
    points: curve.ParameterCurveControlPoints.map(point => ({ time: round(point.Time), value: round(point.ParameterValue) }))
  }))
  return { events, ...(curves.length && { curves }) }
}

const presets = Object.fromEntries(Object.entries(native.presets()).map(([name, ahap]) => [name, fromAHAP(JSON.parse(ahap))]))
// The order people expect, which an object from the native side does not promise.
const order = ['light', 'medium', 'heavy', 'soft', 'rigid', 'selection', 'success', 'warning', 'error',
  'accent', 'alert', 'heartbeat', 'quick', 'rapid', 'sos', 'staccato', 'symphony', 'ring', 'knock', 'gallop', 'riser']
const names = [...order.filter(name => name in presets), ...Object.keys(presets).filter(name => !order.includes(name))]

// One event per line: short enough to read, and to see in a diff.
const line = value => JSON.stringify(value).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/},{/g, '}, {')
const block = (key, list) => `    "${key}": [\n${list.map(item => '      ' + line(item)).join(',\n')}\n    ]`
const text = names.map(name => `  "${name}": {\n${Object.entries(presets[name]).map(([key, list]) => block(key, list)).join(',\n')}\n  }`).join(',\n')
fs.writeFileSync(path.join(__dirname, '../lib/presets.json'), `{\n${text}\n}\n`)
console.log(`lib/presets.json: ${names.length} presets`)
