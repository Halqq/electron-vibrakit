'use strict'

/** The module that talks to the trackpad, or null where there is nothing to talk to. */
function load () {
  if (process.platform !== 'darwin') return null
  try {
    return require('../prebuilds/vibrakit.node')
  } catch (error) {
    // Worth a word, because it is usually a packaging slip. Not worth stopping an app for.
    process.emitWarning(`haptics are off, because the native module did not load: ${error.message}`, 'electron-vibrakit')
    return null
  }
}

module.exports = load()
