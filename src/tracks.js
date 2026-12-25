import { mix, clamp } from './cars.js'
export const weather = [
  { id: 'clear', grip: 1, haze: 870, sky: '#2779ae', sun: '#fff0c7', fog: '#c9dde3' },
  { id: 'sunset', grip: 1, haze: 710, sky: '#284776', sun: '#ffb46d', fog: '#ffb38a' },
  { id: 'rain', grip: 0.78, haze: 400, sky: '#30465b', sun: '#96bddc', fog: '#92a4b0' },
  { id: 'fog', grip: 0.95, haze: 185, sky: '#7b98ae', sun: '#dae7eb', fog: '#d3dcde' },
  { id: 'snow', grip: 0.52, haze: 325, sky: '#527497', sun: '#d9eaff', fog: '#e3edf6' },
]
// Apex distance, signed change of heading in degrees, transition length.
// Positive curvature turns right. The integrated cosine bell has zero curvature at both ends.
const coast = [
  [380, 33, 230],
  [655, -46, 215],
  [895, 32, 155],
  [1090, 57, 197],
  [1320, -66, 220],
  [1590, -32, 180],
  [1880, 41, 240],
  [2360, -52, 270],
  [2630, 32, 204],
  [2870, 51, 196],
  [3100, -78, 214],
  [3390, 29, 214],
  [3710, -32, 190],
  [3990, 70, 210],
  [4190, -62, 180],
  [4410, -34, 200],
  [4690, 52, 255],
  [4910, 37, 154],
  [5140, -41, 225],
]
const alpine = [
  [290, -40, 170],
  [514, 58, 206],
  [716, -63, 177],
  [910, 25, 148],
  [1090, 86, 175],
  [1260, -54, 143],
  [1450, -112, 182],
  [1650, 55, 165],
  [1890, 122, 174],
  [2100, -61, 150],
  [2310, -131, 183],
  [2520, 53, 179],
  [2760, 108, 178],
  [2940, -57, 150],
  [3140, -62, 194],
  [3540, 36, 223],
  [3790, -75, 208],
  [4020, 117, 193],
  [4210, -39, 136],
  [4400, -132, 195],
  [4620, 53, 180],
  [4820, 111, 160],
  [5020, -69, 171],
  [5220, -64, 176],
  [5420, 68, 173],
  [5590, 41, 140],
  [5780, -57, 182],
]
function track(id, length, turns, hills, tunnels, bridges, villages) {
  const samples = []
  let x = 0,
    z = 0,
    yaw = 0
  for (let s = -100; s <= length + 400; s += 2) {
    let k = 0
    for (const [at, angle, size] of turns) {
      const t = (s - at) / size
      if (Math.abs(t) < 0.5) k = ((1 + Math.cos(t * 2 * Math.PI)) * angle * Math.PI) / (180 * size)
    }
    const i = Math.max(
      1,
      hills.findIndex(([at]) => at >= s),
    )
    const [a, h] = hills[i - 1],
      [b, j] = hills[i]
    const t = clamp((s - a) / (b - a))
    const y = mix(h, j, 0.5 - 0.5 * Math.cos(Math.PI * t))
    const grade = ((j - h) * 1.571 * Math.sin(Math.PI * t)) / (b - a)
    const inside = (ranges) => ranges.some(([a, b]) => s >= a && s < b)
    samples.push({
      s,
      x,
      y,
      z,
      yaw,
      k,
      grade,
      bank: clamp(k * 8, -0.115, 0.115),
      tunnel: inside(tunnels),
      bridge: inside(bridges),
      village: inside(villages),
    })
    yaw += k * 2
    x += Math.sin(yaw) * 2
    z -= Math.cos(yaw) * 2
  }
  const get = (s) => samples[clamp(Math.round(s / 2) + 50, 0, samples.length - 1)]
  function point(s, d = 0, up = 0) {
    const p = get(s),
      sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw),
      delta = s - p.s
    return [p.x + cs * d + sn * delta, p.y + delta * p.grade + up - d * p.bank, p.z + sn * d - cs * delta]
  }
  return { id, length, turns, get, point, samples, tunnels, bridges }
}
export const tracks = [
  track(
    'coast',
    5400,
    coast,
    [
      [-100, 16],
      [500, 22],
      [1020, 11],
      [1600, 36],
      [2210, 42],
      [2760, 25],
      [3400, 46],
      [4190, 19],
      [4760, 31],
      [5430, 9],
      [5900, 11],
    ],
    [
      [1650, 1840],
      [3510, 3750],
    ],
    [
      [1980, 2260],
      [4650, 4850],
    ],
    [
      [430, 890],
      [2870, 3200],
      [4990, 5500],
    ],
  ),
  track(
    'alpine',
    6000,
    alpine,
    [
      [-100, 110],
      [590, 132],
      [1100, 108],
      [1790, 165],
      [2470, 217],
      [3100, 266],
      [3490, 277],
      [4090, 226],
      [4990, 152],
      [5600, 130],
      [6000, 112],
      [6500, 112],
    ],
    [
      [960, 1100],
      [3160, 3470],
      [5080, 5200],
    ],
    [
      [1830, 2070],
      [3540, 3830],
      [4690, 4810],
    ],
    [
      [550, 810],
      [2850, 3080],
      [5400, 6000],
    ],
  ),
]
export function corner(track, s, grip) {
  const turn = track.turns.find(([at, , span]) => s < at + span * 0.24)
  if (!turn) return null
  const [at, angle, size] = turn
  const speed = Math.sqrt((13 * grip * size * 90) / Math.PI / Math.abs(angle))
  return { distance: Math.max(0, at - s), right: angle > 0, speed }
}
