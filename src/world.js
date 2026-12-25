import * as T from 'three'
import { grid, mesh, paint, group, bake, texture } from './mesh.js'
import { surface, random, conifer } from './art.js'

// A peak placed beside one straight can intersect another leg of a switchback.
export function clearOfRoad(track, x, z, radius) {
  return track.samples.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > (radius + 100) ** 2)
}

// All geometry shares the simulation's distance/elevation/bank samples.
export function landscape(track) {
  const world = group(),
    alps = track.id === 'alpine',
    rng = random(alps ? 29 : 19)
  const chunks = []
  const asphalt = paint(0xb1b3b3, 0.06, 0.78),
    rock = paint(alps ? 0x65716c : 0xb59576, 0, 0.97)
  const grass = paint(alps ? 0x5d8046 : 0x9c9f4d, 0, 0.99)
  const concrete = paint(0x878e8d, 0, 0.91),
    steel = paint(0xaab6bb, 0.27, 0.51)
  const beach = paint(0xf4d5a2, 0, 0.94)
  const tunnel = paint(0x41454c, 0, 0.78)
  const road = surface(1024),
    ctx = road.image.getContext('2d')
  for (const [x, width, color] of [
    [28, 14, '#fffbe6'],
    [982, 14, '#fffbe6'],
    [501, 7, '#ffc963'],
    [516, 7, '#ffc963'],
  ]) {
    ctx.fillStyle = color
    ctx.fillRect(x, 0, width, 1024)
  }
  for (let i = 0; i < 60000; i++) {
    ctx.fillStyle = rng() < 0.5 ? '#10131a1c' : '#ffffff0b'
    ctx.fillRect(rng() * 1024, rng() * 1024, rng() * 4, rng() * 3)
  }
  asphalt.map = road
  const board = texture(256, 256, (g) => {
    g.fillStyle = '#faae19'
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#112132'
    g.beginPath()
    g.moveTo(38, 0)
    g.lineTo(143, 0)
    g.lineTo(234, 128)
    g.lineTo(143, 256)
    g.lineTo(38, 256)
    g.lineTo(129, 128)
    g.fill()
  })
  const sign = new T.MeshBasicMaterial({ map: board, side: T.DoubleSide })
  const materials = [
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  ]
  const trees = new T.MeshLambertMaterial({ map: conifer(), alphaTest: 0.38, side: T.DoubleSide })
  const objects = {
    block: new T.BoxGeometry(),
    pine: new T.PlaneGeometry(),
    stone: new T.DodecahedronGeometry(0.5, 0),
    trunk: new T.CylinderGeometry(0.4, 0.64, 1, 7),
    lamp: new T.BoxGeometry(),
    leaf: grid(8, 2, (u, v) => [
      u,
      0.52 * u - u * u * 0.72 - 0.06 * Math.abs(v * 2 - 1),
      Math.sin(u * Math.PI) * (0.27 * (v - 0.5)),
    ]),
  }
  function ribbon(chunk, start, end, left, right, y1, y2, mat, steps = 1) {
    const geometry = grid(steps, Math.ceil((end - start) / 2), (u, v) =>
      track.point(start + (end - start) * v, left + (right - left) * u, y1 + (y2 - y1) * u),
    )
    if (mat === asphalt) {
      const uv = geometry.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * (end - start) + start) / 14)
    }
    const m = mesh(chunk, geometry, mat)
    m.receiveShadow = true
  }
  const ob = new T.Object3D(),
    color = new T.Color()
  for (let start = -100; start < track.length + 250; start += 150) {
    const chunk = group(),
      end = start + 150
    const batches = {}
    chunks.push({ start, chunk })
    world.add(chunk)
    function prop(kind, tint, s, x, y, sx, sy, sz, turn = 0, roll = 0, pitch = 0, detail = false) {
      const key = kind + (detail ? '2' : '')
      const b = (batches[key] ??= { kind, detail, list: [] })
      ob.position.set(...track.point(s, x, y))
      ob.rotation.set(pitch, -track.get(s).yaw + turn, roll, 'YXZ')
      ob.scale.set(sx, sy, sz)
      ob.updateMatrix()
      b.list.push([ob.matrix.clone(), tint])
    }
    function box(...args) {
      prop('block', ...args)
    }
    ribbon(chunk, start, end, -7, 7, 0, 0, asphalt)
    for (const side of [-1, 1]) {
      ribbon(chunk, start, end, side * 7, side * 9.3, -0.014, -0.055, alps ? grass : concrete)
      ribbon(chunk, start, end, side * 8.9, side * 8.9, 0.51, 0.84, steel)
      ribbon(chunk, start, end, side * 8.85, side * 9.05, 0.84, 0.84, steel)
      for (let s = start; s < end; s += 6) {
        box(0x555e62, s, side * 8.94, 0.34, 0.14, 0.78, 0.14)
        prop('lamp', side > 0 ? 0xff6523 : 0xfff7cd, s, side * 8.818, 0.718, 0.055, 0.117, 0.174)
      }
      for (let s = start; s < end; s += 10) {
        const p = track.get(s)
        if (p.bridge) {
          ribbon(chunk, s, s + 10, side * 9.24, side * 9.24, -1.4, 0, concrete)
          if (s % 80 === 0) {
            box(0x808d93, s, side * 8.63, 7, 0.91, 16, 0.93)
            box(0x758184, s, side * 4.38, 14.7, 9.5, 0.71, 0.75)
            for (const k of [-1, 1]) {
              box(0xfcfcf1, s + 15 * k, side * 8.67, 7.76, 0.095, 0.095, 32.94, 0, 0, -k * 0.41)
              box(0xfcfcf1, s + 8 * k, side * 8.67, 7.76, 0.095, 0.095, 20.5, 0, 0, -k * 0.68)
            }
          }
          if (s % 40 === 0) box(0x818482, s, side * 6, -55, 2.4, 110, 3.7)
          continue
        }
        if (p.tunnel) {
          ribbon(chunk, s, s + 10, side * 9.25, side * 9.25, 0, 5.6, tunnel)
          ribbon(chunk, s, s + 10, side * 9.25, 0, 5.58, 8, tunnel)
          prop('lamp', 0xffdea1, s, side * 7.1, 5.98, 0.31, 0.19, 6)
          box(0x212832, s, side * 9, 2.8, 0.39, 5.65, 0.45)
          box(0x292729, s, side * 4.5, 6.73, 9.6, 0.26, 0.5, 0, -side * 0.246)
          continue
        }
        const cliff = side === 1
        const high = p.village ? 1 : cliff ? 7 + Math.sin(s * 0.016) * 5 : alps ? -16 : -p.y + 0.3
        ribbon(chunk, s, s + 10, side * 9.2, side * 21, -0.026, high, cliff ? rock : grass)
        ribbon(
          chunk,
          s,
          s + 10,
          side * 21,
          side * (alps ? 31 : 55),
          high,
          high + (cliff ? 8 : -5),
          cliff ? grass : rock,
        )
        if (!alps && !cliff && !p.village) {
          ribbon(chunk, s, s + 10, -21, -49, high + 0.06, high + 0.16, beach)
        }
        if (p.village && rng() < 0.74) {
          const H = 3 + rng() * 6,
            x = side * (16 + rng() * 3)
          box([0xd5b682, 0xe4daca, 0xc4814a, 0xe2e5df][Math.floor(rng() * 4)], s, x, H * 0.5, 7, H + 2, 8)
          box(0x473630, s, x - side * 3.57, 1.6, 0.18, 3.5, 1.39)
          box(0xfce0a4, s, x - side * 4.03, 3.4, 1.2, 0.14, 2.2, 0, -side * 0.16)
          for (const k of [-1, 1]) {
            box(alps ? 0x604039 : 0xa34423, s, x + k * 1.87, H + 1.62, 4.35, 0.42, 9, 0, -k * 0.36)
            for (let j = 2; j < H; j += 2.7) {
              box(0x2c4850, s + k * 2, x - side * 3.52, j, 0.071, 1.3, 1.22)
              box(0xffe0bc, s + k * 2, x - side * 3.56, j - 0.68, 0.32, 0.1, 1.58)
              box(0xbca88d, s + k * 2, x - side * 3.58, j, 0.044, 1.3, 0.06)
            }
          }
        } else if (cliff) {
          prop(
            'stone',
            alps ? 0x686a63 : 0xb39072,
            s,
            side * (17 + rng() * 5),
            high * 0.48,
            10 + rng() * 7,
            8 + high + rng() * 7,
            10 + rng() * 8,
            rng(),
          )
        }
        if (p.village && s % 30 === 0) {
          box(0x424749, s, side * 9.7, 3.6, 0.111, 7.8, 0.111)
          box(0x43484e, s, side * 8.72, 7.4, 2.16, 0.113, 0.14)
          prop('lamp', 0xfff1d5, s, side * 7.9, 7.3, 0.67, 0.085, 0.25)
        }
        if (!alps && s % 30 === 0) {
          const x = side * (10.5 + rng() * 1.3),
            H = 6 + rng() * 6
          prop('trunk', 0x64432a, s, x, H * 0.33, 0.34, H * 1.54, 0.34, 0, side * 0.036)
          for (let j = 0; j < 11; j++) {
            const L = H * (0.33 + rng() * 0.14)
            prop(
              'leaf',
              j % 2 ? 0x336539 : 0x6d8e37,
              s,
              x - side * H * 0.018,
              H * 1.09,
              L,
              L,
              L,
              j * 2.4,
              rng() * 0.78 - 0.26,
            )
          }
        }
        if (alps || side === 1) {
          for (let i = 0; i < (alps ? 6 : 2); i++) {
            const x = side * (11.2 + rng() * 8),
              H = alps ? 8 + rng() * 15 : 4 + rng() * 6,
              b = ((Math.abs(x) - 9.2) * high) / 11.8
            const d = s + rng() * 10,
              rotation = rng() * 3.14
            for (let j = 0; j < 2; j++)
              prop(
                'pine',
                i % 2 ? 0xf1ffdc : 0xacd4bd,
                d,
                x,
                b + H * 0.38,
                H * 0.48,
                H,
                1,
                rotation + j * 1.571,
              )
          }
        }
        for (let i = 0; i < 6; i++)
          prop(
            'stone',
            i % 2 ? 0x768348 : 0x546832,
            s + rng() * 10,
            side * (9.46 + rng() * 0.5),
            0.07 + high * 0.032,
            1 + rng(),
            0.5 + rng(),
            1.5,
            rng(),
            0,
            0,
            true,
          )
        if (p.k * side < -0.003 && s % 20 === 0) {
          const arrow = mesh(
            chunk,
            new T.PlaneGeometry(1.36, 1.34),
            sign,
            ...track.point(s, side * 8.57, 1.73),
          )
          arrow.rotation.y = -p.yaw
          arrow.scale.x = p.k > 0 ? 1 : -1
          box(0x5c6570, s, side * 8.6, 0.87, 0.07, 1.6, 0.07)
        }
      }
    }
    for (const s of [35, track.length]) {
      if (s < start || s >= end) continue
      for (const x of [-7.96, 7.96]) box(0x222831, s, x, 3.2, 0.48, 6.5, 0.58)
      box(0x172331, s, 0, 6.39, 16.5, 1.23, 0.56)
      for (let i = 0; i < 36; i++)
        for (let j = 0; j < 2; j++) {
          const x = (i - 17.5) * 0.39,
            col = (i + j) % 2 ? 0xfaf9f3 : 0x152130
          box(col, s + j * 0.39, x, 0.016, 0.39, 0.022, 0.39, 0, -track.get(s).bank)
          prop('lamp', col, s - 0.29, x, 6.19 + j * 0.39, 0.39, 0.39, 0.04)
        }
    }
    bake(chunk)
    for (const child of chunk.children) child.castShadow = false
    for (const { kind, detail, list } of Object.values(batches)) {
      const m = new T.InstancedMesh(
        objects[kind],
        kind === 'pine' ? trees : materials[+(kind === 'lamp')],
        list.length,
      )
      list.forEach(([matrix, hex], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, color.set(hex))
      })
      m.castShadow = ['pine', 'stone', 'trunk', 'leaf', 'block'].includes(kind)
      m.userData.detail = detail
      chunk.add(m)
    }
  }
  const water = paint(0x096880, 0.12, 0.35)
  const ocean = mesh(world, new T.PlaneGeometry(20000, 20000), water, 0, alps ? -100 : 0, -2500)
  ocean.rotation.x = -Math.PI / 2
  const ridge = grid(48, 9, (u, v) => {
    const angle = u * 2 * Math.PI
    const radius = (1 - v) * (0.7 + 0.12 * Math.sin(angle * 7) + 0.08 * Math.cos(11 * angle + v * 4))
    return [Math.sin(angle) * radius + 0.08 * v, v, Math.cos(angle) * radius]
  })
  const peaks = new T.InstancedMesh(
    ridge,
    new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: true }),
    160,
  )
  peaks.count = 0
  for (let i = 0; i < 160; i++) {
    const s = rng() * track.length,
      side = i % 2 ? 1 : -1,
      h = (alps ? 710 : 230) * (0.55 + rng() * 0.45)
    const center = track.point(s),
      x = center[0] + side * (600 + rng() * 560),
      z = center[2] + rng() * 350
    const radius = 360 + rng() * 220
    if (!clearOfRoad(track, x, z, radius)) continue
    ob.position.set(x, -20, z)
    ob.rotation.set(0, rng() * 6, 0)
    ob.scale.set(radius, h, radius)
    ob.updateMatrix()
    peaks.setMatrixAt(peaks.count, ob.matrix)
    peaks.setColorAt(peaks.count++, color.set(i % 2 ? 0x697b80 : 0x5e7469))
  }
  world.add(peaks)
  return {
    world,
    update(s, level, weather) {
      const wet = weather === 2,
        snow = weather === 4
      asphalt.roughness = wet ? 0.19 : 0.79
      asphalt.metalness = wet ? 0.43 : 0.035
      asphalt.color.set(snow ? 0xeeeeff : wet ? 0x7f909d : 0xa1a2a4)
      grass.color.set(snow ? 0xdfe5ec : alps ? 0x5d8046 : 0x9c9f4d)
      rock.color.set(snow ? 0xb8c5cc : alps ? 0x65716c : 0xb59576)
      trees.color.set(snow ? 0xf2ffff : 0xd3e8ce)
      const filter = [1, 4, 12][level]
      if (road.anisotropy !== filter) {
        road.anisotropy = filter
        road.minFilter = level === 0 ? T.LinearMipMapNearestFilter : T.LinearMipMapLinearFilter
        road.needsUpdate = true
      }
      for (const item of chunks) {
        item.chunk.visible = item.start < s + [350, 620, 1050][level] && item.start > s - 240
        if (item.chunk.visible)
          for (const child of item.chunk.children)
            if (child.userData.detail) child.visible = level > 0 && item.start < s + 260
      }
    },
  }
}
