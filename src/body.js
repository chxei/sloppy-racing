import { clamp, mix } from './cars.js'
import { block, grid, line, mesh, texture } from './mesh.js'
import { random } from './art.js'

// Shoulder heights from nose to tail in metres. The other measurements control
// plan-view taper at the doors, hood relief over the front axle and corner radii.
const profiles = {
  nc: [[0.59, 0.815, 0.743, 0.886, 0.772], 0.932, 0.093, 0.36, 0.35],
  f40: [[0.495, 0.757, 0.727, 0.852, 0.828], 0.942, 0.065, 0.245, 0.22],
  srt: [[0.821, 0.948, 0.954, 1.056, 1.002], 0.982, 0.016, 0.32, 0.34],
  c63: [[0.76, 0.889, 0.883, 0.974, 0.928], 0.941, 0.012, 0.34, 0.32],
  m5: [[0.772, 0.916, 0.909, 0.993, 0.943], 0.977, 0.018, 0.39, 0.37],
  gt2: [[0.581, 0.858, 0.785, 0.931, 0.789], 0.909, 0.138, 0.47, 0.48],
  acr: [[0.552, 0.824, 0.752, 0.941, 0.816], 0.891, 0.092, 0.414, 0.36],
  gr: [[0.593, 0.81, 0.816, 0.971, 0.89], 0.913, 0.096, 0.416, 0.386],
  ct5: [[0.777, 0.936, 0.94, 1.043, 0.991], 0.964, 0.028, 0.375, 0.372],
  voodoo: [[0.724, 0.922, 0.903, 1.016, 0.941], 0.947, 0.018, 0.294, 0.31],
}

export const bell = (d, span) => Math.exp(-((d / span) ** 2))
const curve = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))

// Unwrap the side skin in vehicle space so the paint and stamped features
// keep their scale where the wheel arches compress the rows of the mesh.
function sidePaint(c, shell, nose, tail, axle, detail) {
  const mat = shell.clone()
  const size = detail ? 1536 : 512
  mat.map = texture(size, size / 4, (ctx, w, h) => {
    const x = (z) => ((z - nose) / (tail - nose)) * w
    const gradient = ctx.createLinearGradient(0, 0, 0, h)
    for (const [t, value] of [
      [0, 249],
      [0.19, 255],
      [0.29, 246],
      [0.67, 242],
      [0.84, 234],
      [0.91, 212],
      [1, 240],
    ])
      gradient.addColorStop(t, 'rgb(' + value + ' ' + value + ' ' + value + ')')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
    for (const a of [-axle, axle]) {
      const radius = ((c.radius + 0.04) * w) / (tail - nose)
      const well = ctx.createRadialGradient(x(a), h * 0.73, radius * 0.87, x(a), h * 0.73, radius * 1.39)
      well.addColorStop(0, '#12131975')
      well.addColorStop(0.37, '#12131923')
      well.addColorStop(1, '#12131900')
      ctx.fillStyle = well
      ctx.fillRect(x(a) - radius * 1.4, 0, radius * 2.8, h)
    }
    const blend = ctx.createLinearGradient(0, 0, w, 0)
    blend.addColorStop(0, '#fff')
    blend.addColorStop(0.075, '#ffffff00')
    blend.addColorStop(0.925, '#ffffff00')
    blend.addColorStop(1, '#fff')
    ctx.fillStyle = blend
    ctx.fillRect(0, 0, w, h)
    if (detail) {
      const rng = random(31),
        image = ctx.getImageData(0, 0, w, h)
      for (let i = 0; i < image.data.length; i += 4) {
        const grain = (rng() - 0.5) * 10
        for (let k = 0; k < 3; k++) image.data[i + k] += grain
      }
      ctx.putImageData(image, 0, 0)
    }
  })
  mat.map.anisotropy = 4
  return mat
}

export function bodywork(body, c, detail, materials) {
  const { shell, rubber, dark, trim, grille } = materials
  const w = c.width / 2,
    l = c.length / 2,
    r = c.radius,
    axle = c.base / 2
  const [levels, waist, relief, noseRadius, tailRadius] = profiles[c.id]
  const nose = -l + noseRadius,
    tail = l - tailRadius
  const sedan = c.roof === 'saloon',
    wedge = c.id === 'f40'
  const bottom = sedan ? 0.148 : 0.123
  const clearance = r + (sedan ? 0.042 : 0.031)
  const skin = sidePaint(c, shell, nose, tail, axle, detail)
  const panel = (mat, nx, ny, fn) => {
    const g = grid(nx, ny, fn)
    if (mat === skin) {
      const { position, uv } = g.attributes
      for (let i = 0; i < position.count; i++) {
        const z = position.getZ(i)
        uv.setXY(i, (z - nose) / (tail - nose), (position.getY(i) - bottom) / (belt(z) - bottom))
      }
    }
    if (mat === grille) {
      // Keep the mesh pitch consistent on both full-width and corner intakes.
      const p = g.attributes.position
      const distance = (i, j) =>
        Math.hypot(p.getX(i) - p.getX(j), p.getY(i) - p.getY(j), p.getZ(i) - p.getZ(j))
      const u = distance(0, nx) / 0.56,
        v = distance(0, ny * (nx + 1)) / 0.26
      for (let i = 0; i < p.count; i++)
        g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * u, g.attributes.uv.getY(i) * v)
    }
    return mesh(body, g, mat)
  }
  const seam = (fn, radius = 0.0033, mat = rubber, n = 17) =>
    line(body, mat, curve(detail ? n : Math.max(4, Math.ceil(n * 0.4)), fn), radius)

  // Cubic Hermite sections keep the longitudinal tangent continuous across
  // the cowl, waist and both wheel centres.
  const stations = [nose, -axle, 0, axle, tail]
  const slope = [wedge ? 0.54 : 0.46, 0.025, sedan ? 0.043 : 0.018, 0.014, wedge ? 0 : -0.23]
  function belt(z) {
    const i = z < -axle ? 0 : z < 0 ? 1 : z < axle ? 2 : 3
    const length = stations[i + 1] - stations[i]
    const t = (z - stations[i]) / length
    return (
      mix(levels[i], levels[i + 1], t * t * (3 - 2 * t)) +
      length * t * (1 - t) * (slope[i] * (1 - t) - slope[i + 1] * t)
    )
  }
  const width = (z) =>
    w *
    (waist +
      (1 - waist) * bell(Math.abs(z) - axle, 0.57) -
      (wedge ? 0.041 : 0.087) * clamp((Math.abs(z) - axle) / (z < 0 ? -nose - axle : tail - axle)) ** 2)
  function flank(z, t, s = 1, offset = 0) {
    const y = mix(bottom, belt(z), t)
    const dz = Math.abs(z) - axle
    const bulge = bell(dz, 0.48)
    const arch = bell(Math.hypot(dz, Math.max(0, y - r)) - clearance, 0.086)
    const crease = bell(t - (0.745 + (0.055 * z) / l), wedge ? 0.023 : 0.055)
    const kick = bell(t - (0.184 + 0.124 * (z / axle + 1) ** 2), 0.076) * bell(z - 0.39, 0.77)
    const ends = clamp(dz / (z < 0 ? -nose - axle : tail - axle)) ** 3
    const tuck = 0.108 * (1 - t) ** 3 + 0.031 * bell(t - 0.35, 0.21) + 0.105 * t ** 13 + 0.026 * t ** 50
    const x =
      width(z) *
      (1 -
        tuck +
        0.016 * crease +
        0.015 * kick +
        bulge * (0.086 * (1 - t) ** 3 + 0.028 * t ** 9) +
        (0.026 + 0.044 * t ** 8) * arch -
        (1 - waist) * 0.38 * bell(t - 0.38, 0.23) * (1 - bulge))
    return [s * (x + offset), y, z - Math.sign(z) * ends * (0.097 * (1 - t) ** 3 + 0.031 * t ** 9)]
  }

  // A shared cross section places the deck, bumper, trim and light housings
  // on the same rounded corners. q runs from the centre line to either side.
  const span = (q) => q + 0.72 * q ** 9 * (1 - Math.abs(q))
  function depth(q, t, end) {
    const round = end < 0 ? noseRadius : tailRadius
    const rim = end < 0 ? 0.107 : 0.059
    const bumper = 0.035 * bell(t - 0.31, 0.15) - 0.038 * bell(t - 0.61, 0.18) - 0.114 * (1 - t) ** 5
    return (round - 0.033 + bumper - rim * t ** 17) * (1 - 0.47 * q * q - 0.53 * q ** 6)
  }
  function crown(z, q) {
    const x = span(q),
      centre = 1 - x * x
    const fender = relief * bell(z + axle, 0.81) + (1 - waist) * 0.83 * bell(z - axle, 0.72)
    const power = c.id === 'acr' || c.roof === 'pony' || c.id === 'c63'
    return (
      0.042 * centre -
      fender * (1 - x ** 4) +
      (power ? 0.056 : 0.012) * bell(x, 0.39) * bell(z + axle, 0.78) * centre +
      0.013 * bell(Math.abs(x) - 0.62, 0.11) * bell(z + axle, 0.86) * centre
    )
  }
  function face(end, q, t, offset = 0) {
    const z = end < 0 ? nose : tail
    const [x, y, corner] = flank(z, t)
    return [
      span(q) * (x + offset),
      y + crown(z, q) * t ** 6 + offset * t ** 12,
      mix(z, corner, q ** 4) + end * (depth(q, t, end) + offset),
    ]
  }
  function deck(z, q, offset = 0) {
    const end = z < 0 ? -1 : 1,
      limit = end < 0 ? nose : tail
    const blend = clamp((Math.abs(z) - axle) / (Math.abs(limit) - axle))
    const [x, y, corner] = flank(z, 1)
    return [
      span(q) * x,
      y + crown(z, q) + offset,
      mix(z, corner, q ** 4) + end * depth(q, 1, end) * blend ** 2,
    ]
  }
  // Sample on the arc itself to avoid nearly coincident columns around the wheels.
  const cuts = curve(detail ? 110 : 48, (u) => mix(nose, tail, u)).filter(
    (z) => Math.abs(Math.abs(z) - axle) > clearance + 0.014,
  )
  const arcs = detail ? 40 : 20
  for (const a of [-axle, axle]) {
    for (let i = 0; i <= arcs; i++) cuts.push(a + clearance * Math.cos((Math.PI * i) / arcs))
    for (const s of [-1, 1]) cuts.push(a + s * (clearance + 0.001))
  }
  cuts.sort((a, b) => a - b)
  const section = (u) => cuts[Math.round(u * (cuts.length - 1))]
  const roll = (v) => 1 - (1 - v) ** 1.65
  // Match the rows at both bumper seams, even on the lower-detail cars.
  const rows = detail ? 26 : 14
  const cross = detail ? 56 : 32
  panel(shell, cuts.length - 1, cross, (u, v) => deck(section(u), 2 * v - 1))
  for (const end of [-1, 1]) panel(shell, cross, rows, (u, v) => face(end, 2 * u - 1, roll(v)))
  block(body, rubber, 0, bottom + 0.043, 0, 1.51 * w, 0.09, tail - nose)
  if (detail && (c.id === 'gt2' || c.id === 'acr')) {
    const badge = dark.clone()
    badge.alphaTest = 0.45
    badge.map = texture(256, 64, (ctx) => {
      ctx.fillStyle = '#fff'
      ctx.font = 'bold italic 52px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(c.id === 'gt2' ? 'GT2 RS' : 'ACR', 128, 52)
    })
    for (const s of [-1, 1])
      panel(badge, 10, 3, (u, v) => flank(-0.395 - s * (u - 0.5) * 0.235, 0.147 + v * 0.078, s, 0.005))
  }
  const gap = axle - clearance
  for (const s of [-1, 1]) {
    panel(skin, cuts.length - 1, rows, (u, v) => {
      const z = section(u),
        d = Math.abs(Math.abs(z) - axle)
      const y = d > clearance + 0.00001 ? bottom : r + Math.sqrt(Math.max(0, clearance ** 2 - d ** 2))
      return flank(z, mix((y - bottom) / (belt(z) - bottom), 1, roll(v)), s)
    })
    for (const a of [-axle, axle]) {
      // Return the painted arch lip into the black inner wheel well.
      function lip(u, v) {
        const angle = Math.PI * clamp((u - 0.1) / 0.8)
        const radius = clearance + 0.028 * v
        const z = a + radius * Math.cos(angle)
        const y = r + radius * Math.sin(angle) - (r - bottom) * clamp((Math.abs(u - 0.5) - 0.4) * 10)
        return flank(z, (y - bottom) / (belt(z) - bottom), s, 0.004 + 0.009 * (1 - v * v))
      }
      panel(shell, arcs + 10, 3, lip)
      panel(rubber, arcs + 10, 2, (u, v) => {
        const [x, y, z] = lip(u, 0)
        return v === 1 ? [s * (w - 0.35), bottom, a] : [mix(x, s * (w - 0.35), 2 * v), y, z]
      })
    }

    // A sculpted sill with a rising kick ahead of the rear wheel.
    const rocker = (u, v) => {
      const z = mix(-gap, gap, u)
      return flank(z, v * (0.082 + 0.122 * u ** 4), s, 0.036 * (1 - v ** 2) + 0.006)
    }
    panel(shell, 32, 5, rocker)
    panel(dark, 32, 4, (u, v) => {
      const [x, y, z] = rocker(u, 0)
      return [x + s * (0.022 * Math.sin(Math.PI * v) - 0.058 * v ** 5), y - 0.032 * v, z]
    })
    if (wedge)
      for (const [a, b] of [
        [nose, -axle - clearance],
        [-gap, gap],
        [axle + clearance, tail],
      ])
        seam((u) => flank(mix(a, b, u), 0.51, s, 0.004), 0.012, dark)
    const intake = wedge || c.id === 'gt2' || c.id === 'gr'
    const vent = c.id === 'acr' || c.id === 'c63' || c.id === 'm5'
    if (intake || vent) {
      const small = c.id === 'm5' || c.id === 'c63'
      const duct = (u, v) => {
        const t = small ? 0.564 + v * 0.126 : 0.125 + v * (wedge ? 0.61 : 0.544)
        const sweep =
          c.id === 'gr' ? 0.159 * (1 - v) ** 2 : c.id === 'gt2' ? 0.064 * Math.sin(Math.PI * v) : 0
        const d = small
          ? 0.076 + 0.23 * u
          : 0.05 + (0.035 + 0.19 * v) * u + (intake ? 0.031 : 0.129) * (1 - v) + sweep
        return flank((intake ? 1 : -1) * (gap - d), t, s, 0.009)
      }
      panel(grille, 10, 10, duct)
      for (const edge of [0, 1]) seam((v) => duct(edge, v), 0.009, dark)
      if (!small) {
        seam((v) => duct(1, v), 0.014, shell)
        seam((u) => duct(u, 1), 0.011, dark)
      }
      if (vent || c.id === 'gt2')
        for (let j = 1; j < 4; j++) seam((u) => duct(u, j / 4), 0.005, small ? trim : dark)
    }
    const division = c.id === 'srt' ? 0.005 : 0.072
    const start = -gap + (vent && c.id !== 'm5' ? 0.34 : sedan ? 0.11 : 0.09)
    const end = gap - (intake ? 0.29 : sedan ? 0.019 : 0.155)
    const doors = sedan
      ? [
          [start, division],
          [division, end],
        ]
      : [[start, end]]
    for (const [a, b] of doors) {
      const edge = (v, back) => {
        const z = back
          ? b - 0.024 * (1 - v) - 0.152 * (1 - v) ** 6
          : a - 0.028 * Math.sin(Math.PI * v) + 0.048 * (1 - v) ** 7
        return flank(z, 0.098 + 0.897 * v, s, 0.003)
      }
      if (a === start) seam((v) => edge(v, false))
      seam((v) => edge(v, true))
      seam((u) => flank(mix(edge(0, false)[2], edge(0, true)[2], u), 0.098, s, 0.003))
      const handle = (u, v) => {
        const z = b - 0.167 + (u - 0.5) * 0.166
        return flank(
          z,
          0.756 + (0.055 * z) / l + (v - 0.5) * 0.048,
          s,
          0.005 + 0.018 * Math.sin(Math.PI * u) ** 0.5 * Math.sin(Math.PI * v),
        )
      }
      panel(dark, 12, 6, handle)
      seam((u) => handle(0.04 + 0.92 * u, 0.54), 0.012, sedan ? trim : shell)
    }
    if (wedge) {
      for (let j = 0; j < 4; j++)
        panel(rubber, 4, 7, (u, v) =>
          flank(axle + 0.449 + j * 0.064 + u * 0.033 - v * 0.065, 0.61 + v * 0.265, s, 0.008),
        )
    }
    if (detail && s === (c.id === 'nc' || c.id === 'gr' ? -1 : 1) && !wedge) {
      seam((u) => {
        const z = axle + 0.419 + 0.065 * Math.cos(2 * Math.PI * u)
        return flank(z, 0.637 + 0.098 * Math.sin(2 * Math.PI * u), s, 0.003)
      })
    }
  }
  // Opponents retain the same outlines with fewer subdivisions on trim.
  const reduce = (n) => (n < 6 ? n : Math.ceil(n / 2))
  const trimPanel = detail ? panel : (mat, nx, ny, fn) => panel(mat, reduce(nx), reduce(ny), fn)
  return { panel: trimPanel, seam, deck, face, nose, tail, axle, w, l }
}
