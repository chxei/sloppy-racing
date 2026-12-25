import assert from 'node:assert/strict'
import { cars } from '../src/cars.js'
import { race, step, testDriver, recordKey } from '../src/race.js'
import { tracks, weather as skies } from '../src/tracks.js'
const keys = new Set()
let min = Infinity,
  max = 0
for (const [car, c] of cars.entries()) {
  for (const box of c.boxes.keys())
    for (const track of tracks.keys())
      for (const weather of skies.keys())
        for (const manual of [true, false])
          for (const nitro of [true, false])
            for (const police of [true, false]) {
              const r = race({ car, box, track, weather, manual, nitro, police })
              const key = recordKey(r)
              assert(!keys.has(key))
              keys.add(key)
              while (r.elapsed < 480 && r.racers.some((a) => !a.time)) {
                if (r.tick % 10 === 0) testDriver(r)
                step(r, r.player.input)
              }
              for (const a of r.racers) {
                assert(a.time && a.sectors.length === 3, key + ' ' + a.c.id + ' stuck at ' + a.s)
                min = Math.min(min, a.time)
                max = Math.max(max, a.time)
              }
            }
  console.log(c.name, c.year, keys.size, 'races complete')
}
console.log('All six racers finished every race. Time range (s)', min, max)
