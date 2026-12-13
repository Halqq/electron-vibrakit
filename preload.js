'use strict'

// Runs before the page. Windows are sandboxed, so there is nothing here but Electron: no other file, no package.
const { contextBridge, ipcRenderer, webFrame } = require('electron')

const ask = (method, ...args) => ipcRenderer.invoke('electron-vibrakit', method, ...args)

const haptics = {
  play: (pattern, options) => ask('play', pattern, options),
  stop: () => ask('stop'),
  vibrate: pattern => ask('vibrate', pattern),
  isSupported: () => ask('isSupported'),
  presets: () => ask('presets')
}

/** Chromium has `navigator.vibrate` on a Mac, where it does nothing. This one follows the same rules, and vibrates. */
function replaceVibrate () {
  const { vibrate: ask } = globalThis.haptics
  Object.defineProperty(Navigator.prototype, 'vibrate', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: function vibrate (pattern) {
      // A page may only do it after someone touched it, and while it is in sight.
      if (!navigator.userActivation.hasBeenActive || document.visibilityState !== 'visible') return false
      ask(pattern)
      return true
    }
  })
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('haptics', haptics)
  webFrame.executeJavaScript(`(${replaceVibrate})()`)
} else {
  globalThis.haptics = haptics
  replaceVibrate()
}
