import * as T from 'three'
import { group, paint, mesh, grid, texture, bake } from './mesh.js'

// Spoke groups, fork angle, blade width, face colour and rim/tyre ratio.
const wheels = {
  nc: [7, 0.107, 0.028, 0xc9cbd1, 0.715],
  f40: [5, 0, 0.076, 0xd4d6d9, 0.682],
  srt: [5, 0.215, 0.044, 0x85868b, 0.76],
  c63: [8, 0.125, 0.025, 0x62646a, 0.766],
  m5: [5, 0.108, 0.038, 0xc3c5ca, 0.735],
  gt2: [5, 0.274, 0.027, 0xb6955c, 0.759],
  acr: [6, 0.181, 0.029, 0x55575c, 0.734],
  gr: [5, 0.236, 0.044, 0x999ba4, 0.762],
  ct5: [6, 0.228, 0.033, 0xadb1b6, 0.745],
  voodoo: [10, 0, 0.038, 0x565960, 0.751],
}

function tireMap() {
  // These bands correspond to the sidewall and tread rows of the lathe.
  const map = texture(2048, 256, (ctx, w, h) => {
    ctx.fillStyle = '#232428'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 8) {
      ctx.fillStyle = '#1c1d20'
      ctx.fillRect(i, 49, 3, 28)
    }
    ctx.fillStyle = '#35363a'
    for (const y of [47, 80, 84, 98]) ctx.fillRect(0, y, w, 2)
    // The tread lies below the sidewall in the atlas, outward on the tyre.
    ctx.save()
    ctx.translate(0, 128)
    ctx.scale(1, -1)
    ctx.font = 'bold italic 26px sans-serif'
    ctx.fillStyle = '#505054'
    for (const x of [0, 1024]) {
      ctx.fillText('SPORT   RADIAL', x + 32, 75)
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText('TUBELESS    •    EXTRA LOAD', x + 536, 71)
      ctx.font = 'bold italic 26px sans-serif'
    }
    ctx.restore()
    ctx.strokeStyle = '#0d0e11'
    ctx.lineWidth = 6
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, 94)
      ctx.lineTo(x + 2, 122)
      ctx.lineTo(x + 16, 145)
      ctx.lineTo(x + 16, 166)
      ctx.lineTo(x + 5, 192)
      ctx.lineTo(x, 213)
      ctx.stroke()
    }
    ctx.fillStyle = '#0e0f11'
    for (const y of [118, 141, 162, 183]) ctx.fillRect(0, y, w, 6)
  })
  map.anisotropy = 4
  return map
}

export function wheel(c, detail) {
  const rim = group(),
    r = c.radius,
    segments = detail ? 64 : 28
  const [count, fork, breadth, color, k] = wheels[c.id]
  const rubber = paint(detail ? 0xffffff : 0x222327, 0, 0.77)
  if (detail) rubber.map = tireMap()
  const alloy = paint(color, 0.61, 0.32),
    rotor = paint(0x696a70, 0.45, 0.53),
    dark = paint(0x202126, 0.3, 0.4)
  const profile = [
    [0, -0.09],
    [0.91, -0.108],
    [0.99, -0.096],
    [1, -0.082],
    [1, 0.082],
    [0.99, 0.099],
    [0.96, 0.111],
    [0.926, 0.116],
    [k + 0.035, 0.113],
    [k, 0.102],
    [k, 0],
    [0, 0],
  ].map(([scale, x]) => new T.Vector2(scale * r, x))
  const tire = new T.LatheGeometry(profile, segments)
  const rows = [256, 231, 214, 199, 111, 102, 94, 84, 47, 39, 22, 0]
  for (let i = 0; i < tire.attributes.uv.count; i++)
    tire.attributes.uv.setY(i, 1 - rows[i % rows.length] / 256)
  mesh(rim, tire, rubber).rotation.z = -Math.PI / 2
  function disc(radius, width, mat, x, distance = 0, angle = 0) {
    const part = mesh(
      rim,
      new T.CylinderGeometry(radius, radius, width, radius < 0.02 ? 8 : segments),
      mat,
      x,
      Math.cos(angle) * distance,
      Math.sin(angle) * distance,
    )
    part.rotation.z = Math.PI / 2
  }
  function ring(radius, size, x, mat) {
    mesh(rim, new T.TorusGeometry(radius, size, 6, segments), mat, x).rotation.y = Math.PI / 2
  }
  const radius = r * k
  ring(radius, 0.012, 0.106, alloy)
  ring(radius - 0.016, 0.012, 0.086, dark)
  disc(radius * 0.837, 0.012, rotor, 0.043)
  disc(radius * 0.38, 0.038, dark, 0.058)
  disc(0.061, 0.021, alloy, 0.077)
  disc(0.036, 0.015, dark, 0.092)
  disc(0.023, 0.009, alloy, 0.103)
  if (detail) {
    ring(radius * 0.795, 0.002, 0.049, alloy)
    ring(radius * 0.422, 0.002, 0.05, dark)
    ring(radius + 0.013, 0.002, 0.111, alloy)
    for (let j = 0; j < 5; j++) {
      const a = ((j + 0.5) * Math.PI * 2) / 5
      disc(0.009, 0.008, dark, 0.089, 0.047, a)
      disc(0.005, 0.009, alloy, 0.093, 0.047, a)
      for (let i = 0; i < 6; i++)
        disc(0.004, 0.003, dark, 0.05, radius * (0.61 + 0.049 * (i % 4)), a + i * 0.19)
    }
  }
  // Draw the face, chamfers and returns of each spoke as a single sweep.
  const section = [
    [-1, -0.021],
    [-1, -0.005],
    [-0.72, 0],
    [0.72, 0],
    [1, -0.005],
    [1, -0.021],
  ]
  for (let i = 0; i < count; i++)
    for (const s of fork ? [-1, 1] : [0]) {
      mesh(
        rim,
        grid(detail ? 9 : 4, section.length - 1, (u, v) => {
          const [edge, depth] = section[Math.round(v * (section.length - 1))]
          const a = (2 * Math.PI * i) / count + s * fork * (0.308 + 0.692 * u ** 1.7)
          const d = 0.045 + u * (radius - 0.045)
          const width = breadth * (0.41 + 0.32 * (1 - u) ** 3 + 0.195 * u ** 5)
          const x = 0.084 + 0.021 * u + 0.014 * Math.sin(u * Math.PI)
          return [
            x + depth,
            d * Math.cos(a) - edge * width * Math.sin(a),
            d * Math.sin(a) + edge * width * Math.cos(a),
          ]
        }),
        alloy,
      )
    }
  bake(rim)
  return rim
}
