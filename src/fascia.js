import * as T from 'three'
import { mix } from './cars.js'
import { ball, line, mesh, texture, solid } from './mesh.js'
import { lens } from './lenses.js'

export function fascia(body, c, detail, cop, shape, m) {
  const { face, panel, seam, deck, nose, tail, w, l, axle } = shape
  const { dark, trim, shell, grille, rubber, red } = m
  const id = c.id,
    open = id === 'nc',
    wedge = id === 'f40',
    pony = id === 'voodoo'
  const rearLens = lens(c, false, detail),
    frontLens = lens(c, true, detail)
  const surround = wedge || pony || id === 'srt' || id === 'acr'
  const upper = c.roof === 'saloon' || pony || id === 'c63'
  const rear = (q, t, d) => face(1, q, t, d)
  const front = (q, t, d) => face(-1, q, t, d)
  const lampY = rear(0.61, 0.768)[1]

  // Raised rims and recessed mesh share a parametric outline with the bumper.
  function opening(at, border = dark) {
    panel(grille, 28, 10, at)
    for (const edge of [0, 1]) {
      seam((u) => at(u, edge), 0.012, border)
      seam((v) => at(edge, v), 0.012, border, 10)
    }
  }
  const middle = open ? 0.565 : id === 'gr' ? 0.337 : 0.444
  opening((u, v) => {
    const a = 2 * u - 1
    const q = a * (middle + (open ? -0.126 : -0.057) * v - 0.022 * (2 * v - 1) ** 6)
    const y = 0.092 + v * (open ? 0.466 : wedge ? 0.414 : upper ? 0.268 : 0.366)
    return front(q, y + a * a * (open ? 0.111 : 0.041), 0.009)
  })
  if (open || wedge || upper)
    for (let i = 0; i < 4; i++)
      seam(
        (u) => {
          const q = (2 * u - 1) * (middle - 0.064 - i * 0.014)
          return front(q, 0.152 + i * (upper ? 0.05 : 0.084) + (open ? 0.394 : 0.19) * q * q, 0.017)
        },
        0.008,
        dark,
      )

  if (upper && id !== 'm5') {
    const at = (u, v) => {
      const q = (2 * u - 1) * (0.413 + 0.069 * v - 0.028 * (2 * v - 1) ** 6)
      return front(q, 0.487 + 0.318 * v + 0.043 * q * q, 0.009)
    }
    opening(at, id === 'c63' ? trim : dark)
    if (id === 'srt' || id === 'c63' || id === 'ct5') {
      seam((u) => at(u, 0.48), id === 'ct5' ? 0.006 : 0.023, id === 'srt' ? dark : trim)
      if (id === 'srt') seam((v) => at(0.5, v), 0.026, dark)
    }
    if (id === 'c63') {
      const [x, y, z] = at(0.5, 0.48)
      mesh(body, new T.TorusGeometry(0.082, 0.008, 6, 32), trim, x, y, z - 0.033)
      for (let i = 0; i < 3; i++) {
        const a = (2 * Math.PI * i) / 3
        line(
          body,
          trim,
          [
            [x, y, z - 0.033],
            [x + 0.081 * Math.sin(a), y + 0.081 * Math.cos(a), z - 0.033],
          ],
          0.006,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    if (id === 'm5') {
      const kidney = (u, v) =>
        front(
          s * (0.017 + (0.265 + 0.028 * v - 0.057 * (2 * v - 1) ** 4) * u + 0.012 * (2 * v - 1) ** 4),
          0.482 + 0.302 * v + 0.046 * u ** 4,
          0.013,
        )
      opening(kidney, trim)
      for (let i = 1; i < 8; i++) seam((v) => kidney(i / 8, v), 0.007, trim, 8)
    }
    const intake = (u, v) => {
      const q = middle + 0.087 + (0.86 - middle - 0.038) * u + 0.034 * v - 0.029 * u * (2 * v - 1) ** 4
      return front(s * q, 0.126 + 0.052 * u + v * (upper ? 0.25 : 0.353), 0.011)
    }
    opening(intake)
    if (open || id === 'srt' || id === 'm5') {
      const [x, y, z] = intake(0.42, 0.5)
      ball(body, trim, x, y, z - 0.01, 0.049, 0.048, 0.035)
      ball(body, dark, x, y, z - 0.024, 0.039, 0.039, 0.029)
    } else if (id !== 'gr') {
      for (const j of [0.329, 0.643]) seam((u) => intake(u, j), 0.011, dark, 14)
    }
    if (id === 'ct5') seam((v) => front(s * (0.854 + 0.046 * v), 0.276 + 0.475 * v, 0.024), 0.016, m.white)
    if (id === 'gt2' || wedge) {
      panel(frontLens, 22, 18, (u, v) =>
        deck(
          nose + 0.019 + (wedge ? 0.184 : 0.307) * v,
          s * (0.568 + u * (wedge ? 0.34 : 0.377) - 0.049 * v),
          0.009,
        ),
      )
      if (wedge) {
        for (const edge of [0, 1]) {
          seam((u) => deck(nose + 0.244 + 0.276 * edge, s * (0.544 + 0.32 * u), 0.003))
          seam((v) => deck(nose + 0.244 + 0.276 * v, s * (0.544 + 0.32 * edge), 0.003))
        }
        seam((u) => front(s * u, 0.51, 0.006), 0.012, dark)
      } else seam((u) => front(s * (0.558 + 0.264 * u), 0.57, 0.016), 0.013, m.white)
    } else {
      const inner = open ? 0.352 : id === 'm5' || id === 'gr' || id === 'acr' ? 0.302 : 0.454
      panel(frontLens, 32, 16, (u, v) => {
        const q = mix(inner, 0.992, u)
        return front(s * q, (open ? 0.578 : 0.536) + v * (upper ? 0.335 : 0.387) + 0.074 * u, 0.013)
      })
    }
    if (id === 'acr' || pony)
      panel(pony ? m.ivory : m.crimson, 7, 12, (u, v) =>
        front(s * (0.021 + 0.182 * u), 0.826 + 0.174 * v, 0.004),
      )
  }
  // The splitter follows the curved nose and has a turned-under outer edge.
  panel(rubber, 48, 6, (u, v) => {
    const q = 2 * u - 1
    const [x, y, z] = front(q, 0)
    return [
      x * (1 + 0.044 * v),
      y - 0.028 * v,
      z - (open ? 0.056 : 0.122) * Math.sin(v * 1.81) * (1 - q ** 6),
    ]
  })
  seam((u) => front(2 * u - 1, 0.029, 0.007), 0.014, rubber, 36)
  if (surround)
    panel(wedge ? grille : dark, 52, 16, (u, v) => {
      const q = (2 * u - 1) * (0.955 - 0.033 * (2 * v - 1) ** 4)
      return rear(q, 0.559 + v * 0.379 + 0.032 * q * q, 0.009)
    })
  for (const s of [-1, 1]) {
    if (wedge) {
      // Each F40 barrel has a circular lens, independent of the grille curvature.
      for (let i = 0; i < 2; i++) {
        const [x, y, z] = rear(s * (0.501 + i * 0.217), 0.754, 0.041)
        mesh(body, new T.CylinderGeometry(0.096, 0.096, 0.089, 36), rubber, x, y, z - 0.03).rotation.x =
          Math.PI / 2
        const cap = panel(rearLens, 16, 12, (u, v) => [
          x + s * (u - 0.5) * 0.185,
          y + (v - 0.5) * 0.185,
          z + 0.017 + 0.009 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
        ])
        const uv = cap.geometry.attributes.uv
        for (let j = 0; j < uv.count; j++) uv.setX(j, (uv.getX(j) + i) * 0.5)
      }
    } else
      panel(rearLens, 36, 18, (u, v) => {
        if (id === 'srt') return rear(s * u * 0.944, 0.574 + 0.346 * v, 0.019)
        if (id === 'ct5') return rear(s * (0.426 + 0.55 * u), 0.274 + 0.652 * v, 0.016)
        const a = pony ? 0.365 : open ? 0.341 : 0.239
        const b = pony ? 0.892 : 0.996
        const height = open ? 0.348 : pony ? 0.302 : c.tail === 'slit' ? 0.198 : 0.272
        return rear(s * mix(a, b, u), 0.743 + height * (v - 0.5) + 0.048 * u, 0.021)
      })
    if (!wedge && !pony && id !== 'srt') {
      // Narrow side repeaters on the return of the bumper.
      panel(m.crimson, 8, 3, (u, v) => rear(s * (0.713 + 0.206 * u), 0.304 + 0.044 * v + 0.022 * u, 0.011))
    }
    seam((u) => rear(s * mix(0.418, 0.562, u ** 0.51), 0.527 + 0.473 * u, 0.004))
    if (id === 'acr' || pony)
      for (const [lo, hi] of [
        [0.251, 0.559],
        [0.94, 1],
      ])
        panel(pony ? m.ivory : m.crimson, 6, 9, (u, v) =>
          rear(s * (0.021 + 0.182 * u), mix(lo, hi, v), 0.005),
        )
  }
  seam((u) => rear((2 * u - 1) * 0.418, 0.527, 0.004))
  seam((u) => rear((2 * u - 1) * 0.99, 0.508, 0.006), wedge ? 0.013 : 0.0035)
  const plateT = 0.399
  const plate = solid(0xffffff)
  plate.map = texture(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#0c0f14'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#7e848a'
    ctx.lineWidth = 5
    ctx.strokeRect(12, 12, w - 24, h - 24)
    ctx.fillStyle = '#e9ecea'
    ctx.font = 'bold 88px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(cop ? 'PATROL' : 'SLOPPY', w / 2 + 9, 104, 405)
    ctx.fillStyle = '#ffab28'
    ctx.fillRect(23, 23, 17, 98)
    ctx.fillStyle = '#9c9fa9'
    for (const x of [53, 469]) for (const y of [27, 117]) ctx.fillRect(x, y, 7, 7)
  })
  plate.map.anisotropy = 4
  panel(dark, 24, 8, (u, v) =>
    rear((2 * u - 1) * (0.37 + 0.044 * v - 0.02 * (2 * v - 1) ** 4), 0.255 + 0.282 * v, 0.009),
  )
  const [, py, pz] = rear(0, plateT, 0.026)
  panel(plate, 16, 3, (u, v) => [
    (u - 0.5) * 0.468,
    py + (v - 0.5) * 0.132,
    pz + 0.023 * (1 - v) - 0.008 * (2 * u - 1) ** 2,
  ])
  if (open) {
    const [x, y, z] = rear(0, 0.771, 0.022)
    mesh(body, new T.TorusGeometry(0.039, 0.006, 6, 28), trim, x, y, z).scale.x = 1.29
    line(
      body,
      trim,
      [
        [-0.046, y + 0.017, z],
        [0, y - 0.012, z],
        [0.046, y + 0.017, z],
      ],
      0.005,
    )
    seam((u) => deck(tail, (u - 0.5) * 0.413, 0.01), 0.011, red)
  } else {
    const badge = solid(0xffffff)
    badge.alphaTest = 0.4
    badge.map = texture(512, 92, (ctx) => {
      ctx.fillStyle = '#d5d8de'
      ctx.font = 'italic bold 74px sans-serif'
      ctx.textAlign = 'center'
      const label = {
        f40: 'F40',
        srt: cop ? 'PATROL' : 'D O D G E',
        c63: 'A M G',
        m5: 'M5',
        gt2: 'GT2 RS',
        gr: 'Supra',
        voodoo: 'GT350',
        acr: 'V I P E R',
        ct5: 'B L A C K W I N G',
      }
      ctx.fillText(label[id], 256, 73, 471)
    })
    panel(badge, 12, 5, (u, v) => rear((2 * u - 1) * 0.218, 0.7 + 0.105 * v, 0.028))
  }
  panel(dark, 52, 8, (u, v) => {
    const q = (2 * u - 1) * (0.978 - 0.113 * v ** 5)
    const [x, y, z] = rear(q, v * (0.248 + 0.061 * q ** 4 - 0.106 * q ** 10), 0.012)
    return [x, y - 0.024 * (1 - v), z - 0.047 * (1 - v) ** 3]
  })
  if (!open)
    for (const i of [-3, -2, -1, 1, 2, 3]) {
      const x = i * 0.108
      if (wedge && Math.abs(i) < 3) continue
      panel(rubber, 8, 4, (u, v) => [
        x * (1 + 0.082 * u),
        0.092 + 0.104 * v + 0.046 * u ** 4,
        l - 0.19 + 0.166 * u + 0.026 * v,
      ])
    }
  const tips = []
  for (let i = 0; i < c.pipes; i++) {
    const q = wedge ? (i - 1) * 0.156 : (i % 2 ? 1 : -1) * (0.708 - Math.floor(i / 2) * 0.152)
    const [x, y, z] = rear(q, 0.137, 0.044)
    tips.push([x, y, z])
  }
  if (!c.pipes) for (const s of [-1, 1]) tips.push([s * (w - 0.008), 0.183, axle - 0.586])
  for (const [x, y, z] of tips) {
    const angle = c.pipes ? 0 : (Math.sign(x) * Math.PI) / 2
    const radius = c.pipes === 2 ? 0.068 : 0.055
    const pipe = mesh(
      body,
      new T.CylinderGeometry(radius, radius, 0.128, 28),
      trim,
      x - 0.064 * Math.sin(angle),
      y,
      z - 0.064 * Math.cos(angle),
    )
    pipe.rotation.set(Math.PI / 2, angle, 0, 'YXZ')
    mesh(
      body,
      new T.CircleGeometry(radius * 0.92, 28),
      rubber,
      x + 0.002 * Math.sin(angle),
      y,
      z + 0.002 * Math.cos(angle),
    ).rotation.y = angle
    mesh(body, new T.TorusGeometry(radius, 0.005, 5, 28), trim, x, y, z).rotation.y = angle
  }
  if (c.wing) spoiler(c, shape, m)
  return { tips, lampY, rearLens }
}

function spoiler(c, { panel, deck, tail, w, l }, { dark, shell, trim }) {
  const wedge = c.wing === 2,
    tall = c.wing === 4
  if (c.wing === 1) {
    const duck = c.id === 'gr'
    panel(duck ? shell : dark, 48, 16, (u, v) => {
      const a = 2 * u - 1
      const [x, y, z] = deck(tail - (duck ? 0.172 : 0.092) * (1 - Math.min(v * 1.5, 1)), a * 0.964)
      const height = (duck ? 0.092 : 0.044) * Math.sin(Math.PI * v ** 1.5) * (1 - a ** 6)
      return [x, y + height - 0.004, z + 0.052 * Math.sin(Math.PI * v ** 2) * (1 - a ** 4)]
    })
    return
  }
  const height = deck(tail, 0)[1] + (tall ? 0.447 : wedge ? 0.243 : 0.326)
  const width = w * (wedge ? 0.895 : tall ? 1.047 : 0.988)
  const chord = tall ? 0.332 : wedge ? 0.246 : 0.282
  const foil = (u, v) => {
    const a = u * 2 - 1
    return [
      width * a,
      height + 0.03 * (v - 0.5) + 0.021 * (1 - a * a) - 0.013 * Math.sin(Math.PI * v),
      l - 0.159 + chord * (v - 0.5) - 0.071 * a * a,
    ]
  }
  const mat = wedge ? shell : dark
  for (const s of [-1, 1]) {
    panel(mat, 48, 9, (u, v) => {
      const [x, y, z] = foil(u, v)
      return [x, y + s * 0.023 * Math.sqrt(1 - (2 * v - 1) ** 2), z]
    })
    // Broad painted buttresses on the wedge, swept pylons on the track cars.
    const mount = (u, v, side) => {
      const [x, y, z] = deck(tail - (wedge ? 0.303 : 0.125) * (1 - u), s * (wedge ? 0.962 : 0.585))
      const [a, b, d] = foil(0.5 + s * (wedge ? 0.483 : 0.236), 0.14 + 0.768 * u)
      return [
        mix(x, a, v) + side * (wedge ? 0.031 : 0.013),
        mix(y - 0.063, b, v),
        mix(z, d, v) - 0.064 * Math.sin(Math.PI * v),
      ]
    }
    for (const edge of [-1, 1]) {
      panel(mat, 10, 10, (u, v) => mount(u, v, edge))
      panel(mat, 2, 10, (u, v) => mount((edge + 1) / 2, v, 2 * u - 1))
    }
    if (!wedge) {
      panel(dark, 12, 6, (u, v) => {
        const [x, y, z] = foil(s === 1 ? 1 : 0, u)
        return [x, y + (v - 0.5) * (tall ? 0.184 : 0.142), z + 0.057 * (v - 0.5) - 0.063 * (1 - u) ** 3]
      })
      for (const u of [0.18, 0.82]) {
        const [x, y, z] = foil(s === 1 ? 1 : 0, u)
        panel(trim, 1, 1, (i, j) => [x + s * 0.002, y + 0.009 * (i - 0.5), z + 0.009 * (j - 0.5)])
      }
    }
  }
}
