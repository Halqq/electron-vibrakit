'use strict'

const { toAHAP, fromVibration } = require('./lib/patterns')
const native = require('./lib/native')
const presets = require('./lib/presets.json')

/** Settles the promise of what is playing, when its time is up or something else comes first. */
let finish = null
/** Seconds the last tap takes to be felt. Without them, a script that ends in a vibration would be gone before it. */
const TAIL = 0.05

function play (pattern, { intensity = 1, every } = {}) {
  // Checked on every system, so a typo shows up on the Windows machine it was written on.
  const ahap = JSON.stringify(toAHAP(pattern, presets))
  if (!Number.isFinite(intensity)) throw new TypeError(`intensity must be a number from 0 to 1, not ${intensity}`)
  if (every !== undefined && !(every > 0)) throw new TypeError(`every must be a number of seconds, not ${every}`)

  finish?.()
  if (!isSupported()) return Promise.resolve()
  const seconds = native.play(ahap, intensity, every)
  return new Promise(resolve => {
    // What repeats has no end of its own.
    const timer = every === undefined && setTimeout(() => finish(), (seconds + TAIL) * 1000)
    finish = () => {
      clearTimeout(timer)
      finish = null
      resolve()
    }
  })
}

function stop () {
  finish?.()
  native?.stop()
}

function vibrate (pattern) {
  const events = fromVibration(pattern)
  if (events.length) play(events)
  else stop()
  return isSupported()
}

function isSupported () {
  return native?.isSupported() ?? false
}

function prepare () {
  native?.prepare()
}

function expose (options) {
  require('./lib/expose')(module.exports, options)
}

module.exports = { play, stop, vibrate, isSupported, prepare, expose, presets }
