'use strict'

const { app, BrowserWindow } = require('electron')
const path = require('node:path')
const haptics = require('..') // require('electron-vibrakit') in your app

// The one line that matters.
haptics.expose()

app.whenReady().then(() => {
  const window = new BrowserWindow({
    width: 800,
    height: 650,
    resizable: false,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#14121f'
  })
  window.loadFile(path.join(__dirname, 'index.html'))
})

app.on('window-all-closed', () => app.quit())
