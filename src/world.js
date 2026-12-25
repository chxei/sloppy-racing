import * as T from 'three'
import { grid, mesh, paint, group, bake, texture, vec } from './mesh.js'
import { surface, random, picture, roughness, verge, glowMap } from './art.js'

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
    rock = paint(alps ? 0xb6c2cc : 0xf0d0ac, 0, 0.97)
  const grass = paint(0xffffff, 0, 0.99)
  const concrete = paint(0xffffff, 0, 0.91),
    steel = paint(0xaab6bb, 0.27, 0.51)
  const beach = paint(0xf4d5a2, 0, 0.94)
  const tunnel = paint(0x9ca6b7, 0, 0.78)
  const stripe = new T.MeshBasicMaterial({ color: 0xe89530, side: T.DoubleSide })
  const lampPool = new T.MeshBasicMaterial({
    map: glowMap(),
    color: 0xffb467,
    blending: T.AdditiveBlending,
    opacity: 0.24,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const stone = paint(0xffffff, 0, 0.94)
  const granite = new T.Texture(picture('rock'))
  granite.colorSpace = T.SRGBColorSpace
  granite.wrapS = granite.wrapT = T.RepeatWrapping
  granite.needsUpdate = true
  rock.map = stone.map = granite
  rock.bumpMap = stone.bumpMap = granite
  rock.bumpScale = stone.bumpScale = 0.32
  grass.map = surface(256)
  concrete.map = tunnel.map = surface(512, true)
  const rail = paint(0xe2e5e7, 0.46, 0.39)
  rail.map = texture(32, 128, (g) => {
    const band = g.createLinearGradient(0, 0, 0, 128)
    ;['#f3f6f9', '#b3bcc7', '#545d6b', '#8998a2', '#eef1f1', '#969fa9', '#545d6b'].forEach((col, i) =>
      band.addColorStop(i / 6, col),
    )
    g.fillStyle = band
    g.fillRect(0, 0, 32, 128)
  })
  rail.map.rotation = Math.PI / 2
  rail.map.center.set(0.5, 0.5)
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
  asphalt.roughnessMap = roughness()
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
  function foliage(map) {
    return new T.MeshLambertMaterial({ map, alphaTest: 0.43, side: T.DoubleSide })
  }
  const fir = picture('fir')
  const trees = foliage(texture(512, 1024, (ctx, w, h) => ctx.drawImage(fir, 0, 0, w, h)))
  const propMaterials = {
    pine: trees,
    palm: foliage(texture(512, 768, (ctx, w, h) => ctx.drawImage(picture('palm'), 0, 0, w, h))),
    tuft: foliage(verge()),
    stone,
  }
  const objects = {
    block: new T.BoxGeometry(),
    pine: new T.PlaneGeometry(),
    stone: new T.DodecahedronGeometry(0.5, 1),
    palm: new T.PlaneGeometry(),
    tuft: new T.PlaneGeometry(),
    lamp: new T.BoxGeometry(),
  }
  function ribbon(chunk, start, end, left, right, y1, y2, mat, steps = 1) {
    const geometry = grid(steps, Math.ceil((end - start) / 2), (u, v) =>
      track.point(start + (end - start) * v, left + (right - left) * u, y1 + (y2 - y1) * u),
    )
    if (mat.map && mat !== rail && mat !== lampPool) {
      const uv = geometry.attributes.uv
      const size = mat === asphalt ? 14 : mat === rock ? 12 : 5
      const across = Math.hypot(right - left, y2 - y1) / size
      for (let i = 0; i < uv.count; i++) {
        uv.setX(i, uv.getX(i) * across)
        uv.setY(i, (uv.getY(i) * (end - start) + start) / size)
      }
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
      ribbon(chunk, start, end, side * 8.9, side * 8.9, 0.47, 0.84, rail)
      ribbon(chunk, start, end, side * 8.85, side * 9.05, 0.84, 0.84, steel)
      for (let s = start; s < end; s += 6) {
        box(0x555e62, s, side * 8.94, 0.34, 0.14, 0.78, 0.14)
        prop('lamp', side > 0 ? 0xff6523 : 0xfff7cd, s, side * 8.818, 0.718, 0.055, 0.117, 0.174)
      }
      for (let s = start; s < end; s += 10) {
        const p = track.get(s)
        if (Math.abs(p.k) > 0.003 && !p.tunnel && !p.bridge) {
          for (let j = 0; j < 5; j++) {
            const at = s + 2 * j + 1,
              pose = track.get(at)
            box(
              at % 4 === 1 ? 0xe34029 : 0xf5f2e5,
              at,
              side * 7.28,
              0.02,
              0.52,
              0.08,
              2.03 + 14.5 * pose.k * -side,
              0,
              -pose.bank,
              pose.grade,
            )
          }
        }
        if (p.bridge) {
          ribbon(chunk, s, s + 10, side * 9.24, side * 9.24, -1.4, 0, concrete)
          if (s % 80 === 0) {
            const tint = alps ? 0x536a7c : 0xb24229
            box(tint, s, side * 8.63, 7, 0.91, 17, 0.93)
            box(tint, s, side * 4.38, 14.7, 9.5, 0.81, 0.85, 0, -p.bank)
            prop('lamp', 0xff5533, s, side * 8.63, 15.58, 0.26, 0.21, 0.26)
            for (const k of [-1, 1]) {
              for (let d = 6; d <= 30 && track.get(s + k * d).bridge; d += 6) {
                const a = vec(...track.point(s, side * 8.63, 14.2))
                const b = vec(...track.point(s + k * d, side * 8.85, 0.65))
                const cable = mesh(chunk, new T.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 5), steel)
                cable.position.lerpVectors(a, b, 0.5)
                cable.quaternion.setFromUnitVectors(vec(0, 1, 0), a.sub(b).normalize())
              }
            }
          }
          if (s % 40 === 0) box(0x818482, s, side * 6, -160, 2.4, 319, 3.7)
          continue
        }
        if (p.tunnel) {
          ribbon(chunk, s, s + 10, side * 9.25, side * 9.25, 0, 5.6, tunnel)
          ribbon(chunk, s, s + 10, side * 9.25, 0, 5.58, 8, tunnel)
          prop('lamp', 0xffdea1, s, side * 7.1, 5.98, 0.31, 0.19, 6)
          ribbon(chunk, s - 5, s + 5, side * 9.2, side * 9.2, 1.3, 8.1, lampPool)
          ribbon(chunk, s - 5, s + 5, -side * 1.7, side * 9, 0.031, 0.031, lampPool)
          ribbon(chunk, s, s + 10, side * 9.18, side * 9.18, 1.51, 1.79, stripe)
          prop('lamp', 0xffac4b, s, side * 8.8, 1.65, 0.07, 0.15, 0.34)
          box(0x212832, s, side * 9, 2.8, 0.39, 5.65, 0.45)
          box(0x292729, s, side * 4.5, 6.73, 9.6, 0.26, 0.5, 0, -side * 0.246)
          continue
        }
        const cliff = side === 1
        const high = p.village ? 1 : cliff ? 7 + Math.sin(s * 0.016) * 5 : alps ? -9 : -p.y + 0.3
        ribbon(chunk, s, s + 10, side * 9.2, side * 21, -0.026, high, cliff ? rock : grass)
        ribbon(chunk, s, s + 10, side * 21, side * 29, high, high + (cliff ? 5 : -5), cliff ? grass : rock)
        if (alps) {
          // Fold the hillside down below the neighboring switchbacks.
          function hillside(d, u) {
            const ridge = Math.sin(d / 6 + u) * 5 + Math.cos(d / 17) * 9 + Math.cos(d / 3 - u * 5) * 2
            const x = 29 + 112 * u + ridge * Math.min(1, u * 5)
            return [side * x, high + (cliff ? 5 : -5) - 330 * u ** 1.5]
          }
          const slope = grid(12, 5, (u, v) => {
            const d = s + v * 10
            return track.point(d, ...hillside(d, u))
          })
          const uv = slope.attributes.uv
          for (let i = 0; i < uv.count; i++) uv.setXY(i, (s + uv.getY(i) * 10) / 23, 1 - uv.getX(i) ** 1.5 * 14)
          mesh(chunk, slope, rock)
          for (let j = 1; j <= 3; j++) {
            const d = s + 2 * j
            const [x, y] = hillside(d, j / 12)
            const h = 14 + 6 * Math.sin(d * 0.79 + j)
            prop('pine', 0x91b5ae, d, x, y + h * 0.4, h * 0.48, h, 1, side * Math.PI / 2)
          }
        }
        if (!alps && !cliff && !p.village) {
          ribbon(chunk, s, s + 10, -21, -49, high + 0.06, high + 0.16, beach)
        }
        if (p.village && rng() < 0.74) {
          const H = 3.5 + Math.floor(rng() * 3) * 2.7,
            x = side * (16 + rng() * 3)
          box([0xd5b682, 0xe4daca, 0xc4814a, 0xe2e5df][Math.floor(rng() * 4)], s, x, H * 0.5, 7, H + 2, 8)
          box(0x473630, s, x - side * 3.57, 1.6, 0.18, 3.5, 1.39)
          box(0xfce0a4, s, x - side * 4.03, 3.4, 1.2, 0.14, 2.2, 0, -side * 0.16)
          box(0xc3a78e, s + 1.7, x + 1, H + 2.1, 0.64, 1.93, 0.78)
          box(0x6e4434, s + 1.7, x + 1, H + 3.1, 0.81, 0.16, 0.92)
          box(0x583b2b, s, x - side * 3.61, H + 0.91, 0.25, 0.2, 8.6)
          for (const k of [-1, 1]) {
            box(alps ? 0x604039 : 0xa34423, s, x + k * 1.87, H + 1.62, 4.35, 0.42, 9, 0, -k * 0.36)
            for (let j = 2; j < H; j += 2.7) {
              box(0x2c4850, s + k * 2, x - side * 3.52, j, 0.071, 1.3, 1.22)
              box(0xffe0bc, s + k * 2, x - side * 3.56, j - 0.68, 0.32, 0.1, 1.58)
              box(0xbca88d, s + k * 2, x - side * 3.58, j, 0.044, 1.3, 0.06)
              for (const shutter of [-1, 1])
                box(0x295453, s + k * 2 + shutter * 0.87, x - side * 3.58, j, 0.07, 1.39, 0.43)
              box(0x38474d, s - 4.04, x + k * 1.45, j, 1.31, 1.3, 0.081)
              box(0xf9e3c7, s - 4.08, x + k * 1.45, j - 0.68, 1.53, 0.12, 0.29)
            }
          }
        } else if (cliff && !p.village) {
          prop(
            'stone',
            alps ? 0xb6c2cc : 0xe6bd9a,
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
            H = 8 + rng() * 6
          const y = ((Math.abs(x) - 9.2) * high) / 11.8
          for (const a of [-0.64, 0.93]) prop('palm', 0xfff4d9, s, x, y + H * 0.43, H * 0.65, H, 1, a)
        }
        if ((alps || cliff) && !p.village) {
          for (let i = 0; i < (alps ? 4 : 2); i++) {
            const x = side * (12 + rng() * 8),
              H = alps ? 8 + rng() * 14 : 4 + rng() * 6,
              b = ((Math.abs(x) - 9.2) * high) / 11.8,
              d = s + rng() * 10,
              rotation = rng() * Math.PI,
              width = H * (0.33 + rng() * 0.18)
            for (let j = 0; j < 2; j++)
              prop(
                'pine',
                i % 2 ? 0xf1ffdc : 0xaaccc4,
                d,
                x,
                b + H * 0.45,
                width,
                H,
                1,
                rotation + (j * Math.PI) / 2,
              )
          }
        }
        for (let i = 0; i < 12; i++) {
          const H = 0.29 + rng() * 0.53
          prop(
            'tuft',
            i % 2 ? 0xffe697 : 0xb8d6af,
            s + rng() * 10,
            side * (8.85 + rng() * 0.4),
            H * 0.26,
            1.32,
            H,
            1,
            rng() * Math.PI,
            0,
            0,
            true,
          )
        }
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
    for (const child of chunk.children) child.castShadow = child.material === steel
    for (const { kind, detail, list } of Object.values(batches)) {
      const m = new T.InstancedMesh(
        objects[kind],
        propMaterials[kind] ?? materials[+(kind === 'lamp')],
        list.length,
      )
      list.forEach(([matrix, hex], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, color.set(hex))
      })
      m.castShadow = kind !== 'tuft' && kind !== 'lamp'
      m.receiveShadow = kind !== 'lamp'
      m.userData.detail = detail
      chunk.add(m)
    }
  }
  if (!alps) {
    const water = paint(0x086179, 0.09, 0.22)
    water.bumpMap = surface(256)
    water.bumpMap.repeat.set(600, 1600)
    water.bumpScale = 0.14
    const ocean = mesh(world, new T.PlaneGeometry(20000, 20000), water, 0, 0, -2500)
    ocean.rotation.x = -Math.PI / 2
    const ridge = grid(64, 10, (u, v) => {
      const angle = u * 2 * Math.PI
      const radius = (1 - v) * (0.7 + 0.12 * Math.sin(angle * 7) + 0.08 * Math.cos(11 * angle + v * 4))
      const crest = Math.sin(v * Math.PI * 0.75) * (0.73 + Math.cos(7 * angle) * 0.12 + rng() * 0.16)
      return [Math.sin(angle) * radius + 0.08 * v, v === 1 ? 0.55 : crest, Math.cos(angle) * radius]
    })
    const peaks = new T.InstancedMesh(
      ridge,
      new T.MeshLambertMaterial({ map: granite, side: T.DoubleSide }),
      40,
    )
    peaks.count = 0
    for (let i = 0; i < 40; i++) {
      const s = rng() * track.length,
        side = i % 2 ? 1 : -1,
        h = 85 * (0.55 + rng() * 0.45)
      const center = track.point(s),
        x = center[0] + side * (400 + rng() * 260),
        z = center[2] + rng() * 350
      const radius = 200 + rng() * 140
      if (!clearOfRoad(track, x, z, radius)) continue
      ob.position.set(x, -20, z)
      ob.rotation.set(0, rng() * 6, 0)
      ob.scale.set(radius, h, radius)
      ob.updateMatrix()
      peaks.setMatrixAt(peaks.count, ob.matrix)
      peaks.setColorAt(peaks.count++, color.set(i % 2 ? 0x354c58 : 0x27483f))
    }
    world.add(peaks)
  }
  let winter = false
  return {
    world,
    update(s, level, weather) {
      const wet = weather === 2,
        snow = weather === 4
      asphalt.roughness = wet ? 0.31 : 1
      asphalt.metalness = wet ? 0.42 : 0.025
      asphalt.color.set(snow ? 0xeeeeff : wet ? 0x62798c : 0xbfc6cd)
      if (snow !== winter) {
        const canvas = trees.map.image,
          ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.filter = snow ? 'grayscale(0.92) brightness(2.6) contrast(1.35)' : 'none'
        ctx.drawImage(fir, 0, 0, canvas.width, canvas.height)
        trees.map.needsUpdate = true
        winter = snow
      }
      grass.color.set(snow ? 0xdfe5ec : alps ? 0x98ac6e : 0xe1bd78)
      if (snow) grass.color.multiplyScalar(5.3)
      rock.color.set(snow ? 0xcfdfea : alps ? 0xb6c2cc : 0xf0d0ac)
      if (snow) rock.color.multiplyScalar(1.85)
      trees.color.set(snow ? 0xd3e7ff : 0xbbd8d3)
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
            if (child.userData.detail) child.visible = level > 0 && item.start < s + 260 && !snow
      }
    },
  }
}
