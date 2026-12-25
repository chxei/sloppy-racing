import { cars, clamp, policeCar } from './cars.js'
import { vehicle, drive, shift, rpmAt, dt } from './physics.js'
import { tracks, weather } from './tracks.js'

export function race(opts) {
  const c = cars[opts.car],
    track = tracks[opts.track]
  const player = vehicle(c, c.boxes[opts.box], 0, -1.85)
  const racers = [player]
  const nearest = cars
    .filter((b) => b !== c)
    .sort((a, b) => Math.abs(a.zero - c.zero) - Math.abs(b.zero - c.zero))
  for (let i = 1; i <= 5; i++) {
    const b = nearest[i - 1]
    const ai = vehicle(b, b.boxes[0], i * 5.5, i % 2 ? 1.85 : -1.85)
    ai.skill = [0, 0.955, 0.88, 0.934, 0.9, 0.845][i] * clamp(Math.sqrt(c.grip / b.grip), 0.87, 1)
    ai.lane = [0, 0, -3, 3, -1.7, 1.8][i]
    racers.push(ai)
  }
  const actors = racers.slice()
  if (opts.police) {
    for (let i = 0; i < 2; i++) {
      const cop = vehicle(policeCar, policeCar.boxes[0], i ? track.length * 0.55 : -16, i ? 2 : -2)
      cop.cop = true
      cop.block = !!i
      cop.lane = cop.x
      cop.skill = 1
      actors.push(cop)
    }
  }
  return {
    opts: { ...opts },
    track,
    racers,
    actors,
    player,
    grip: weather[opts.weather].grip,
    tick: 0,
    elapsed: 0,
    mixed: false,
    pursuit: 0,
    caught: 0,
    penalty: 0,
    notice: 0,
  }
}
export function setWeather(r, w) {
  if (r.elapsed && r.opts.weather !== w) r.mixed = true
  r.opts.weather = w
}
export function recordKey(r) {
  const o = r.opts
  return [
    r.player.c.id,
    r.track.id,
    r.player.box.label,
    +o.manual,
    r.mixed ? 'mixed' : weather[o.weather].id,
    +o.nitro,
    +o.police,
  ].join('/')
}
export function standings(r) {
  return r.racers
    .slice()
    .sort((a, b) => (a.time && b.time ? a.time - b.time : a.time ? -1 : b.time ? 1 : b.s - a.s))
}
// Braking envelope sampled at the apices and at the driver's current position.
export function pilot(r, a) {
  const u = a.input,
    t = r.track,
    p = r.player
  const mu = a.c.grip * r.grip
  const k = t.get(a.s + 8).k
  let target = 100 * a.skill
  for (const [at, angle, length] of t.turns) {
    const d = at - a.s
    if (d < -length * 0.22) continue
    if (d > 550) break
    const limit = (12.4 * mu * length * 90) / (Math.PI * Math.abs(angle))
    target = Math.min(target, Math.sqrt(limit + Math.max(0, d - length * 0.22) * 16 * r.grip) * a.skill)
  }
  let lane = (a.lane || 0) * 0.72 + clamp(k * 205, -2, 2)
  if (a.cop) {
    if (a.block && a.s - p.s > 34) {
      u.brake = 1
      u.gas = 0
      return
    }
    a.block = false
    lane = clamp(p.x + (a.s > p.s ? 0 : 1.65), -5, 5)
    if (a.s > p.s + 4) target = Math.min(target, Math.max(24, p.v * 0.96))
    if (r.elapsed % 14 > 8) {
      lane = a.lane * 2
      target *= 0.82
    }
  } else {
    for (const b of r.actors) {
      const distance = b.s - a.s
      if (b === a || distance < 0 || distance > 30 || b.time || Math.abs(b.x - lane) > 2.5) continue
      lane = b.x > 0 ? b.x - 3.7 : b.x + 3.7
      if (distance < 9 && Math.abs(a.x - b.x) < 1.95) target = Math.min(target, b.v * 0.93)
    }
  }
  const curve = k * a.v * a.v
  const accel = curve * 0.72 + (lane - a.x) * 2.6 - a.side * 1.35
  u.turn = clamp(accel / (16.7 * mu), -1, 1)
  u.gas = clamp(0.55 + (target - a.v) * 0.45)
  u.brake = clamp((a.v - target) * 0.4)
  u.nitro = u.gas > 0.92 && Math.abs(k) < 0.001 && target > a.v + 8 && (a.spray || a.nitro > 0.55)
  return u
}
export function contact(a, b) {
  const dx = a.x - b.x,
    d = b.s - a.s
  if (Math.abs(d) > 4.3 || Math.abs(dx) > 1.86) return false
  const sign = dx >= 0 ? 1 : -1
  const bump = clamp(0.16 + Math.abs(a.v - b.v) / 23 + Math.abs(a.side - b.side) / 16)
  if (Math.abs(d) > 3 && Math.abs(dx) < 1.45) {
    const back = d > 0 ? a : b,
      front = d > 0 ? b : a
    const impulse = Math.max(0, back.v - front.v) * 0.56
    back.v -= impulse
    front.v += impulse * 0.8
    back.s = front.s - 4.32
  } else {
    const correction = (1.87 - Math.abs(dx)) * 0.5 * sign
    a.x += correction
    b.x -= correction
  }
  a.side += sign * bump * 3
  b.side -= sign * bump * 3
  a.hit = b.hit = bump
  return true
}
// A bot driving the player in the race matrix presses the same shift inputs as a human.
export function testDriver(r) {
  const a = r.player
  if (r.opts.manual && a.lock <= 0) {
    if (a.rpm > a.c.limit * 0.96) shift(a, 1)
    else if (a.gear && rpmAt(a, a.gear - 1) < a.c.limit * 0.81) shift(a, -1)
  }
  return pilot(r, a)
}
export function step(r, input) {
  const p = r.player,
    t = r.track,
    decision = r.tick % 10 === 0
  r.tick++
  r.elapsed = r.tick * dt
  r.grip += (weather[r.opts.weather].grip - r.grip) * dt * 1.3
  let nearest = Infinity
  for (const a of r.actors) {
    if (a.time) continue
    if (a !== p && decision) pilot(r, a)
    drive(a, a === p ? input : a.input, a === p && r.opts.manual, r.opts.nitro && !a.cop, t.get(a.s), r.grip)
    if (a.cop) {
      nearest = Math.min(nearest, Math.abs(a.s - p.s))
      continue
    }
    if (a.s >= (t.length * (a.sectors.length + 1)) / 3) a.sectors.push(r.elapsed + (a === p ? r.penalty : 0))
    if (a.s >= t.length) a.time = r.elapsed + (a === p ? r.penalty : 0)
  }
  for (let i = 0; i < r.actors.length; i++) {
    const a = r.actors[i]
    if (a.time) continue
    for (let j = 0; j < i; j++) {
      const b = r.actors[j]
      if (!b.time) contact(a, b)
    }
  }
  r.pursuit = nearest < 115 ? (nearest < 42 ? 3 : nearest < 78 ? 2 : 1) : 0
  r.caught = nearest < 8 && p.v < 2 && r.elapsed > 4 ? r.caught + dt : 0
  r.notice = Math.max(0, r.notice - dt)
  if (r.caught > 2.5) {
    r.penalty += 5
    r.notice = 3
    r.caught = 0
    p.x = 0
    p.side = 0
    p.v = 13
    for (const a of r.actors) if (a.cop && !a.block) a.s = p.s - 65
  }
}
