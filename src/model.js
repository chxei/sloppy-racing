import { glowMap } from './art.js'
import * as T from 'three'
import { group, paint, solid, mesh, grid, block, ball, line, texture, decal, bake } from './mesh.js'
import { mix, clamp } from './cars.js'

function wheel(c, detail) {
  const rim = group(),
    r = c.radius,
    segments = detail ? 64 : 24
  const rubber = paint(0x16181d, 0, 0.69)
  const alloy = paint(c.id === 'nc' || c.id === 'f40' ? 0xc2c8cf : 0x858d9c, 0.77, 0.18)
  const rotor = paint(0x60626a, 0.54, 0.48)
  const dark = paint(0x242731, 0.5, 0.28)
  // Lathe a rounded sidewall around the axle. Only the outboard face needs a hub.
  const profile = [
    [0, -0.09],
    [0.91, -0.107],
    [0.99, -0.092],
    [1, -0.08],
    [1, 0.08],
    [0.99, 0.096],
    [0.96, 0.107],
    [0.89, 0.115],
    [0.8, 0.108],
    [0.77, 0.095],
    [0.76, 0],
    [0, 0],
  ].map(([k, x]) => new T.Vector2(k * r, x))
  mesh(rim, new T.LatheGeometry(profile, segments), rubber).rotation.z = -Math.PI / 2
  function disc(radius, w, mat, x) {
    const part = mesh(rim, new T.CylinderGeometry(radius, radius, w, radius < 0.02 ? 8 : segments), mat, x)
    part.rotation.z = Math.PI / 2
    return part
  }
  function ring(k, size, x, mat) {
    mesh(rim, new T.TorusGeometry(r * k, size, 6, segments), mat, x).rotation.y = Math.PI / 2
  }
  ring(0.76, 0.013, 0.102, alloy)
  disc(r * 0.61, 0.014, rotor, 0.043)
  disc(r * 0.28, 0.043, dark, 0.066)
  disc(0.053, 0.019, alloy, 0.091)
  disc(0.029, 0.014, dark, 0.1)
  const split = c.id !== 'f40'
  const count = c.id === 'nc' ? 6 : 5
  for (let i = 0; i < count; i++) {
    const angle = (i * 2 * Math.PI) / count
    for (const s of split ? [-1, 1] : [0]) {
      const a = angle + s * 0.13
      const spoke = block(
        rim,
        alloy,
        0.092,
        Math.cos(a) * r * 0.446,
        Math.sin(a) * r * 0.446,
        0.021,
        r * 0.642,
        split ? 0.019 : 0.052,
      )
      spoke.rotation.set(a + s * 0.16, 0.24, -0.062)
    }
    if (!detail) continue
    disc(0.007, 0.01, rubber, 0.101)
      .position.setY(Math.cos(angle) * 0.041)
      .setZ(Math.sin(angle) * 0.041)
    for (let j = 0; j < 5; j++) {
      const t = angle + j * 0.2
      disc(0.004, 0.005, rubber, 0.051)
        .position.setY(Math.cos(t) * r * 0.54)
        .setZ(Math.sin(t) * r * 0.54)
    }
  }
  if (detail) {
    ring(0.69, 0.006, 0.087, dark)
    ring(0.85, 0.003, 0.113, rubber)
    ring(0.94, 0.002, 0.112, rubber)
    ring(0.79, 0.003, 0.109, alloy)
    ring(0.59, 0.002, 0.05, alloy)
    for (const x of [-0.065, -0.025, 0.025, 0.065]) ring(0.998, 0.002, x, dark)
  }
  bake(rim)
  return rim
}
export function model(c, detail = true, cop = false) {
  const car = group(),
    body = group(),
    w = c.width / 2,
    l = c.length / 2,
    h = c.height,
    r = c.radius
  car.add(body)
  const red = solid(0xfa2337),
    white = solid(0xfff7e6),
    dark = paint(0x10131b, 0.38, 0.38)
  const shell = new T.MeshPhysicalMaterial({
      color: cop ? 0x132134 : c.color,
      metalness: 0.38,
      roughness: 0.24,
      clearcoat: detail ? 1 : 0,
      clearcoatRoughness: 0.095,
      side: T.DoubleSide,
    }),
    light = paint(0xaab4bd, 0.85, 0.19)
  const rubber = paint(0x0c0e14, 0, 0.68),
    glass = paint(0x142139, 0.38, 0.08),
    lens = paint(0x9e0219, 0.34, 0.24)
  const open = c.roof === 'open',
    sedan = c.roof === 'saloon',
    mid = ['wedge', 'mid'].includes(c.roof)
  const height = h * (open ? 0.625 : mid ? 0.68 : 0.66)
  const front = -c.base / 2,
    rear = c.base / 2
  const flare = (z) => Math.exp(-(((Math.abs(z) - rear) / 0.45) ** 2))
  const width = (z) => w * (0.954 - 0.112 * Math.abs(z / l) ** 8 + 0.055 * flare(z))
  const belt = (z) =>
    height +
    0.052 * Math.sin((z / l) * 1.8) +
    (open ? 0.085 : 0.045) * flare(z) -
    (mid ? 0.254 : sedan ? 0.095 : 0.16) * Math.max(0, -z / l) ** 5 -
    0.038 * Math.max(0, z / l) ** 6
  const clearance = r + 0.032
  const arch = (z) => {
    const d = Math.abs(Math.abs(z) - rear)
    return d >= clearance ? 0.14 : r + Math.sqrt(clearance ** 2 - d ** 2)
  }
  const planes = detail ? 128 : 56
  const panel = (mat, x, y, f) => mesh(body, grid(x, y, f), mat)
  function side(z, t) {
    const shoulder = 0.057 * Math.sin(t * 2.98) - 0.024 * Math.sin(t * 6.28)
    const crease = 0.011 * Math.exp(-(((t - 0.76) / 0.058) ** 2))
    const x = width(z) * (0.932 + shoulder + crease + 0.062 * flare(z) * (1 - t) ** 2)
    return [x, mix(0.14, belt(z), t), z]
  }
  // Pin the ends of each wheel opening instead of stretching the door skin over the fenders.
  const cuts = Array.from({ length: planes + 1 }, (_, i) => l * ((2 * i) / planes - 1))
  for (const axle of [front, rear]) {
    for (const sign of [-1, 1])
      for (const d of [-0.01, -0.002, 0.001]) cuts.push(axle + sign * (clearance + d))
  }
  cuts.sort((a, b) => a - b)
  for (const s of [-1, 1]) {
    panel(shell, cuts.length - 1, 20, (u, v) => {
      const z = cuts[Math.round(u * (cuts.length - 1))]
      const t = (arch(z) - 0.14) / (belt(z) - 0.14)
      const [x, y] = side(z, mix(t, 1, v))
      return [s * x, y, z]
    })
    for (const axle of [front, rear]) {
      const path = Array.from({ length: 33 }, (_, i) => {
        const a = (i * Math.PI) / 32,
          z = axle + clearance * Math.cos(a)
        const y = r + clearance * Math.sin(a)
        return [s * side(z, (y - 0.14) / (belt(z) - 0.14))[0], y, z]
      })
      line(body, shell, path, 0.011)
      for (const end of [path[0], path[32]]) {
        const [x, , z] = end
        panel(rubber, 1, 1, (u, v) => [x - s * u * 0.27, mix(0.13, r, v), z])
      }
      panel(rubber, 32, 1, (u, v) => {
        const [x, y, z] = path[Math.round(u * 32)]
        return [x - s * 0.29 * v, y, z]
      })
    }
    block(body, dark, s * (w - 0.072), 0.124, 0, 0.092, 0.043, c.base - 2 * clearance)
    panel(shell, 28, 4, (u, v) => {
      const z = (2 * u - 1) * (rear - clearance)
      return [s * (width(z) * 0.96 - 0.032 * v), 0.142 + v * (0.048 + u ** 4 * 0.072), z]
    })
    const gap = (rear - clearance - 0.06) / (sedan ? 2 : 1)
    for (const z of sedan ? [-gap, gap] : [mid ? -0.13 : 0]) {
      const edge = mid ? gap - 0.14 : gap
      const points = [
        [-edge, 0.99],
        [-edge, 0.78],
        [-edge, 0.55],
        [-edge * 0.95, 0.27],
        [-edge * 0.8, 0.11],
        [edge * 0.7, 0.11],
        [edge * 0.92, 0.27],
        [edge, 0.55],
        [edge, 0.78],
        [edge, 1],
      ]
      line(
        body,
        dark,
        points.map(([d, t]) => {
          const [x, y, b] = side(z + d, t)
          return [s * (x + 0.004), y, b]
        }),
        0.004,
      )
      ball(
        body,
        light,
        s * side(z + edge * 0.73, 0.83)[0],
        side(z + edge * 0.73, 0.83)[1],
        z + edge * 0.73,
        0.018,
        0.016,
        0.087,
      )
    }
    if (mid || c.id === 'gt2' || c.id === 'acr') {
      const z = mid || c.id === 'gt2' ? rear - r - 0.17 : front + r + 0.16
      panel(dark, 6, 10, (u, v) => {
        const t = 0.18 + v * 0.51
        const [x, y, d] = side(z + (u - 0.5) * (0.046 + 0.14 * v) - v * 0.023, t)
        return [s * (x + 0.007), y, d]
      })
    }
  }
  // End caps and rolled shoulders meet the wheel arch surfaces.
  for (const end of [-1, 1]) {
    panel(shell, 40, 20, (u, v) => {
      const z = l * end,
        t = u * 2 - 1
      const [x, y] = side(z, v)
      return [
        t * x,
        y + 0.046 * (1 - t ** 6) * v ** 10 + 0.021 * Math.sin(t * 4) ** 2 * (1 - t ** 2) * v ** 10,
        z +
          end *
            (1 - t * t) *
            (0.04 +
              0.028 * Math.sin(v * Math.PI) +
              0.04 * Math.exp(-(((v - 0.29) / 0.12) ** 2)) -
              0.06 * (1 - v) ** 9),
      ]
    })
  }
  function upper(u, v) {
    const z = l * (2 * u - 1),
      t = v * 2 - 1
    const y = belt(z)
    return [
      side(z, 1)[0] * t,
      y + 0.046 * (1 - t ** 6) + 0.021 * Math.sin(t * 4) ** 2 * (1 - t ** 2),
      z + Math.sign(z) * 0.04 * (1 - t * t) * (z / l) ** 12,
    ]
  }
  panel(shell, cuts.length - 1, 40, (u, v) =>
    upper(0.5 + cuts[Math.round(u * (cuts.length - 1))] / (2 * l), v),
  )
  block(body, rubber, 0, 0.168, 0, w * 1.63, 0.13, 2 * l - 0.22)
  const start = l * (mid ? -0.57 : c.roof === 'long' ? -0.23 : -0.36)
  const end = l * (mid ? 0.49 : sedan ? 0.67 : c.roof === 'fast' ? 0.85 : 0.62)
  const crown = start + (open ? 0.465 : mid ? 0.83 : 0.68)
  const back = mid ? 0.29 : sedan ? 0.79 : c.roof === 'long' ? 0.62 : 0.5
  function pane(a, b, y1, y2, w1, w2, mat) {
    panel(mat, 18, 7, (u, v) => {
      const t = 2 * u - 1
      return [
        t * mix(w1, w2, v),
        mix(y1, y2, v) + 0.047 * (1 - t * t),
        mix(a, b, v) + (a < b ? -0.075 : 0.065) * (1 - t * t),
      ]
    })
  }
  const sill = height + 0.027,
    top = h - 0.05
  if (open) {
    glass.transparent = true
    glass.opacity = 0.53
    ball(body, dark, 0, sill + 0.016, 0.106, 0.715, 0.064, 0.821)
    ball(body, rubber, 0, sill + 0.06, -0.46, 0.657, 0.06, 0.23)
    for (const s of [-1, 1]) {
      ball(body, rubber, s * 0.347, height + 0.086, 0.456, 0.238, 0.202, 0.133).rotation.x = 0.19
      ball(body, dark, s * 0.347, height + 0.26, 0.493, 0.127, 0.136, 0.087)
      ball(body, rubber, s * 0.347, height + 0.114, 0.653, 0.166, 0.143, 0.052)
      line(
        body,
        light,
        Array.from({ length: 15 }, (_, i) => [
          s * 0.347 + 0.17 * Math.cos((i * Math.PI) / 14),
          sill + 0.198 * Math.sin((i * Math.PI) / 14),
          0.648,
        ]),
        0.026,
      )
    }
    mesh(body, new T.TorusGeometry(0.137, 0.016, 8, 24), dark, -0.33, sill + 0.072, -0.278).rotation.x = -0.32
    line(
      body,
      dark,
      [
        [-w * 0.76, top, crown],
        [0, top + 0.049, crown - 0.075],
        [w * 0.76, top, crown],
      ],
      0.027,
    )
  } else {
    pane(back, end, top, sill, w * 0.71, w * 0.86, glass)
    panel(shell, 20, 10, (u, v) => {
      const t = 2 * u - 1
      return [
        w * t * mix(0.76, 0.72, v),
        top + 0.05 * (1 - t * t) + 0.016 * Math.sin(v * Math.PI),
        mix(crown - 0.075 * (1 - t * t), back + 0.065 * (1 - t * t), v),
      ]
    })
    for (const s of [-1, 1]) {
      panel(glass, 14, 6, (u, v) => [
        s * w * mix(0.882, 0.76 - 0.045 * u, v),
        mix(sill, top, v),
        mix(mix(start, crown, v), mix(end, back, v), u),
      ])
      line(
        body,
        shell,
        [
          [s * w * 0.72, top, back],
          [s * w * 0.799, mix(sill, top, 0.55), mix(end, back, 0.55)],
          [s * w * 0.872, sill, end],
        ],
        sedan ? 0.074 : 0.058,
      )
      line(
        body,
        dark,
        [
          [s * w * 0.87, sill, back - 0.2],
          [s * w * 0.73, top, back - 0.25],
        ],
        0.027,
      )
      line(
        body,
        shell,
        [
          [s * w * 0.76, top, crown],
          [s * w * 0.75, top + 0.01, (crown + back) / 2],
          [s * w * 0.72, top, back],
        ],
        0.025,
      )
      ball(body, dark, s * 0.35, height + 0.112, mid ? 0.13 : 0.294, 0.218, 0.155, 0.11)
    }
    glass.transparent = true
    glass.opacity = 0.975
  }
  pane(start, crown, sill - 0.017, top, w * 0.873, w * 0.76, glass)
  for (const s of [-1, 1]) {
    line(
      body,
      open ? dark : shell,
      [
        [s * w * 0.87, sill - 0.023, start],
        [s * w * 0.76, top, crown],
      ],
      0.039,
    )
    line(
      body,
      dark,
      [
        [s * w * 0.8, sill, start + 0.17],
        [s * (w + 0.07), sill + 0.062, start + 0.185],
      ],
      0.026,
    )
    ball(body, shell, s * (w + 0.061), sill + 0.087, start + 0.173, 0.132, 0.061, 0.09)
    ball(body, light, s * (w + 0.061), sill + 0.087, start + 0.233, 0.103, 0.046, 0.025)
    if (detail)
      line(
        body,
        dark,
        Array.from({ length: 11 }, (_, i) => {
          const z = -l + 0.11 + ((l + start - 0.15) * i) / 10
          return [s * width(z) * 0.644, Math.max(belt(z), arch(z) + 0.025) + 0.048, z]
        }),
        0.004,
      )
  }
  const lampY = belt(l) - 0.095
  const zRear = l + 0.031
  if (c.tail === 'quad' || c.tail === 'triple' || c.tail === 'loop' || c.tail === 'slit') {
    panel(dark, 32, 3, (u, v) => [(2 * u - 1) * w * 0.807, lampY + (v - 0.5) * 0.235, l + 0.076])
  }
  for (const s of [-1, 1]) {
    const x = w * s
    const y = belt(-l) - (mid ? 0.045 : 0.072)
    const lamp = (u, v) => [
      x * (0.381 + u * 0.405),
      y + (v - 0.5) * (0.083 + 0.064 * Math.sin(Math.PI * u)) + u ** 2 * 0.093,
      -l - 0.068 + u * 0.037 + v ** 2 * u * 0.045,
    ]
    panel(dark, 12, 5, lamp)
    line(
      body,
      white,
      [0.03, 0.3, 0.6, 0.8, 0.98].map((u) => lamp(u, 0.15)),
      0.009,
    )
    for (const u of [0.27, 0.57]) {
      const [a, b, d] = lamp(u, 0.57)
      ball(body, light, a, b, d, 0.045, 0.042, 0.017)
      ball(body, white, a, b, d - 0.014, 0.032, 0.029, 0.012)
    }
    panel(rubber, 8, 3, (u, v) => [
      x * (0.48 + u * 0.271 + v * 0.044),
      0.198 + v * 0.138,
      -l - 0.076 + u * 0.044,
    ])
    if (['oval', 'quad', 'round'].includes(c.tail)) {
      if (open) ball(body, lens, x * 0.583, lampY, l + 0.024, 0.232, 0.098, 0.054).rotation.z = 0.08 * s
      for (const f of c.tail === 'round' ? [0.636] : [0.489, 0.695]) {
        const rad = c.tail === 'round' ? 0.112 : open ? 0.07 : 0.091
        const z = l + (open ? 0.069 : 0.084)
        ball(body, dark, x * f, lampY, z - 0.013, rad, rad, 0.028)
        mesh(body, new T.TorusGeometry(rad * 0.76, 0.012, 8, 36), red, x * f, lampY, z + 0.015)
        ball(body, open && f < 0.6 ? light : lens, x * f, lampY, z + 0.014, rad * 0.54, rad * 0.54, 0.013)
      }
    } else if (c.tail === 'triple') {
      for (let i = 0; i < 3; i++)
        block(body, red, x * (0.43 + i * 0.141), lampY, zRear + 0.065, 0.071, 0.177, 0.027).rotation.z =
          -s * 0.18
    } else if (c.tail === 'vertical') {
      block(body, red, x * 0.782, lampY - 0.09, zRear, 0.052, 0.328, 0.04)
      block(body, red, x * 0.662, lampY, zRear, 0.207, 0.037, 0.038)
    } else {
      const pts = [
        [x * 0.32, lampY - 0.028, zRear + 0.023],
        [x * 0.61, lampY, zRear + 0.022],
        [x * 0.738, lampY + 0.024, zRear - 0.003],
      ]
      line(body, lens, pts, 0.059)
      for (const offset of [-0.024, 0.025])
        line(
          body,
          red,
          pts.map(([a, b, d]) => [a, b + offset, d + 0.054]),
          0.014,
        )
      if (c.tail === 'loop')
        for (const j of [-1, 1]) block(body, red, 0, lampY + 0.055 * j, zRear + 0.05, w * 0.75, 0.024, 0.026)
    }
    block(body, red, x * 0.664, 0.347, l + 0.052, 0.118, 0.021, 0.017)
    if (c.roof === 'pony' || c.id === 'acr') {
      const stripe = c.id === 'shelby' ? dark : c.id === 'acr' ? red : white
      for (const [a, b] of [
        [-l, start - 0.06],
        [end, l],
      ]) {
        panel(stripe, 30, 4, (u, v) => {
          const [x, y, z] = upper(0.5 + (mix(a, b, u) / l) * 0.5, 0.5 + s * (0.012 + 0.098 * v))
          return [x, y + 0.009, z]
        })
      }
      panel(stripe, 4, 10, (u, v) => [
        s * w * (0.025 + 0.175 * u),
        top + 0.054 + 0.016 * Math.sin(v * Math.PI),
        mix(crown - 0.075, back + 0.065, v),
      ])
    }
  }
  if (mid || c.id === 'gt2') {
    for (let i = 0; i < (c.id === 'f40' ? 9 : 5); i++) {
      const v = 0.12 + i * (c.id === 'f40' ? 0.092 : 0.072)
      const z = mix(back, end, v)
      const y = mix(top, sill, v) + 0.044
      line(
        body,
        dark,
        [
          [-w * 0.71, y - 0.031, z],
          [0, y + 0.026, z + 0.075],
          [w * 0.71, y - 0.031, z],
        ],
        0.016,
      )
    }
  }
  if (c.id === 'm5' || c.id === 'ct5' || c.id === 'c63' || c.roof === 'pony' || c.id === 'srt') {
    const grille = c.id === 'm5' ? 0.218 : 0.339
    for (const side of [-1, 1]) {
      block(body, light, side * (grille * 0.5 + 0.012), 0.524, -l - 0.052, grille + 0.029, 0.22, 0.036)
      block(body, dark, side * (grille * 0.5 + 0.012), 0.524, -l - 0.075, grille, 0.185, 0.022)
      for (let j = 1; j < 7; j++)
        block(body, light, side * ((grille * j) / 7 + 0.012), 0.524, -l - 0.09, 0.008, 0.175, 0.009)
    }
  }
  if (c.id === 'acr' || c.id === 'gt2' || c.id === 'f40' || c.roof === 'pony') {
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const [x, y, z] = upper(0.085 + i * 0.016, 0.5 + side * 0.183)
        block(body, dark, x, y + 0.002, z, 0.215, 0.02, 0.042)
      }
  }
  panel(rubber, 20, 5, (u, v) => {
    const a = 2 * u - 1
    return [
      a * w * (0.427 - v * 0.063),
      0.19 + v * (open ? 0.234 : 0.167) + a ** 2 * 0.024,
      -l - 0.118 + 0.034 * a * a + 0.011 * (1 - v) ** 2,
    ]
  })
  for (let i = 0; i < (open ? 6 : 4); i++) {
    const y = 0.224 + i * 0.034
    line(
      body,
      dark,
      [
        [-w * 0.363, y + 0.019, -l - 0.093],
        [0, y, -l - 0.122],
        [w * 0.363, y + 0.019, -l - 0.093],
      ],
      0.008,
    )
  }
  panel(dark, 30, 4, (u, v) => {
    const a = 2 * u - 1
    return [a * w * 0.84, 0.118 + v * 0.044, -l - 0.114 + a * a * 0.085]
  })
  panel(dark, 40, 6, (u, v) => {
    const a = 2 * u - 1
    return [
      a * w * 0.84,
      0.119 + v * (0.157 + 0.043 * a ** 4),
      l + 0.085 - 0.058 * a * a - 0.054 * (1 - v) ** 3,
    ]
  })
  for (let i = -2; i <= 2; i++)
    block(body, rubber, i * 0.137, 0.158, l + 0.047, 0.014, 0.098, 0.113).rotation.x = -0.29
  const tips = []
  for (let i = 0; i < c.pipes; i++) {
    const x = c.pipes === 3 ? (i - 1) * 0.135 : (i % 2 ? 1 : -1) * (w * 0.69 - Math.floor(i / 2) * 0.133)
    tips.push([x, 0.208, l + 0.111 - 0.26 * (x / w) ** 4])
  }
  if (!c.pipes) for (const s of [-1, 1]) tips.push([s * (w + 0.01), 0.187, rear - 0.56])
  for (const [x, y, z] of tips) {
    const side = !c.pipes
    const exhaust = group()
    body.add(exhaust)
    exhaust.position.set(x, y, z)
    if (side) exhaust.rotation.y = (Math.sign(x) * Math.PI) / 2
    mesh(exhaust, new T.CylinderGeometry(0.058, 0.06, 0.135, 24), light, 0, 0, -0.06).rotation.x = Math.PI / 2
    mesh(exhaust, new T.CircleGeometry(0.05, 24), rubber, 0, 0, 0.01)
  }
  if (c.wing) {
    const high = c.wing > 1,
      lip = c.wing === 4 ? 0.431 : high ? 0.298 : 0.119
    const mat = c.wing === 2 ? shell : dark
    for (const s of [-1, 1]) {
      block(
        body,
        mat,
        s * w * (c.wing === 2 ? 0.84 : 0.51),
        height + lip * 0.5,
        l - 0.16,
        c.wing === 2 ? 0.059 : 0.032,
        lip + 0.06,
        c.wing === 2 ? 0.27 : 0.184,
      )
      if (c.wing > 2) block(body, mat, s * w * 0.98, height + lip, l - 0.16, 0.021, 0.12, 0.306)
    }
    panel(mat, 26, 3, (u, v) => [
      (u - 0.5) * w * (c.wing > 2 ? 2 : 1.75),
      height + lip + 0.024 * v,
      l - 0.16 + (v - 0.5) * (high ? 0.28 : 0.16),
    ])
    panel(mat, 26, 2, (u, v) => [
      (u - 0.5) * w * (c.wing > 2 ? 2 : 1.75),
      height + lip + 0.024 - 0.036 * v,
      l - 0.16 + (high ? 0.14 : 0.08),
    ])
  }
  if (cop) {
    block(body, dark, 0, h + 0.053, 0, 1, 0.087, 0.19)
    block(body, white, 0, lampY, l + 0.073, 0.7, 0.095, 0.015)
  }
  if (open) {
    const badge = mesh(body, new T.TorusGeometry(0.05, 0.009, 6, 30), light, 0, lampY, l + 0.094)
    badge.scale.x = 1.42
    line(
      body,
      light,
      [
        [-0.059, lampY + 0.019, l + 0.097],
        [0, lampY - 0.021, l + 0.097],
        [0.059, lampY + 0.019, l + 0.097],
      ],
      0.006,
    )
    line(
      body,
      dark,
      [
        [-0.44, 0.689, l + 0.06],
        [-0.288, 0.556, l + 0.09],
        [0, 0.549, l + 0.09],
        [0.288, 0.556, l + 0.09],
        [0.44, 0.689, l + 0.06],
      ],
      0.004,
    )
    block(body, red, 0, belt(l) + 0.02, l - 0.049, 0.39, 0.023, 0.046)
  }
  block(body, dark, 0, 0.425, l + 0.092, 0.512, 0.153, 0.024)
  // Roll the metal around the corners, keeping panel gaps and lamps aligned.
  for (const part of body.children) {
    if (!part.isMesh) continue
    part.updateMatrix()
    const g = part.geometry
    g.applyMatrix4(part.matrix)
    part.position.set(0, 0, 0)
    part.rotation.set(0, 0, 0)
    part.scale.set(1, 1, 1)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i)
      const f = Math.abs(z / l),
        b = Math.abs(x / w)
      a.setZ(i, z - Math.sign(z) * (0.26 * b ** 4) * clamp((f - 0.72) / 0.28) ** 2)
      const edge = clamp((y - height + 0.088) / 0.15)
      if (b > 0.81) a.setX(i, x - Math.sign(x) * 0.052 * edge * edge * clamp((b - 0.81) / 0.15))
    }
    g.computeVertexNormals()
  }
  bake(body)
  const plate = texture(256, 66, (ctx) => {
    ctx.fillStyle = '#13191f'
    ctx.fillRect(0, 0, 256, 66)
    ctx.strokeStyle = '#c9cbd1'
    ctx.lineWidth = 3
    ctx.strokeRect(2, 2, 252, 62)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 49px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(cop ? 'PATROL' : 'SLOPPY', 128, 51)
    ctx.fillStyle = '#ffab28'
    ctx.fillRect(9, 9, 9, 48)
  })
  decal(body, plate, 0, 0.423, l + 0.106, 0.475, 0.122)
  if (!open && !cop && c.tail !== 'loop' && c.roof !== 'pony') {
    const badge = texture(256, 48, (ctx) => {
      ctx.font = 'bold 32px sans-serif'
      ctx.fillStyle = '#e1e8ef'
      ctx.textAlign = 'center'
      ctx.fillText(c.make.toUpperCase(), 128, 36, 245)
    })
    decal(body, badge, 0, lampY, l + 0.087, 0.333, 0.063)
  }
  if (open) {
    const helmet = ball(body, dark, -0.347, height + 0.277, 0.287, 0.146, 0.162, 0.162)
    helmet.visible = false
    car.userData.driver = helmet
  }
  const wheels = []
  const master = wheel(c, detail)
  const caliper = paint(c.id === 'gt2' ? 0xffbd15 : 0xe3120b, 0.23, 0.26)
  for (const z of [front, rear])
    for (const s of [-1, 1]) {
      const knuckle = group(),
        tire = master.clone()
      knuckle.position.set(s * (w - 0.136), r, z)
      tire.scale.x = s
      if (detail) ball(knuckle, caliper, s * 0.068, 0, r * 0.51, 0.021, r * 0.26, r * 0.115)
      knuckle.add(tire)
      car.add(knuckle)
      wheels.push({ knuckle, tire })
    }
  const halo = glowMap()
  const brake = new T.SpriteMaterial({
    map: halo,
    color: 0xff1505,
    opacity: 0.27,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const s of [-1, 1]) {
    const lamp = new T.Sprite(brake)
    lamp.position.set(s * w * 0.61, lampY, l + 0.08)
    lamp.scale.set(0.87, 0.5, 1)
    body.add(lamp)
  }
  const flame = new T.SpriteMaterial({
    map: halo,
    color: 0x26aaff,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const jets = tips.map(([x, y, z]) => {
    const m = mesh(body, new T.ConeGeometry(0.061, 0.54, 12), solid(0x53deff), x, y, z + (c.pipes ? 0.28 : 0))
    if (!c.pipes) m.rotation.z = (-Math.sign(x) * Math.PI) / 2
    else m.rotation.x = Math.PI / 2
    m.visible = false
    m.material.transparent = true
    m.material.opacity = 0.54
    m.material.blending = T.AdditiveBlending
    m.material.depthWrite = false
    const plume = new T.Sprite(flame)
    plume.scale.set(0.58, 0.9, 1)
    m.add(plume)
    mesh(m, new T.ConeGeometry(0.038, 0.38, 12), white, 0, -0.083)
    return m
  })
  const flash = cop
    ? [
        block(body, solid(0x087dff), -0.264, h + 0.13, 0, 0.45, 0.078, 0.162),
        block(body, red, 0.264, h + 0.13, 0, 0.45, 0.078, 0.162),
      ]
    : []
  car.userData.update = (a, time) => {
    if (open) car.userData.driver.visible = true
    wheels.forEach(({ knuckle, tire }, i) => {
      if (i < 2) knuckle.rotation.y = -a.steer * 0.29
      tire.rotation.x = -a.wheel
    })
    body.rotation.z = a.roll
    body.rotation.x = a.accel * 0.0025
    body.position.y = Math.sin(a.s * 1.81) * Math.min(0.006, a.v * 0.00015)
    brake.opacity = a.braking ? 0.94 : 0.31
    red.color.set(a.braking ? 0xff6574 : 0xff1028)
    jets.forEach((m) => {
      m.visible = !!a.spray
      m.scale.y = 0.88 + 0.26 * Math.sin(time * 71)
    })
    flash.forEach((m, i) => (m.visible = Math.floor(time * 9) % 2 === i))
  }
  return car
}
