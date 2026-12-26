import * as T from 'three'
import { mix } from './cars.js'
import { ball, line, mesh } from './mesh.js'
import { bell } from './body.js'

// Longitudinal stations for the cowl, header, rear header and glass base,
// followed by roof half-width, rear drop and quarter-window termination.
const roofs = {
  nc: [-0.674, -0.213, 0, 0.805, 0.758, 0, 0],
  f40: [-1.24, -0.427, 0.232, 1.473, 0.683, 0.03, 0.435],
  srt: [-1.08, -0.286, 0.812, 1.747, 0.738, 0.04, 0.685],
  c63: [-0.893, -0.196, 0.634, 1.534, 0.715, 0.06, 0.55],
  m5: [-1.06, -0.321, 0.798, 1.633, 0.751, 0.05, 0.651],
  gt2: [-0.905, -0.196, 0.494, 1.654, 0.686, 0.101, 0.519],
  acr: [-0.553, 0.158, 0.737, 1.542, 0.687, 0.053, 0.488],
  gr: [-0.692, 0.038, 0.666, 1.548, 0.655, 0.09, 0.493],
  ct5: [-0.987, -0.191, 0.686, 1.862, 0.707, 0.086, 0.672],
  voodoo: [-0.813, -0.024, 0.703, 1.837, 0.67, 0.074, 0.493],
}

export function cabin(body, c, detail, shape, m) {
  const { panel, seam, deck, nose, tail, w } = shape
  const { shell, rubber, dark, glass, trim, grille } = m
  const [start, header, back, end, roofWidth, drop, quarter] = roofs[c.id]
  const open = c.roof === 'open',
    wedge = c.id === 'f40',
    sedan = c.roof === 'saloon'
  const stripes = c.id === 'acr' || c.roof === 'pony'
  const h = c.height
  const stripe = c.id === 'acr' ? m.crimson : m.ivory

  // The roof and side glass share a curved rail. Its front and rear tangents
  // ease into the roof at different rates for a fastback and a three-box body.
  function rail(t) {
    const z = t < 1 ? mix(start, header, t) : t < 2 ? mix(header, back, t - 1) : mix(back, end, t - 2)
    const base = deck(z, 0.95)
    const v = t < 1 ? t : t < 2 ? 1 : 3 - t
    const top = h - (open || wedge ? 0.087 : 0.114)
    let y
    if (t < 1) y = mix(deck(start, 0.95)[1], top, t) + (open || wedge ? 0.018 : 0.219) * t ** 2 * (1 - t)
    else if (t < 2) y = top - drop * (t - 1) ** 2 + (wedge ? 0.012 : 0.099) * (t - 1) * (2 - t)
    else y = mix(deck(end, 0.95)[1], top - drop, v) + (wedge ? 0.018 : 0.165) * v ** 2 * (1 - v)
    const x = mix(base[0], w * (roofWidth - 0.024 * Math.min(1, t - 1)), v)
    return { x, y, z, base }
  }
  function canopy(t, q, rise = 0) {
    const { x, y, z } = rail(t)
    const edge = 1 - q * q
    const bubble = c.id === 'gr' || c.id === 'acr' ? 0.024 * bell(q, 0.22) * bell(t - 1.5, 0.75) : 0
    const sweep =
      t < 1 ? mix(-0.158, -0.086, t) : t < 2 ? mix(-0.086, 0.078, t - 1) : mix(0.078, 0.129, t - 2)
    const roll = 0.068 * edge - 0.015 * q ** 12 + 0.015 - bubble
    const p = [q * x, y + roll + rise, z + sweep * edge]
    if (t >= 0.32 && t <= 2.68) return p
    const k = Math.min(t, 3 - t) / 0.32
    const b = deck(t < 1 ? start - 0.158 * edge : end + 0.129 * edge, q * 0.95, rise)
    const a = rail(t < 1 ? 0 : 3)
    return [
      p[0] + (b[0] - q * a.x) * (1 - k),
      p[1] + (b[1] - a.y - roll - rise) * (1 - k),
      mix(b[2] + z - a.z, p[2], k),
    ]
  }
  function windowSide(t, v, s, offset = 0) {
    const { x, y, z, base } = rail(t)
    return [
      s * (mix(base[0], x, v) + (0.029 * Math.sin(Math.PI * v) * (y - base[1])) / 0.43 + offset),
      mix(base[1], y, v),
      mix(base[2], z, v),
    ]
  }
  function glassPanel(rear) {
    const at = (u, v) => canopy(rear ? 3 - v : v, 2 * u - 1)
    panel(glass, 32, 16, at)
    for (const s of [-1, 1]) {
      const pillar = (u, v) =>
        canopy(rear ? 3 - v : v, s * (1 - u * (rear ? 0.155 - 0.078 * v : 0.058)), 0.004)
      panel(open ? dark : shell, 5, 16, pillar)
      seam((v) => pillar(1, v), 0.009, rubber)
    }
    for (const v of [0, 1]) seam((u) => at(u, v), open ? 0.024 : 0.006, rubber)
    if (rear && !wedge && detail)
      for (let i = 1; i < 12; i++) seam((u) => canopy(3 - i / 12, (u - 0.5) * 1.78, 0.002), 0.0014, dark, 12)
    if (!rear && detail)
      for (const s of [-1, 1]) {
        seam((u) => canopy(0.051 + 0.073 * u, s * (0.867 - 0.79 * u), 0.006), 0.008, rubber)
        seam((u) => canopy(0.051 + 0.039 * u, s * (0.55 - 0.52 * u), 0.009), 0.005, dark)
      }
  }
  if (open) {
    glass.transparent = true
    glass.opacity = 0.44
    cockpit(body, shape, m)
  } else {
    glassPanel(true)
    panel(shell, 32, 18, (u, v) => canopy(1 + v, 2 * u - 1))
    for (const s of [-1, 1]) {
      panel(shell, 60, 10, (u, v) => windowSide(3 * u, v, s))
      // The side windows follow the roof, with a rising sill and a broad
      // painted sail panel behind the quarter light.
      const sideGlass = (u, v, offset = 0) => {
        const t = mix(0.099 + 0.123 * v ** 3, 2 + quarter - 0.115 * (1 - v) ** 4 - 0.212 * v ** 3, u)
        const { y, base } = rail(t)
        const span = Math.max(0.018, y - base[1])
        const bottom = Math.min(0.4, (0.014 + (sedan ? 0.012 : 0.047) * u ** 4) / span)
        const upper = Math.max(0.56, 1 - (0.038 + 0.019 * u ** 6) / span)
        return windowSide(t, mix(bottom, upper, v), s, 0.009 + offset)
      }
      panel(glass, 48, 8, sideGlass)
      for (const edge of [0, 1]) {
        seam((u) => sideGlass(u, edge), 0.012, rubber, 40)
        seam((v) => sideGlass(edge, v), 0.011, rubber, 10)
        if (sedan && detail)
          seam(
            (u) => {
              const [x, y, z] = sideGlass(u, edge)
              return [x + s * 0.007, y + (edge ? 0.011 : -0.011), z]
            },
            0.005,
            trim,
            40,
          )
      }
      const post = sedan ? 0.46 : wedge ? 0.67 : 0.694
      panel(rubber, 2, 10, (u, v) =>
        sideGlass(post + (u - 0.5) * (sedan ? 0.052 : 0.031) + 0.034 * (1 - v), v, 0.004),
      )
      if (sedan) seam((v) => sideGlass(0.897 - 0.065 * v, v), 0.012, rubber)
      seam((u) => windowSide(3 * u, 1, s), 0.016, shell, 40)
      if (stripes) panel(stripe, 6, 20, (u, v) => canopy(1 + v, s * (0.024 + 0.225 * u), 0.003))
    }
    if (wedge) {
      for (let i = 0; i < 9; i++)
        panel(dark, 26, 4, (u, v) =>
          canopy(2.105 + 0.096 * i + 0.052 * v, (2 * u - 1) * 0.844, 0.012 + 0.018 * v),
        )
    }
    if (c.id === 'gt2') {
      for (let i = 0; i < 8; i++)
        panel(grille, 32, 3, (u, v) => deck(mix(end, tail, (i + v * 0.72) / 8), 1.33 * u - 0.665, 0.005))
    }
  }
  glassPanel(false)
  for (const s of [-1, 1]) {
    seam((v) => canopy(v, s), open ? 0.032 : 0.02, open ? rubber : shell)
    const [baseX, baseY, z] = deck(start + 0.137, 0.95)
    line(
      body,
      dark,
      [
        [s * baseX, baseY, z],
        [s * (w - 0.056), baseY + 0.058, z + 0.022],
        [s * (w + 0.039), baseY + 0.094, z + 0.066],
      ],
      0.023,
    )
    const pod = (u, v) => {
      const a = u * Math.PI * 2
      return [
        s * (w + 0.052 + v * 0.124 * Math.cos(a)),
        baseY + 0.116 + v * (0.055 * Math.sin(a) + 0.016 * Math.cos(a)),
        z + 0.119 - 0.033 * v * Math.cos(a),
      ]
    }
    panel(shell, 24, 9, (u, v) => {
      const [x, y, b] = pod(u, Math.sin(v * 1.74))
      return [x, y, b - 0.137 * Math.cos(v * 1.571)]
    })
    panel(dark, 24, 5, (u, v) => pod(u, v))
    panel(trim, 24, 5, (u, v) => {
      const [x, y, b] = pod(u, 0.87 * v)
      return [x, y, b + 0.008 - 0.004 * v * v]
    })
    if (detail) {
      if (!wedge)
        seam((u) =>
          deck(
            mix(nose, start - 0.064, u),
            s * (c.id === 'gt2' ? 0.472 + 0.11 * u : 0.571 + 0.137 * u),
            0.002,
          ),
        )
      seam((u) => deck(mix(end + 0.044, tail, u), s * (0.697 - 0.135 * u), 0.002))
    }
    if (stripes)
      for (const [a, b] of [
        [nose, start - 0.1],
        [end + 0.101, tail],
      ])
        panel(stripe, 40, 5, (u, v) => deck(mix(a, b, u), s * (0.021 + 0.182 * v), 0.004))
    if (wedge || c.id === 'gt2' || stripes) {
      const count = wedge ? 1 : c.id === 'gt2' ? 4 : 5
      for (let i = 0; i < count; i++) {
        const z = mix(nose, start, 0.33) + 0.069 * i
        const vent = (u, v) =>
          deck(
            z + (wedge ? 0.279 : 0.044) * v,
            s * ((c.id === 'gt2' ? 0.695 : 0.28) + u * (wedge ? 0.18 - 0.14 * v : 0.194)),
            0.006,
          )
        panel(grille, 10, 5, vent)
        seam((u) => vent(u, 1), 0.006, dark, 10)
      }
    }
  }
}

function cockpit(body, shape, m) {
  const { panel, deck, seam } = shape
  const { rubber, dark, trim, stitch } = m
  const rim = (u, v) => {
    const a = u * Math.PI * 2
    return deck(
      0.016 + (0.846 - 0.042 * v) * Math.sin(a),
      (0.952 - 0.046 * v) * Math.cos(a),
      0.007 + 0.014 * v,
    )
  }
  panel(rubber, 80, 4, rim)
  panel(dark, 48, 38, (u, v) =>
    deck(0.016 + 0.827 * (2 * v - 1), 0.933 * (2 * u - 1) * Math.sqrt(1 - (2 * v - 1) ** 2), 0.011),
  )
  ball(body, rubber, 0, 0.807, -0.512, 0.636, 0.089, 0.204)
  for (const s of [-1, 1]) {
    const x = 0.335 * s
    const seat = (u, v) => {
      const a = 2 * u - 1
      return [
        x + a * (0.182 + 0.041 * Math.sin(v * Math.PI) - 0.076 * v ** 5),
        0.774 + 0.336 * v,
        0.286 + 0.122 * v - 0.096 * a * a,
      ]
    }
    panel(rubber, 20, 12, seat)
    ball(body, dark, x, 0.918, 0.371, 0.207, 0.189, 0.094).rotation.x = 0.34
    ball(body, rubber, x, 1.094, 0.405, 0.119, 0.12, 0.08)
    for (const edge of [0.094, 0.906]) seam((v) => seat(edge, v), 0.003, stitch)
    ball(body, rubber, x, 0.866, 0.588, 0.211, 0.129, 0.106)
    seam(
      (u) => [x + 0.156 * Math.cos(u * Math.PI), 0.866 + 0.208 * Math.sin(u * Math.PI), 0.587],
      0.034,
      trim,
    )
    seam(
      (u) => [x + 0.127 * Math.cos(u * Math.PI), 0.866 + 0.187 * Math.sin(u * Math.PI), 0.586],
      0.018,
      rubber,
    )
  }
  mesh(body, new T.TorusGeometry(0.141, 0.014, 8, 32), rubber, -0.335, 0.875, -0.287).rotation.x = -0.31
  ball(body, dark, -0.335, 0.875, -0.287, 0.063, 0.064, 0.029)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.42
    seam(
      (u) => [
        -0.335 + 0.135 * Math.cos(a) * u,
        0.875 + 0.131 * Math.sin(a) * u,
        -0.287 - 0.041 * Math.sin(a) * u,
      ],
      0.014,
      trim,
      4,
    )
  }
}
