# electron-vibrakit

**iPhone-style haptics for Electron apps, on the Mac trackpad. No finger required.**

![The example app: feedback, vibrations and navigator.vibrate](Docs/demo.png)

[Leia em português](README.pt-BR.md)

The trackpad of a MacBook can vibrate like an iPhone. This brings that to Electron, with [VibraKit](https://github.com/Halqq/VibraKit) doing the work: impacts, success and error, ringtone vibrations, the AHAP files of Core Haptics, and a `navigator.vibrate` that finally does something on a Mac.

```js
const haptics = require('electron-vibrakit')

haptics.play('success')
haptics.play('heartbeat', { every: 0.9 })   // until haptics.stop()
```

## Install

```sh
npm install https://github.com/Halqq/electron-vibrakit/releases/download/1.0.0/electron-vibrakit-1.0.0.tgz
```

There is nothing to compile. The same native module serves Apple silicon and Intel, and any version of Electron.

To vibrate, it needs macOS 13 and a trackpad that clicks by vibrating: any MacBook with a Force Touch trackpad, or a Magic Trackpad 2 or later. **On Windows and Linux it installs all the same and every call does nothing**, so your code needs no `if`.

## In your windows

In the main process, at the top of your main file:

```js
require('electron-vibrakit').expose()
```

That is all. There is nothing to add to your preload script, and sandboxed windows are fine. Your pages now have `haptics`:

```js
saveButton.onclick = async () => {
  const isSaved = await save()
  haptics.play(isSaved ? 'success' : 'error')
}
```

And `navigator.vibrate`, which Chromium has on a Mac but leaves doing nothing, now vibrates, also for the libraries that already call it:

```js
navigator.vibrate([80, 60, 80, 60, 300])
```

It follows the rules of browsers: it waits for a first click or key press, and only works while the page is visible. Up to 30 ms it is a tap, harder the longer it is, because that is what `vibrate(10)` means everywhere.

Windows with pages you do not control should have a session of their own. Only the default one gets haptics, plus those you ask for with `expose({ session })`.

## What to play

**Feedback**: `light` `medium` `heavy` `soft` `rigid` `selection` `success` `warning` `error`

**Vibrations**: `accent` `alert` `heartbeat` `quick` `rapid` `sos` `staccato` `symphony` `ring` `knock` `gallop` `riser`

**Your own**, out of taps and buzzes. Times are in seconds, and the rest goes from 0 to 1:

```js
haptics.play([
  { time: 0, intensity: 1, sharpness: 0.2 },
  { time: 0.1, duration: 1.2, intensity: 0.8, sharpness: 0.3 }
])
```

**With curves**, which shape a pattern as it plays:

```js
haptics.play({
  events: [{ duration: 1.5, sharpness: 0.2 }],
  curves: [{ parameter: 'intensity', points: [{ time: 0, value: 0 }, { time: 1.5, value: 1 }] }]
})
```

**AHAP files**, the ones iPhone apps use. Sounds in them are skipped:

```js
haptics.play(JSON.parse(fs.readFileSync('explosion.ahap', 'utf8')))
```

## All of it

| In the main process | |
|---|---|
| `play(pattern, { intensity, every })` | Plays, cutting short what was playing. The promise resolves when it is over. `intensity` scales it, `every` repeats it every so many seconds |
| `stop()` | |
| `vibrate(pattern)` | Like `navigator.vibrate` |
| `isSupported()` | Whether there is a trackpad to vibrate |
| `prepare()` | Wakes the motor up, so the first vibration is not late. `expose()` already does |
| `expose({ session })` | Gives haptics to your windows |
| `presets` | Every preset as data, to draw, or to change and play |

In a page, `haptics` has `play`, `stop`, `vibrate`, `isSupported` and `presets()`, and every one of them returns a promise. What repeats stops on its own when the page goes away.

With TypeScript, the page's side comes with `/// <reference types="electron-vibrakit/renderer" />`.

## Packaging your app

It works inside an asar archive, where packagers leave the native module unpacked. If you bundle your main process, keep this package out of the bundle, as with any native module: in webpack, Vite and esbuild that is the `external` option.

## Good to know

- **It uses a private framework of macOS.** An update can break it without notice, and the Mac App Store will not accept it. Where it does not work, every call does nothing.
- **Tested on one machine so far**: a MacBook Air M1 with macOS 26.2, with Electron 28 and 45. The Intel half has only run under Rosetta. Please [open an issue](https://github.com/Halqq/electron-vibrakit/issues) and tell how it goes on yours.
- **There is one motor**, so the last one to play wins, whichever window it comes from.
- Pressing the trackpad already clicks. Play feedback for that press a moment later, or it gets lost under the click.
- **It also works in plain Node**, with no Electron around: `haptics.play('success')` at the end of a build script is felt before the script ends.

How the motor works, with its limits, is in [VibraKit's readme](https://github.com/Halqq/VibraKit#under-the-hood).

## Build it yourself

On a Mac with Swift 6, which comes with the Xcode command line tools:

```sh
git clone https://github.com/Halqq/electron-vibrakit && cd electron-vibrakit
npm install
npm run build            # the native module, for both kinds of Mac
npm start                # the app in the picture
npm test && npm run test:electron
```

The packages attached to the releases are built by [GitHub Actions](.github/workflows/release.yml), from the source you see here.

## License

[MIT](LICENSE). Not affiliated with Apple, nor with Electron and the OpenJS Foundation. iPhone, Mac, Core Haptics and Force Touch are trademarks of Apple Inc.
