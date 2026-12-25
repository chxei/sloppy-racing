import { cars, clamp } from './cars.js'
import { renderer } from './render.js'
import { race, step, setWeather, recordKey } from './race.js'
import { shift, dt } from './physics.js'
import { sound } from './audio.js'
import { instruments } from './hud.js'
import { interfaceFor, $ } from './ui.js'

const prefix = 'sloppy-racing/1/'
let storage = true
function load(key) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key))
  } catch {
    storage = false
    return null
  }
}
function save(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value))
  } catch {
    storage = false
  }
  if (!storage) $('status').textContent = t('Local storage unavailable', 'ლოკალური მეხსიერება მიუწვდომელია')
}
const o = {
  ka: false,
  car: 0,
  box: 0,
  track: 0,
  weather: 0,
  manual: false,
  police: false,
  nitro: true,
  sound: true,
  volume: 65,
  quality: 1,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  monitor: false,
}
const old = load('settings')
for (const key of Object.keys(o)) if (typeof old?.[key] === typeof o[key]) o[key] = old[key]
// Older saves used roster positions. Both Mustang slots now select the 2020 model.
const legacyCars = ['nc', 'f40', null, 'srt', 'c63', 'm5', 'gt2', 'acr', 'gr', 'ct5', 'voodoo', 'voodoo']
const savedCar = typeof old?.car === 'number' ? legacyCars[old.car] : old?.car
o.car = Math.max(0, cars.findIndex((c) => c.id === savedCar))
for (const [key, max] of Object.entries({
  track: 1,
  quality: 2,
  weather: 4,
  volume: 100,
}))
  o[key] = clamp(Math.round(o[key]), 0, max)
if (!cars[o.car].boxes[o.box]) o.box = 0
function saveSettings() {
  save('settings', { ...o, car: cars[o.car].id })
}
const { t, garageUI, modal } = interfaceFor(o)
const canvas = $('render'),
  hud = $('hud'),
  dialog = $('modal')
const graphics = renderer(canvas),
  audio = sound(),
  drawHUD = instruments(hud, t)
const keys = new Set(),
  initialView = { angle: -0.87, elev: 0.016, zoom: 1 },
  view = { inspect: false, ...initialView }
let r = null,
  count = 0,
  screen = '',
  back = '',
  last = performance.now(),
  owed = 0,
  dirty = true,
  preview = 0
let fps = 0,
  elapsed = 0,
  frames = 0,
  drag = null
function garage() {
  garageUI(view.inspect)
  dirty = true
}
function select(n) {
  audio.stop()
  preview = 0
  o.car = (n + cars.length) % cars.length
  o.box = 0
  Object.assign(view, initialView)
}
function show(type) {
  keys.clear()
  if (screen === 'pause' && type !== '') back = 'pause'
  screen = type
  if (type) {
    audio.stop()
    preview = 0
    modal(type, r)
  } else {
    dialog.close()
    if (!r) garage()
    last = performance.now()
  }
}
function close() {
  if (screen === 'result') return
  const next = back
  back = ''
  show(next)
}
function start() {
  view.inspect = false
  back = ''
  r = race(o)
  count = 3
  owed = 0
  preview = 0
  $('ui').hidden = true
  hud.hidden = false
  canvas.style.pointerEvents = 'none'
  show('')
  audio.unlock()
  dirty = true
}
function finish() {
  // Finish every opponent on the same clock, including any still behind the player.
  while (r.elapsed < r.player.time + 480 && r.racers.some((a) => !a.time)) step(r, r.player.input)
  const key = recordKey(r),
    record = load(key)
  const old = Number.isFinite(record?.time) && record.time > 0 ? record : null
  if (!old || old.time > r.player.time) save(key, { time: r.player.time, sectors: r.player.sectors })
  audio.stop()
  keys.clear()
  screen = 'result'
  modal(screen, r, old)
}
function action(key) {
  if (key === 'start' || key === 'restart') return start()
  if (key === 'garage') {
    r = null
    back = ''
    $('ui').hidden = false
    hud.hidden = true
    canvas.style.pointerEvents = 'auto'
    return show('')
  }
  if (key === 'close') return close()
  if (key === 'help' || key === 'settings' || key === 'pause') return show(screen === key ? '' : key)
  if (key === 'full') {
    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    task.catch(() => {
      $('status').textContent = t('Fullscreen unavailable', 'სრული ეკრანი მიუწვდომელია')
    })
    return
  }
  if (key === 'preview') {
    if (!o.sound) {
      o.sound = true
      garage()
      saveSettings()
    }
    if (preview > performance.now()) {
      audio.stop()
      preview = 0
      document.querySelector('[data-act=preview]').classList.remove('active')
    } else {
      audio.preview()
      preview = performance.now() + 3500
    }
    return
  }
  if (key.startsWith('car')) select(+key.slice(3))
  if (key === 'next' || key === 'prev') select(o.car + (key === 'next' ? 1 : -1))
  if (key === 'inspect') {
    view.inspect = !view.inspect
    Object.assign(view, initialView)
  }
  if (key === 'track') o.track = 1 - o.track
  if (key === 'manual' || key === 'auto') o.manual = key === 'manual'
  if (key.startsWith('weather')) {
    o.weather = +key.at(-1)
    if (r) setWeather(r, o.weather)
  }
  if (key === 'language') o.ka = !o.ka
  if (['motion', 'monitor', 'police', 'nitro', 'sound'].includes(key)) o[key] = !o[key]
  if (!o.sound) {
    audio.stop()
    preview = 0
  }
  saveSettings()
  document.documentElement.lang = o.ka ? 'ka' : 'en'
  if (!r) garage()
  if (screen && screen !== 'result') modal(screen, r)
  dirty = true
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const key = b.dataset.act
  action(key)
  if (e.detail === 0) (screen ? dialog : $('ui')).querySelector(`[data-act="${key}"]`)?.focus()
})
document.addEventListener('input', (e) => {
  const { id, value } = e.target
  if (!['quality', 'box', 'volume'].includes(id)) return
  o[id] = Number(value)
  saveSettings()
  if (!r && !screen) {
    garage()
    $(id)?.focus()
  }
  dirty = true
})
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
function keyDown(e) {
  const k = e.code
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (
    (e.target.matches('button,select,input') && ['Enter', 'Space'].includes(k)) ||
    (e.target.matches('select,input') && k.startsWith('Arrow'))
  )
    return
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F2', 'Escape'].includes(k))
    e.preventDefault()
  if (e.repeat) return
  if (k === 'Escape' || k === 'KeyP') {
    if (screen) close()
    else if (r) show('pause')
    else if (view.inspect) action('inspect')
    return
  }
  if (k === 'KeyF') return action('full')
  if (k === 'F2') return action('monitor')
  if (k === 'KeyM') return action('sound')
  if (screen === 'result') return
  if (k === 'KeyH' || k === 'KeyG') {
    const type = k === 'KeyG' ? 'settings' : 'help'
    return screen === type ? close() : show(type)
  }
  if (screen) return
  if (r) {
    keys.add(k)
    if (o.manual && count <= 0 && (k === 'KeyE' || k === 'KeyQ')) shift(r.player, k === 'KeyE' ? 1 : -1)
  } else {
    if (k === 'Enter') start()
    if (k === 'KeyV') action('inspect')
    if (/^Digit[1-6]$/.test(k)) action('car' + (Number(k.at(-1)) - 1))
    if (view.inspect) {
      if (k === 'ArrowLeft' || k === 'ArrowRight') view.angle += k === 'ArrowLeft' ? -0.23 : 0.23
      if (k === 'Minus' || k === 'Equal')
        view.zoom = clamp(view.zoom + (k === 'Minus' ? 0.09 : -0.09), 0.6, 1.6)
      dirty = true
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') action(k === 'ArrowRight' ? 'next' : 'prev')
  }
}
addEventListener('keydown', keyDown)
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => {
  keys.clear()
  if (r && !screen) show('pause')
})
addEventListener('resize', () => {
  if (!r) garage()
  dirty = true
})
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = [e.clientX, e.clientY]
}
canvas.onpointermove = (e) => {
  if (!drag) return
  view.angle -= (e.clientX - drag[0]) * 0.009
  view.elev = clamp(view.elev + (e.clientY - drag[1]) * 0.005, -0.06, 0.62)
  drag = [e.clientX, e.clientY]
  dirty = true
}
canvas.onlostpointercapture = () => (drag = null)
canvas.onwheel = (e) => {
  view.zoom = clamp(view.zoom + e.deltaY * 0.001, 0.61, 1.6)
  dirty = true
}
function frame(now) {
  const raw = (now - last) * 0.001,
    delta = clamp(raw, 0, 0.25)
  last = now
  const active = r && !screen
  if (active) {
    const u = r.player.input
    u.gas = +(keys.has('KeyW') || keys.has('ArrowUp'))
    u.brake = +(keys.has('KeyS') || keys.has('ArrowDown'))
    u.turn = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'))
    u.hand = keys.has('Space')
    u.nitro = keys.has('ShiftLeft') || keys.has('ShiftRight')
    owed += delta
    while (owed >= dt) {
      owed -= dt
      if (count <= 0) step(r, u)
      count -= dt
      if (r.player.time) {
        finish()
        break
      }
    }
  }
  if (active || dirty) {
    graphics.draw(cars[o.car], view, r, o, active ? delta : 0)
    if (r) drawHUD(r, count, o)
    dirty = false
  }
  if (!screen) audio.update(cars[o.car], r, o.sound ? o.volume / 100 : 0)
  if (preview) {
    document.querySelector('[data-act=preview]')?.classList.toggle('active', now < preview)
    if (now >= preview) preview = 0
  }
  elapsed += raw
  frames++
  if (elapsed > 0.5 || !fps) {
    fps = Math.round(frames / elapsed)
    frames = elapsed = 0
  }
  $('monitor').hidden = !o.monitor
  if (o.monitor)
    $('monitor').textContent = `${graphics.type} · ${fps || 0} FPS · ${canvas.width} × ${canvas.height}`
  requestAnimationFrame(frame)
}
garage()
requestAnimationFrame(frame)
