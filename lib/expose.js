'use strict'

const path = require('node:path')

const CHANNEL = 'electron-vibrakit'
const PRELOAD = path.join(__dirname, '..', 'preload.js')

const exposed = new WeakSet()
const watched = new WeakSet()
/** The page whose vibration is repeating. It has to end with the page, which may never get to say stop. */
let repeating = null
let isListening = false

/** Gives `window.haptics` and a working `navigator.vibrate` to the pages of a session, and answers them. */
module.exports = function expose (haptics, { session } = {}) {
  const electron = electronMain()
  if (!isListening) {
    isListening = true
    electron.ipcMain.handle(CHANNEL, (event, method, ...args) => answer(haptics, event.sender, method, args))
    haptics.prepare()
  }
  if (session) return inject(session)
  // Asked for at the top of the main file, this comes before any window the app opens when ready.
  electron.app.whenReady().then(() => inject(electron.session.defaultSession))
}

function inject (session) {
  if (exposed.has(session)) return
  exposed.add(session)
  if (session.registerPreloadScript) session.registerPreloadScript({ type: 'frame', id: CHANNEL, filePath: PRELOAD })
  else session.setPreloads([...session.getPreloads(), PRELOAD])
}

function answer (haptics, page, method, [pattern, options]) {
  switch (method) {
    case 'play':
      repeating = options?.every === undefined ? null : page
      watch(haptics, page)
      return haptics.play(pattern, options)
    case 'vibrate':
      repeating = null
      return haptics.vibrate(pattern)
    case 'stop':
      repeating = null
      return haptics.stop()
    case 'isSupported': return haptics.isSupported()
    case 'presets': return haptics.presets
    default: throw new TypeError(`There is no "${method}"`)
  }
}

function watch (haptics, page) {
  if (watched.has(page)) return
  watched.add(page)
  const leave = () => {
    if (repeating !== page) return
    repeating = null
    haptics.stop()
  }
  page.on('did-navigate', leave)
  page.on('render-process-gone', leave)
  page.on('destroyed', leave)
}

function electronMain () {
  let electron
  try {
    electron = require('electron')
  } catch {}
  // In plain Node the package answers with the path of the program, and in a window there is no ipcMain.
  if (!electron?.ipcMain) throw new Error('expose() belongs in the main process of an Electron app')
  return electron
}
