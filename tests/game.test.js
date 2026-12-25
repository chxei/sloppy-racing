import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cars, torque } from '../src/cars.js'
import { tracks, weather, corner } from '../src/tracks.js'
import { benchmark, vehicle, drive, shift, dt, rpmAt } from '../src/physics.js'
import { race, recordKey, contact, step, setWeather, testDriver, standings } from '../src/race.js'
const gas = { gas: 1, turn: 0, brake: 0 }
const opts = { car: 0, box: 0, track: 0, weather: 0, manual: false, nitro: true, police: false }
function run(a, seconds, u = gas, manual = false, grip = 1) {
  for (let i = 0; i < seconds / dt; i++) drive(a, u, manual, true, undefined, grip)
}

test('10 garage cars and 13 drivetrain configurations', () => {
  assert.deepEqual(
    cars.map((c) => c.id),
    ['nc', 'f40', 'srt', 'c63', 'm5', 'gt2', 'acr', 'gr', 'ct5', 'voodoo'],
  )
  assert.equal(cars.flatMap((c) => c.boxes).length, 13)
  for (const c of cars) {
    assert.equal(torque(c, c.peak), c.nm)
    assert(Math.abs((torque(c, c.rated) * c.rated) / 7023 - c.ps) < 0.01)
    for (const b of c.boxes) {
      const [zero, top] = benchmark(c, b)
      assert(Math.abs(zero - c.zero) < 0.55, c.name + ' ' + zero)
      assert(Math.abs(top - (c.top || 314)) < 3, c.name + ' ' + top)
      const a = vehicle(c, b)
      a.v = 28
      b.ratios.forEach((ratio, i) => {
        assert(Math.abs(rpmAt(a, i) - (28 * 60 * ratio * b.final) / (2 * Math.PI * c.radius)) < 1e-6)
        if (i) assert(rpmAt(a, i) < rpmAt(a, i - 1))
      })
    }
  }
})
test('manual limiter, power cut, rev matching and unsafe shift rejection', () => {
  const a = vehicle(cars[0])
  run(a, 6, gas, true)
  assert.equal(a.gear, 0)
  assert(a.rpm > 10950)
  assert(shift(a, 1))
  assert.equal(a.shiftTime, 0.39)
  run(a, 0.1, gas, true)
  assert(a.accel < 0)
  run(a, 3, gas, true)
  assert(!shift(a, -1))
  a.v = 12
  run(a, 0.08, gas, true)
  const rpm = a.rpm
  assert(shift(a, -1))
  run(a, 0.21, gas, true)
  assert(a.rpm > rpm)
  const b = vehicle(cars.find((c) => c.id === 'gt2'))
  run(b, 10)
  assert(b.gear >= 3)
  run(b, 6, { ...gas, brake: 1 })
  assert.equal(b.gear, 0)
})
test('progressive steering, brake drift, handbrake, countersteer and grip recovery', () => {
  const a = vehicle(cars[0])
  run(a, 3)
  drive(a, { ...gas, turn: 1 })
  assert(a.steer > 0 && a.steer < 0.15)
  run(a, 0.15, { ...gas, brake: 1, turn: 1 })
  assert(a.drift > 0.4 && a.side > 0)
  run(a, 0.24, { ...gas, hand: true, turn: 1 })
  assert(a.drift > 0.9)
  run(a, 0.48, { ...gas, turn: -1 })
  assert(a.drift < 0.7)
  run(a, 1)
  assert.equal(a.drift, 0)
})
test('snow increases stopping distance and lowers recommended corner speed', () => {
  const distances = weather.map((w) => {
    const a = vehicle(cars[1])
    a.v = 42
    run(a, 10, { ...gas, brake: 1 }, false, w.grip)
    assert.equal(a.v, 0)
    return a.s
  })
  assert(distances[4] > distances[2] && distances[2] > distances[0])
  assert(corner(tracks[1], 50, 1).speed > corner(tracks[1], 50, 0.52).speed)
})
test('nitro runs for five seconds, recharges, and respects the race switch', () => {
  const a = vehicle(cars[0])
  run(a, 2)
  const u = { ...gas, nitro: true }
  drive(a, u, false, false)
  assert(!a.spray)
  run(a, 2, u)
  assert(Math.abs(a.nitro - 0.6) < 0.001)
  run(a, 3.1, u)
  assert.equal(a.nitro, 0)
  run(a, 4)
  assert(a.nitro > 0.08)
})
test('collision separates vehicles, cops recover an immobilized player, mixed races have distinct records', () => {
  const r = race({ ...opts, police: true }),
    a = r.player,
    b = r.actors[6]
  assert.equal(b.c.id, 'srt')
  b.x = a.x
  b.s = a.s
  assert(contact(a, b))
  assert(Math.abs(a.x - b.x) > 1.8)
  assert.equal(r.racers.length, 6)
  const before = recordKey(r)
  for (let i = 0; i < 900; i++) {
    b.s = a.s - 6
    b.v = 0
    step(r, { ...gas, brake: 1 })
  }
  assert.equal(r.penalty, 5)
  setWeather(r, 4)
  step(r, gas)
  assert(r.grip < 1 && r.grip > 0.52)
  assert.notEqual(recordKey(r), before)
})
test('racing line beats holding throttle into the barriers on both courses', () => {
  for (const track of tracks.keys()) {
    const times = []
    for (const steer of [false, true]) {
      const r = race({ ...opts, track })
      let input = gas
      while (r.elapsed < 360 && !r.player.time) {
        if (steer && r.tick % 22 === 0) {
          const u = testDriver(r)
          input = {
            ...u,
            turn: Math.sign(u.turn) * +(Math.abs(u.turn) > 0.31),
            gas: +(u.gas > 0.4),
            brake: +(u.brake > 0.5),
          }
        }
        step(r, input)
      }
      assert(r.player.time > 0)
      if (!steer) assert(standings(r).indexOf(r.player) > 0)
      times.push(r.player.time)
    }
    assert(times[0] > times[1] + 10)
  }
})

test('mountains cannot overlap the road at a distant switchback', async () => {
  const { clearOfRoad } = await import('../src/world.js')
  for (const track of tracks) {
    for (const point of track.samples.filter((_, i) => i % 100 === 0)) {
      assert.equal(clearOfRoad(track, point.x + 310, point.z, 360), false)
    }
    assert(clearOfRoad(track, 30000, 30000, 500))
  }
})
