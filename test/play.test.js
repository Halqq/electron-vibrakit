'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const haptics = require('..')

// Shakes the trackpad, if there is one. Everywhere else the same calls have to be harmless.
const isSupported = haptics.isSupported()

const seconds = async action => {
  const start = performance.now()
  await action()
  return (performance.now() - start) / 1000
}

test('the native module loads on a Mac', { skip: process.platform !== 'darwin' }, () => {
  assert.notEqual(require('../lib/native'), null)
})

test('the presets are the ones VibraKit has', { skip: process.platform !== 'darwin' }, () => {
  assert.deepEqual(Object.keys(haptics.presets).sort(), Object.keys(require('../lib/native').presets()).sort())
})

test('VibraKit understands every preset', async () => {
  // Cut short right away: this is about reading them, not about feeling them all.
  for (const name of Object.keys(haptics.presets)) {
    const ending = haptics.play(name, { intensity: 0.3 })
    haptics.stop()
    await ending
  }
})

test('play ends with the pattern', async () => {
  const time = await seconds(() => haptics.play([{ intensity: 0.4 }, { time: 0.2, intensity: 0.4 }]))
  if (isSupported) assert.ok(time > 0.19 && time < 0.6, `took ${time} s`)
})

test('another pattern, or stop, ends the one that is playing', async () => {
  const buzz = [{ duration: 5, intensity: 0.2 }]
  assert.ok(await seconds(() => { const first = haptics.play(buzz); haptics.play('selection'); return first }) < 1)
  assert.ok(await seconds(() => { const only = haptics.play(buzz); haptics.stop(); return only }) < 1)
})

test('what comes last wins', async () => {
  // The first one starts and is cut short at once; the second one plays to its end.
  const endings = []
  const long = haptics.play([{ duration: 5, intensity: 0.2 }]).then(() => endings.push('long'))
  const short = haptics.play([{ intensity: 0.3 }, { time: 0.15, intensity: 0.3 }]).then(() => endings.push('short'))
  const time = await seconds(() => Promise.all([long, short]))
  assert.deepEqual(endings, ['long', 'short'])
  if (isSupported) assert.ok(time > 0.1 && time < 0.5, `took ${time} s`)
})

test('a repeating pattern ends when told to', async () => {
  const ending = haptics.play('selection', { every: 0.1 })
  setTimeout(() => haptics.stop(), 250)
  const time = await seconds(() => ending)
  if (isSupported) assert.ok(time > 0.2 && time < 1, `took ${time} s`)
})

test('a mistake is thrown on the spot, on any system', () => {
  assert.throws(() => haptics.play('sucess'), TypeError)
  assert.throws(() => haptics.play('success', { intensity: 'loud' }), /intensity/)
  assert.throws(() => haptics.play('success', { every: 0 }), /every/)
})

test('vibrate says whether it can', () => {
  assert.equal(haptics.vibrate([40, 40, 40]), isSupported)
  assert.equal(haptics.vibrate(0), isSupported)
})

test('expose belongs in Electron', () => {
  assert.throws(() => haptics.expose(), /main process of an Electron app/)
})

test('it can be imported by name', async () => {
  const { play, presets, default: all } = await import('../index.js')
  assert.equal(play, haptics.play)
  assert.equal(presets, haptics.presets)
  assert.equal(all, haptics)
})
