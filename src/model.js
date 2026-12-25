import * as T from 'three'
import { group, paint, solid, mesh, grid, block, ball, line, texture, decal, bake } from './mesh.js'
import { mix, clamp } from './cars.js'

function wheel(c, detail) {
  const rim = group(),
    r = c.radius
  const rubber = paint(0x17191e, 0, 0.79),
    alloy = paint(c.id === 'nc' ? 0xaba59c : 0x61656d, 0.78, 0.22)
  const rotor = paint(0x777678, 0.7, 0.56)
  function disc(radius, w, mat, x) {
    const part = mesh(rim, new T.CylinderGeometry(radius, radius, w, detail ? 48 : 20), mat, x)
    part.rotation.z = Math.PI / 2
    return part
  }
  disc(r, 0.238, rubber, 0)
  disc(r * 0.81, 0.246, alloy, 0)
  disc(r * 0.735, 0.25, rubber, 0)
  for (const s of [-1, 1]) {
    disc(r * 0.62, 0.008, rotor, s * 0.13)
    disc(0.049, 0.02, alloy, s * 0.148)
    const count = c.id === 'nc' ? 8 : c.tail === 'triple' ? 10 : 5
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count
      block(
        rim,
        alloy,
        s * 0.146,
        Math.cos(a) * r * 0.42,
        Math.sin(a) * r * 0.42,
        0.035,
        r * 0.74,
        0.033,
      ).rotation.x = a
      if (detail)
        for (let j = 0; j < 3; j++) {
          const t = a + j * 0.112
          disc(0.006, 0.009, rubber, s * 0.133)
            .position.setY(Math.cos(t) * r * 0.54)
            .setZ(Math.sin(t) * r * 0.54)
        }
    }
    if (detail) {
      for (const edge of [0.79, 0.96])
        mesh(
          rim,
          new T.TorusGeometry(r * edge, 0.006, 5, 48),
          edge < 0.9 ? alloy : rubber,
          s * 0.124,
        ).rotation.y = Math.PI / 2
    }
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
  const shell = paint(cop ? 0x132134 : c.color, 0.46, 0.215),
    light = paint(0xaab4bd, 0.85, 0.19)
  const rubber = paint(0x121419, 0, 0.74),
    glass = paint(0x162333, 0.55, 0.09),
    lens = paint(0x9e0219, 0.34, 0.24)
  const open = c.roof === 'open',
    sedan = c.roof === 'saloon',
    mid = ['wedge', 'mid'].includes(c.roof)
  const height = h * (sedan ? 0.68 : open ? 0.69 : mid ? 0.695 : 0.685)
  const front = -c.base / 2,
    rear = c.base / 2
  const width = (z) =>
    w * (0.974 - 0.102 * Math.abs(z / l) ** 7 + 0.034 * Math.exp(-(((Math.abs(z) - rear) / 0.38) ** 2)))
  const belt = (z) =>
    height +
    0.052 * Math.sin((z / l) * 1.8) +
    0.035 * Math.exp(-(((Math.abs(z) - rear) / 0.34) ** 2)) -
    0.155 * Math.max(0, -z / l) ** 4 -
    0.045 * Math.max(0, z / l) ** 6
  const arch = (z) => {
    const d = Math.abs(Math.abs(z) - rear),
      a = r + 0.049
    return d >= a ? 0.155 : r + 0.018 + Math.sqrt(a * a - d * d)
  }
  const planes = detail ? 94 : 46
  const panel = (mat, x, y, f) => mesh(body, grid(x, y, f), mat)
  const side = (z, t) => [
    width(z) * (0.939 + 0.068 * Math.sin(t * 2.98) - 0.023 * Math.sin(t * 6.28)),
    mix(arch(z), Math.max(belt(z), arch(z) + 0.025), t),
    z,
  ]
  for (const s of [-1, 1]) {
    panel(shell, planes, 10, (u, v) => {
      const [x, y, z] = side(l * (u * 2 - 1), v)
      return [s * x, y, z]
    })
    for (const axle of [front, rear]) {
      const path = Array.from({ length: 21 }, (_, i) => {
        const z = axle + (r + 0.049) * Math.cos((i * Math.PI) / 20)
        return [s * width(z) * 0.945, r + 0.018 + (r + 0.049) * Math.sin((i * Math.PI) / 20), z]
      })
      line(body, shell, path, 0.015)
      ball(body, rubber, s * (w - 0.166), r, axle, 0.13, r + 0.05, r + 0.05)
    }
    block(body, dark, s * (w - 0.05), 0.145, 0, 0.085, 0.08, c.base - 2 * r)
    for (const z of sedan ? [-0.53, 0.53] : [0.14]) {
      const edge = sedan ? 0.49 : 0.69
      const points = [
        [-edge, 0.93],
        [-edge * 0.95, 0.27],
        [-edge * 0.8, 0.11],
        [edge * 0.7, 0.11],
        [edge * 0.92, 0.27],
        [edge, 0.97],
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
        s * width(z + edge * 0.73) * 1.012,
        belt(z + edge * 0.73) - 0.085,
        z + edge * 0.73,
        0.018,
        0.016,
        0.087,
      )
    }
    if (mid || c.id === 'gt2' || c.id === 'acr') {
      const z = mid || c.id === 'gt2' ? rear - r - 0.17 : front + r + 0.16
      ball(body, dark, s * (width(z) - 0.007), height * 0.68, z, 0.025, 0.131, 0.162).rotation.x = 0.31
    }
  }
  // End caps and rolled shoulders meet the wheel arch surfaces.
  for (const end of [-1, 1]) {
    panel(shell, 24, 12, (u, v) => {
      const z = l * end,
        t = u * 2 - 1
      const [x, y] = side(z, v)
      return [
        t * x,
        y + 0.046 * (1 - t ** 6) * v ** 10 + 0.021 * Math.sin(t * 4) ** 2 * (1 - t ** 2) * v ** 10,
        z + end * (1 - t * t) * (0.04 + 0.03 * Math.sin(v * Math.PI)),
      ]
    })
  }
  function upper(u, v) {
    const z = l * (2 * u - 1),
      t = v * 2 - 1
    const y = Math.max(belt(z), arch(z) + 0.025)
    return [
      side(z, 1)[0] * t,
      y + 0.046 * (1 - t ** 6) + 0.021 * Math.sin(t * 4) ** 2 * (1 - t ** 2),
      z + Math.sign(z) * 0.04 * (1 - t * t) * (z / l) ** 12,
    ]
  }
  panel(shell, planes, 30, upper)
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
    glass.opacity = 0.71
    ball(body, dark, 0, sill + 0.016, 0.174, 0.693, 0.077, 0.684)
    for (const s of [-1, 1]) {
      ball(body, rubber, s * 0.347, height + 0.086, 0.456, 0.238, 0.202, 0.133).rotation.x = 0.19
      ball(body, dark, s * 0.347, height + 0.237, 0.493, 0.127, 0.12, 0.087)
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
    glass.opacity = 0.91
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
  const lampY = belt(l) - 0.105
  const zRear = l + 0.031
  if (c.tail === 'quad' || c.tail === 'triple' || c.tail === 'loop' || c.tail === 'slit') {
    panel(dark, 32, 3, (u, v) => [(2 * u - 1) * w * 0.807, lampY + (v - 0.5) * 0.235, l + 0.076])
  }
  for (const s of [-1, 1]) {
    const x = w * s
    const y = belt(-l) - 0.086
    ball(body, glass, x * 0.59, y, -l - 0.04, w * 0.224, 0.087, 0.046).rotation.z = 0.14 * s
    ball(body, white, x * 0.595, y, -l - 0.079, w * 0.172, 0.024, 0.016).rotation.z = 0.14 * s
    ball(body, dark, x * 0.578, 0.285, -l - 0.033, 0.144, 0.069, 0.045)
    if (['oval', 'quad', 'round'].includes(c.tail)) {
      if (open) ball(body, lens, x * 0.583, lampY, l + 0.035, 0.238, 0.112, 0.062).rotation.z = 0.11 * s
      for (const f of c.tail === 'round' ? [0.636] : [0.489, 0.695]) {
        const rad = c.tail === 'round' ? 0.118 : open ? 0.076 : 0.094
        ball(body, dark, x * f, lampY, zRear + 0.047, rad, rad, 0.025)
        mesh(body, new T.TorusGeometry(rad * 0.76, 0.014, 6, 28), red, x * f, lampY, zRear + 0.073)
        ball(body, open && f < 0.6 ? white : lens, x * f, lampY, zRear + 0.073, rad * 0.49, rad * 0.49, 0.012)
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
        [x * 0.798, lampY + 0.03, zRear - 0.003],
      ]
      line(body, lens, pts, 0.066)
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
    block(body, red, x * 0.672, 0.34, l + 0.052, 0.132, 0.024, 0.02)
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
    if (c.roof === 'pony' || c.id === 'acr')
      for (const d of [-1, 1]) {
        const z = d === 1 ? l : -l
        block(
          body,
          c.id === 'shelby' ? dark : c.id === 'acr' ? red : white,
          s * 0.118,
          lampY,
          z + d * 0.071,
          0.19,
          0.216,
          0.008,
        )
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
    const grille = c.id === 'm5' ? 0.218 : 0.509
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
  block(body, dark, 0, 0.267, -l - 0.067, w * 0.91, 0.173, 0.035)
  for (let i = 0; i < 4; i++) block(body, light, 0, 0.21 + i * 0.035, -l - 0.087, w * 0.83, 0.007, 0.005)
  block(body, dark, 0, 0.19, l + 0.04, w * 1.6, 0.142, 0.087)
  for (let i = -3; i <= 3; i++) block(body, rubber, i * 0.137, 0.158, l + 0.083, 0.017, 0.094, 0.14)
  const tips = []
  for (let i = 0; i < c.pipes; i++) {
    const x = c.pipes === 3 ? (i - 1) * 0.135 : (i % 2 ? 1 : -1) * (w * 0.69 - Math.floor(i / 2) * 0.133)
    tips.push([x, 0.219, l + 0.116 - 0.23 * (x / w) ** 4])
  }
  if (!c.pipes) for (const s of [-1, 1]) tips.push([s * (w + 0.01), 0.187, rear - 0.56])
  for (const [x, y, z] of tips) {
    const side = !c.pipes
    const exhaust = group()
    body.add(exhaust)
    exhaust.position.set(x, y, z)
    if (side) exhaust.rotation.y = (Math.sign(x) * Math.PI) / 2
    mesh(exhaust, new T.CylinderGeometry(0.062, 0.064, 0.135, 24), light, 0, 0, -0.06).rotation.x =
      Math.PI / 2
    mesh(exhaust, new T.CircleGeometry(0.052, 24), rubber, 0, 0, 0.01)
  }
  if (c.wing) {
    const high = c.wing > 1,
      lip = c.wing === 4 ? 0.431 : high ? 0.298 : 0.071
    const mat = c.wing === 2 ? shell : dark
    for (const s of [-1, 1]) {
      block(
        body,
        mat,
        s * w * (c.wing === 2 ? 0.84 : 0.51),
        height + lip * 0.5,
        l - 0.16,
        0.032,
        lip + 0.06,
        0.184,
      )
      if (high) block(body, mat, s * w * 0.98, height + lip, l - 0.16, 0.021, 0.12, 0.306)
    }
    panel(mat, 26, 3, (u, v) => [
      (u - 0.5) * w * (high ? 2 : 1.68),
      height + lip + 0.024 * v,
      l - 0.16 + (v - 0.5) * (high ? 0.28 : 0.16),
    ])
    panel(mat, 26, 2, (u, v) => [
      (u - 0.5) * w * (high ? 2 : 1.68),
      height + lip + 0.024 - 0.036 * v,
      l - 0.16 + (high ? 0.14 : 0.08),
    ])
  }
  if (cop) {
    block(body, dark, 0, h + 0.053, 0, 1, 0.087, 0.19)
    block(body, white, 0, lampY, l + 0.073, 0.7, 0.095, 0.015)
  }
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
  if (open) {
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
  ball(body, shell, 0, 0.34, l - 0.038, w * 0.94, 0.156, 0.143)
  block(body, dark, 0, 0.425, l + 0.106, 0.512, 0.153, 0.024)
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
  decal(body, plate, 0, 0.423, l + 0.122, 0.475, 0.122)
  if (open) {
    const helmet = ball(body, dark, -0.347, height + 0.277, 0.287, 0.146, 0.162, 0.162)
    helmet.visible = false
    car.userData.driver = helmet
  }
  const wheels = []
  const master = wheel(c, detail)
  for (const z of [front, rear])
    for (const s of [-1, 1]) {
      const knuckle = group(),
        tire = master.clone()
      knuckle.position.set(s * (w - 0.112), r, z)
      knuckle.add(tire)
      car.add(knuckle)
      wheels.push({ knuckle, tire })
    }
  const jets = tips.map(([x, y, z]) => {
    const m = mesh(body, new T.ConeGeometry(0.061, 0.54, 12), solid(0x53deff), x, y, z + (c.pipes ? 0.28 : 0))
    if (!c.pipes) m.rotation.z = (-Math.sign(x) * Math.PI) / 2
    else m.rotation.x = Math.PI / 2
    m.visible = false
    mesh(m, new T.ConeGeometry(0.04, 0.33, 12), white, 0, -0.1)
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
    red.color.set(a.braking ? 0xff6574 : 0xff1028)
    jets.forEach((m) => {
      m.visible = !!a.spray
      m.scale.y = 0.88 + 0.26 * Math.sin(time * 71)
    })
    flash.forEach((m, i) => (m.visible = Math.floor(time * 9) % 2 === i))
  }
  return car
}
