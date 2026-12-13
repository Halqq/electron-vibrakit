'use strict'

// A page like any other: sandboxed, with no access to Node. All it knows is `haptics` and `navigator.vibrate`.

const TITLES = { sos: 'S.O.S.' }
const title = name => TITLES[name] ?? name[0].toUpperCase() + name.slice(1)

async function main () {
  const isReady = await haptics.isSupported()
  const status = document.querySelector('#status')
  status.textContent = isReady ? 'Trackpad ready' : 'No trackpad to vibrate'
  status.classList.toggle('ready', isReady)

  const presets = Object.entries(await haptics.presets())
  for (const [index, [name, pattern]] of presets.entries()) {
    document.querySelector(index < 9 ? '#feedback' : '#vibrations').append(card(name, pattern))
  }
}

function card (name, pattern) {
  const button = document.createElement('button'), canvas = document.createElement('canvas')
  const isTouch = pattern.events.every(event => !event.duration) && pattern.events.length < 5 && name !== 'riser'
  if (isTouch) button.append(canvas, title(name))
  else button.append(title(name), canvas)
  button.onclick = async () => {
    document.querySelector('.playing')?.classList.remove('playing')
    button.classList.add('playing')
    await haptics.play(name)
    button.classList.remove('playing')
  }
  // Drawn once it is in the page and has a size.
  requestAnimationFrame(() => draw(canvas, pattern, isTouch))
  return button
}

/** Height is intensity, color is sharpness: violet for a thud, orange for a click. */
function draw (canvas, { events, curves = [] }, isTouch) {
  const scale = devicePixelRatio, width = canvas.clientWidth, height = canvas.clientHeight
  canvas.width = width * scale
  canvas.height = height * scale
  const context = canvas.getContext('2d')
  context.scale(scale, scale)

  const end = Math.max(...events.map(({ time, duration = 0 }) => time + duration), isTouch ? 0.3 : 1)
  const left = isTouch && events.length === 1 ? width / 2 - 2 : 2
  const x = time => left + time / end * (width - (isTouch ? 12 : 5))
  const control = (parameter, time, neutral) => {
    const curve = curves.findLast(curve => curve.parameter === parameter && curve.time <= time)
    if (!curve) return neutral
    const at = time - curve.time, next = curve.points.findIndex(point => point.time > at)
    if (next < 0) return curve.points.at(-1).value
    if (next === 0) return curve.points[0].value
    const [before, after] = [curve.points[next - 1], curve.points[next]]
    return before.value + (after.value - before.value) * (at - before.time) / (after.time - before.time)
  }
  const bar = (time, { intensity, sharpness }, thickness) => {
    const crisp = Math.min(sharpness + control('sharpness', time, 0), 1)
    const size = Math.max(intensity * control('intensity', time, 1) * height, 2)
    context.fillStyle = `hsl(${270 + crisp * 118} ${68 + crisp * 14}% ${66 + crisp * 2}%)`
    context.beginPath()
    context.roundRect(x(time), (height - size) / 2, thickness, size, thickness / 2)
    context.fill()
  }
  for (const event of events) {
    if (!event.duration) continue
    for (let time = event.time; time < event.time + event.duration; time += end * 3.2 / width) bar(time, event, 1.8)
  }
  for (const event of events) if (!event.duration) bar(event.time, event, isTouch ? 4 : 2.6)
}

document.querySelector('#web').onsubmit = event => {
  event.preventDefault()
  navigator.vibrate(document.querySelector('#pattern').value.match(/\d+/g)?.map(Number) ?? 0)
}

main()
