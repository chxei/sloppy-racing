import { clamp, mix, torque } from './cars.js'

export const dt = 1 / 120
const flat = { k: 0, grade: 0, bank: 0 }
export function vehicle(c, box = c.boxes[0], s = 0, x = 0) {
  return {
    c,
    box,
    s,
    x,
    v: 0,
    side: 0,
    steer: 0,
    yaw: 0,
    slip: 0,
    drift: 0,
    driftSign: 0,
    gear: 0,
    rpm: c.idle,
    boost: 0,
    pedal: 0,
    shiftTime: 0,
    shiftFrom: 0,
    lock: 0,
    limiter: false,
    nitro: 1,
    spray: false,
    charge: 0,
    accel: 0,
    roll: 0,
    hit: 0,
    wheel: 0,
    spin: 0,
    braking: false,
    brakeHeld: 0,
    sectors: [],
    time: 0,
    input: { gas: 0, brake: 0, hand: false, turn: 0, nitro: false },
    skill: 1,
  }
}
export function rpmAt(a, g) {
  return (a.v * a.box.final * a.box.ratios[g] * 60) / (2 * Math.PI * a.c.radius)
}
export function shift(a, change) {
  const g = a.gear + change
  if (a.shiftTime > 0 || g < 0 || g >= a.box.ratios.length || (change < 0 && rpmAt(a, g) > a.c.limit * 0.985))
    return false
  a.shiftTime = a.box.seconds
  a.shiftFrom = a.rpm
  a.lock = a.shiftTime + 0.32
  a.gear = g
  return true
}
export function auto(a, u) {
  if (a.lock > 0) return
  const c = a.c,
    r = rpmAt(a, a.gear)
  if (
    a.gear > 0 &&
    rpmAt(a, a.gear - 1) < c.limit * (u.brake ? 0.79 : 0.9) &&
    r < c.limit * (u.gas > 0.7 ? 0.61 : u.brake ? 0.56 : 0.24)
  )
    shift(a, -1)
  else if (r > c.limit * (u.gas > 0.55 ? 0.975 : u.brake ? 1.01 : 0.51)) shift(a, 1)
}
export function drive(a, u, manual = false, enabled = true, road = flat, grip = 1) {
  const { c, box } = a
  const dirt = Math.abs(a.x) > 6.55
  const mu = grip * (dirt ? 0.57 : 1)
  const brake = u.brake
  const gas = brake ? 0 : u.gas
  a.lock = Math.max(0, a.lock - dt)
  a.shiftTime = Math.max(0, a.shiftTime - dt)
  if (a.v < 1 && a.gear > 0) {
    a.gear = 0
    a.shiftTime = 0
  }
  if (!manual) auto(a, u)
  const ratio = box.ratios[a.gear] * box.final
  const linked = rpmAt(a, a.gear)
  const clutch = a.gear === 0 ? c.limit * (c.lag > 0.4 ? 0.52 : 0.42) : c.idle
  a.pedal += ((gas - a.pedal) * dt) / (c.id === 'nc' ? 0.035 : c.inertia * 0.48)
  const target = Math.max(c.idle, linked, mix(c.idle, clutch, a.pedal))
  const fraction = a.shiftTime / box.seconds
  a.rpm = clamp(mix(target, a.shiftFrom, fraction), c.idle, c.limit)
  a.limiter = linked >= c.limit
  const request = clamp((a.rpm / c.peak - 0.38) * 1.7) * a.pedal
  a.boost += ((request - a.boost) * dt) / Math.max(dt, request > a.boost ? c.lag : 0.095)
  const induction = c.lag ? mix(c.induction === 'SC' ? 0.68 : c.id === 'f40' ? 0.47 : 0.7, 1, a.boost) : 1
  const driveLoss = c.id === 'nc' ? 1 : box.type === 'AT' ? 0.85 : 0.9
  const shiftCut = box.type === 'MT' ? 0.98 : box.type === 'SMG' ? 0.9 : box.type === 'AT' ? 0.52 : 0.35
  a.spray = enabled && u.nitro && a.nitro > 0 && gas > 0 && a.v > 2
  if (a.spray) {
    a.nitro = Math.max(0, a.nitro - dt / 5)
    a.charge = 1.6
  } else if ((a.charge -= dt) <= 0 && !u.nitro)
    a.nitro = Math.min(1, a.nitro + dt * (0.046 + 0.085 * a.drift))
  const cut = a.limiter || (c.top && a.v * 3.6 >= c.top && !a.spray)
  const power = cut
    ? 0
    : torque(c, a.rpm) *
      a.pedal *
      induction *
      driveLoss *
      (a.spray ? 1.32 : 1) *
      (1 - (fraction > 0 ? shiftCut : 0))
  const force = (power * ratio) / c.radius
  const rearLoad = clamp(a.accel * 0.011, -0.08, 0.09)
  const traction = 9.81 * mu * (c.drive === 'AWD' ? 1.2 : c.launch + rearLoad)
  const demand = force / (c.mass + c.inertia * (ratio / c.radius) ** 2 * 0.26)
  a.spin = clamp((demand - traction) / 8)
  const resist =
    (0.6125 * c.drag * a.v * a.v) / c.mass +
    0.145 +
    road.grade * 9.81 +
    (dirt ? 0.012 * a.v * a.v + 0.055 * a.v : 0)
  const engineBrake = (1 - a.pedal) * (0.45 + (1.45 * a.rpm) / c.limit) * clamp(a.v / 3)
  const decel = brake * c.brake * 11.6 * mu + (u.hand ? 4 * mu : 0) + engineBrake
  a.accel = Math.min(traction, demand) - decel - resist - a.drift * 1.5
  a.v = Math.max(0, a.v + a.accel * dt)
  if (!gas && a.v < 0.25) a.v = 0
  a.wheel += ((dt * a.v) / c.radius) * (1 + 0.28 * a.spin)
  a.braking = !!(brake || u.hand)
  // Road-relative handling model. The assist damps lateral velocity on key release.
  const prev = a.steer
  a.steer += (u.turn - prev) * dt * (u.turn * prev <= 0 || !u.turn ? 13 : 8) * c.turn
  a.brakeHeld = brake ? a.brakeHeld + dt : 0
  const tap = brake && a.brakeHeld <= 0.18
  const cornering = Math.abs(a.steer) > 0.14 && a.v > 9
  if (cornering && (u.hand || tap)) {
    a.drift = Math.max(a.drift, u.hand ? 1 : 0.63)
    a.driftSign = Math.sign(a.steer)
  }
  const counter = a.drift > 0 && a.steer * a.driftSign < -0.04
  a.drift = Math.max(0, a.drift - dt * (counter ? 1.95 : !cornering || a.v < 8 ? 1.25 : gas ? 0.21 : 0.67))
  const skid = a.drift + a.spin * 0.15
  a.slip += ((counter ? 0 : clamp(a.steer * 2, -1, 1)) * skid * 0.51 - a.slip) * dt * (counter ? 7 : 4)
  const limit = (14.9 * c.grip * mu + Math.abs(road.bank) * 9.81) * (1 - 0.15 * brake + 0.2 * a.drift)
  const lateral = road.k * a.v * a.v
  const response = clamp((a.v * a.v * 0.47) / c.base, 0, 1)
  const help = clamp(lateral * 0.28, -limit * 0.72, limit * 0.72)
  const applied = clamp(help + a.steer * limit * 1.12, -limit, limit) * response
  const damping = 1.68 - 0.65 * a.drift
  a.side += (applied - lateral - a.side * damping) * dt
  a.side = clamp(a.side, -a.v * 0.49, a.v * 0.49)
  a.x += a.side * dt
  a.yaw += (Math.atan2(a.side, Math.max(a.v, 6)) + a.slip + a.steer * 0.042 - a.yaw) * dt * 6
  a.roll += (-applied * 0.0035 - a.roll) * dt * 6
  a.s += a.v * dt * Math.cos(a.yaw * 0.7)
  a.hit = Math.max(0, a.hit - 2.4 * dt)
  if (Math.abs(a.x) > 8.1) {
    const out = Math.sign(a.x)
    a.x = 8.07 * out
    if (a.side * out > 0) {
      a.hit = clamp(Math.abs(a.side) * 0.16 + 0.1)
      a.v *= 1 - 0.42 * a.hit
      a.side = -out * (Math.abs(a.side) * 0.44 + 3.5)
      a.slip *= -0.5
    }
  }
}
export function benchmark(c, box = c.boxes[0]) {
  const a = vehicle(c, box)
  const u = { gas: 1, turn: 0, brake: 0 }
  let zero = 0,
    max = 0
  for (let i = 1; i <= 120 * 100; i++) {
    drive(a, u)
    if (!zero && a.v >= 100 / 3.6) zero = i * dt
    max = Math.max(max, a.v * 3.6)
  }
  return [Number(zero.toFixed(2)), Math.round(max)]
}
