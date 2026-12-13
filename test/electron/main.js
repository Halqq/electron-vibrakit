'use strict'

// Runs in a real Electron: npm run test:electron
const assert = require('node:assert/strict')
const path = require('node:path')
const { app, BrowserWindow, session } = require('electron')
const haptics = require('../..')

haptics.expose()

// Counts how often the trackpad is told to stop, to see whether pages clean up after themselves.
let stops = 0
const stop = haptics.stop
haptics.stop = () => { stops += 1; stop() }

async function open (webPreferences) {
  const window = new BrowserWindow({ show: false, webPreferences })
  await window.loadFile(path.join(__dirname, 'page.html'))
  /** Runs in the page. The second argument plays the part of someone clicking. */
  const run = (code, isClick = false) => window.webContents.executeJavaScript(`(async () => { ${code} })()`, isClick)
  return { window, run }
}

const tests = {
  async 'a page in a sandbox, with a strict policy and no Node, gets haptics' () {
    const { run } = await open()
    assert.deepEqual(await run('return [typeof require, typeof haptics, typeof haptics.play]'), ['undefined', 'object', 'function'])
    assert.equal(await run('return haptics.isSupported()'), haptics.isSupported())
    assert.deepEqual(await run('return haptics.presets()'), haptics.presets)
  },

  async 'it plays, and knows when it is over' () {
    const { run } = await open()
    const time = await run('const start = performance.now(); await haptics.play("success"); return performance.now() - start')
    if (haptics.isSupported()) assert.ok(time > 120 && time < 600, `took ${time} ms`)
    await run('await haptics.play([{ time: 0 }, { time: 0.05, duration: 0.1, sharpness: 0.2 }], { intensity: 0.5 })')
  },

  async 'a mistake comes back to the page' () {
    const { run } = await open()
    assert.match(await run('return haptics.play("sucess").catch(error => error.message)'), /No preset is called "sucess"/)
  },

  async 'navigator.vibrate works, after a click' () {
    const { run } = await open()
    assert.equal(await run('return navigator.vibrate(50)'), false)
    assert.equal(await run('return navigator.vibrate([30, 30, 30])', true), true)
    assert.equal(await run('return navigator.vibrate.name'), 'vibrate')
  },

  async 'a repeating pattern ends with its page' () {
    for (const leave of [page => page.window.webContents.reload(), page => page.window.destroy()]) {
      const page = await open()
      page.run('haptics.play("selection", { every: 0.1 }).catch(() => {}); return 1')
      await new Promise(resolve => setTimeout(resolve, 300))
      stops = 0
      leave(page)
      await new Promise(resolve => setTimeout(resolve, 500))
      assert.equal(stops, 1)
    }
  },

  async 'a short one is left to finish' () {
    const page = await open()
    await page.run('await haptics.play("light")')
    stops = 0
    page.window.destroy()
    await new Promise(resolve => setTimeout(resolve, 200))
    assert.equal(stops, 0)
  },

  async 'other sessions only get it when asked' () {
    const other = session.fromPartition('other')
    const without = await open({ session: other })
    assert.equal(await without.run('return typeof haptics'), 'undefined')
    haptics.expose({ session: other })
    const having = await open({ session: other })
    assert.equal(await having.run('return typeof haptics'), 'object')
  },

  async 'old apps without context isolation work too' () {
    const { run } = await open({ contextIsolation: false, sandbox: false })
    assert.equal(await run('return haptics.isSupported()'), haptics.isSupported())
    assert.equal(await run('return navigator.vibrate(10)', true), true)
  }
}

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  console.log(`Electron ${process.versions.electron}, ${process.platform} ${process.arch}, trackpad: ${haptics.isSupported()}`)
  let failures = 0
  for (const [name, test] of Object.entries(tests)) {
    try {
      await test()
      console.log('  ok  ', name)
    } catch (error) {
      failures += 1
      console.log(' FAIL ', name, '\n', error)
    }
    for (const window of BrowserWindow.getAllWindows()) window.destroy()
  }
  console.log(failures ? `${failures} FAILED` : 'all passed')
  app.exit(failures ? 1 : 0)
})
