import * as T from 'three'
import { texture } from './mesh.js'
export function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}
function gradient(ctx, y, end, colors) {
  const g = ctx.createLinearGradient(0, y, 0, end)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function palm(ctx, x, y, h, lean, rng) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(h, h)
  ctx.fillStyle = '#101f29'
  ctx.beginPath()
  ctx.moveTo(-0.025, 0)
  ctx.quadraticCurveTo(lean * 0.7, -0.71, lean - 0.008, -1)
  ctx.lineTo(lean + 0.008, -1)
  ctx.quadraticCurveTo(lean * 0.7 + 0.02, -0.71, 0.025, 0)
  ctx.fill()
  ctx.translate(lean, -1)
  for (let i = 0; i < 15; i++) {
    ctx.save()
    ctx.rotate(-2.05 + rng() * 4.1)
    const a = 0.18 + rng() * 0.29
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let j = 0; j < 48; j++) {
      const u = j / 47
      ctx.lineTo(a * u, (-0.17 + 0.23 * u) * u + Math.sin(u * Math.PI) * (j % 2 ? 0.034 * rng() : -0.025))
    }
    for (let j = 47; j > 0; j--) {
      const u = j / 47
      ctx.lineTo(a * u, (-0.17 + 0.23 * u) * u + Math.sin(u * Math.PI) * (j % 2 ? 0.081 * rng() : 0.025))
    }
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
// Original layered coastal panorama. The showroom has its own fixed sunset lighting.
export function sky(weather, show = false, alps = false) {
  return texture(2048, 1152, (ctx, W, H) => {
    const rng = random(9482),
      sunset = show || weather.id === 'sunset',
      sunX = show ? 1070 : 1380,
      sunY = show ? 417 : 338
    const horizon = show ? 569 : 647
    ctx.fillStyle = gradient(
      ctx,
      0,
      horizon,
      sunset ? ['#0c2537', '#274d62', '#79909a', '#e2a478', '#ffbf78'] : [weather.sky, weather.fog],
    )
    ctx.fillRect(0, 0, W, H)
    const glow = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, sunset ? 510 : 253)
    glow.addColorStop(0, '#fffad1')
    glow.addColorStop(0.22, sunset ? '#ffc162ca' : '#fffbe7ab')
    glow.addColorStop(1, '#fff1ce00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff8d6'
    ctx.beginPath()
    ctx.arc(sunX, sunY, show ? 43 : 24, 0, 7)
    ctx.fill()
    for (let j = 0; j < 47; j++) {
      const x = rng() * W,
        y = 130 + rng() * 280
      for (let i = 0; i < 19; i++) {
        ctx.fillStyle = sunset ? '#ffdeb309' : '#ffffff0c'
        ctx.beginPath()
        ctx.ellipse(x + rng() * 202, y + rng() * 16, rng() * 85, 1 + rng() * 6, -0.052, 0, 7)
        ctx.fill()
      }
    }
    const ridge = Array.from({ length: W }, () => 0)
    for (let layer = 0; layer < 5; layer++) {
      ctx.fillStyle = sunset
        ? ['#b48776', '#97716a', '#735b5c', '#414650', '#243741'][layer]
        : ['#93a8b5', '#829bac', '#6b899d', '#59768d', '#405971'][layer]
      ctx.beginPath()
      ctx.moveTo(0, H)
      let rough = 0
      for (let x = 0; x < W; x++) {
        rough = rough * 0.94 + (rng() - 0.5) * 4
        const a =
          Math.sin(x * 0.007 + layer * 4) +
          0.41 * Math.cos(x * 0.017 + layer) +
          0.15 * Math.sin(x * 0.054 + layer) +
          0.08 * Math.sin(x * 0.137)
        const distance = Math.min(1, Math.abs(x - sunX) * 0.0018)
        const fall = alps ? 1.7 : show ? 0.12 + distance : 1
        const y = horizon - (162 - layer * 34 + (a * 37 + rough) * fall) * fall
        ridge[x] = y
        ctx.lineTo(x, y)
      }
      ctx.lineTo(W, H)
      ctx.fill()
      if (show && layer > 2)
        for (let i = 0; i < 550; i++) {
          const x = Math.floor(rng() * W)
          if (x > 720 && x < 1340) continue
          const y = ridge[x] + rng() * 77 - 12
          ctx.fillRect(x, y, 6 + rng() * 29, 31)
          if (rng() < 0.64) {
            const c = ctx.fillStyle
            ctx.fillStyle = '#f7bd78'
            ctx.fillRect(x + 2, y + 3, 3, 2)
            ctx.fillStyle = c
          }
        }
    }
    ctx.fillStyle = gradient(ctx, horizon, H, ['#566772', '#123041', '#0c202e'])
    ctx.fillRect(0, horizon, W, H)
    for (let i = 0; i < 4600; i++) {
      const x = rng() * W,
        y = horizon + rng() * 189
      ctx.fillStyle = Math.abs(x - sunX) < rng() * 185 ? '#ffcf8060' : '#b6d7de21'
      ctx.fillRect(x, y, rng() * 56, 1 + rng() * 1.5)
    }
    if (show) {
      for (const [x, h, t] of [
        [50, 610, 0.19],
        [215, 374, -0.16],
        [357, 250, -0.19],
        [1332, 297, 0.19],
        [1450, 501, -0.08],
        [1740, 547, -0.2],
      ])
        palm(ctx, x, 641, h, t, rng)
      for (let i = 0; i < 14; i++) {
        const x = 734 + rng() * 330,
          y = 219 + rng() * 114
        ctx.strokeStyle = '#242129a9'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x - 9, y - 4)
        ctx.lineTo(x, y)
        ctx.lineTo(x + 7, y - 4)
        ctx.stroke()
      }
      ctx.fillStyle = gradient(ctx, 624, H, ['#32383d', '#111923', '#060c12'])
      ctx.fillRect(0, 624, W, H)
      ctx.fillStyle = '#111e27'
      ctx.fillRect(0, 604, W, 6)
      for (let x = 0; x < W; x += 116) ctx.fillRect(x, 604, 6, 24)
    }
  })
}
export function reflections() {
  const map = texture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = gradient(ctx, 0, h, [
      '#70869e',
      '#d2e1fa',
      '#fff9da',
      '#182330',
      '#16171b',
      '#778292',
      '#141b24',
    ])
    ctx.fillRect(0, 0, w, h)
    const rng = random(7)
    for (let x = 0; x < w; x += 10) {
      const y = 222 + Math.sin(x * 0.024) * 12 + rng() * 31
      ctx.fillStyle = '#162738'
      ctx.fillRect(x, y, 11, 268 - y)
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(28 + 248 * i, 145, 160, 21)
      ctx.fillRect(32 + i * 248, 177, 154, 4)
      ctx.fillRect(54 + i * 248, 245, 78, 15)
    }
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}
export function surface(size, show = false) {
  const map = texture(size, size, (ctx, w, h) => {
    const rng = random(73),
      image = ctx.createImageData(w, h)
    for (let i = 0; i < image.data.length; i += 4) {
      const b = (show ? 50 : 87) + rng() * 52 + rng() * 32
      image.data.set([b, b + 2, b + 5, 255], i)
    }
    ctx.putImageData(image, 0, 0)
    for (let i = 0; i < 340; i++) {
      const x = rng() * w
      ctx.fillStyle = '#0b132505'
      ctx.fillRect(x, 0, rng() * 60, h)
    }
    if (show) {
      ctx.strokeStyle = '#10191f'
      ctx.lineWidth = 3
      ctx.strokeRect(0, 0, w, h)
    } else {
      for (let i = 0; i < 12; i++) {
        let x = rng() * w,
          y = rng() * h
        ctx.strokeStyle = '#0a162667'
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let k = 0; k < 18; k++) ctx.lineTo((x += rng() * 12 - 3), (y += rng() * 14 - 5))
        ctx.stroke()
      }
      for (const x of [0.17, 0.32, 0.67, 0.82]) {
        const g = ctx.createLinearGradient((x - 0.07) * w, 0, (x + 0.07) * w, 0)
        ;['#00000000', '#070d143a', '#00000000'].forEach((c, i) => g.addColorStop(i * 0.5, c))
        ctx.fillStyle = g
        ctx.fillRect((x - 0.07) * w, 0, 0.14 * w, h)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}
export function shadowMap() {
  return texture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 20, 64, 64, 64)
    g.addColorStop(0, '#000000f9')
    g.addColorStop(0.58, '#000000a8')
    g.addColorStop(1, '#00000000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}
// Layered evergreen boughs for crossed alpha-tested cards. Keep the silhouette
// irregular even when the player passes within a few metres.
export function conifer() {
  return texture(384, 768, (ctx) => {
    const rng = random(375)
    ctx.fillStyle = '#423529'
    ctx.fillRect(188, 25, 9, 743)
    for (let j = 0; j < 170; j++) {
      const y = 648 - 3.7 * j,
        sign = j % 2 ? 1 : -1
      const length = (26 + y * 0.244) * (0.49 + rng() * 0.52)
      const droop = rng() * 0.49 + 0.08
      ctx.strokeStyle = ['#173b31', '#214838', '#365a3c', '#4b673e', '#2d5137'][j % 5]
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(192, y)
      for (let i = 0; i < length; i += 2) ctx.lineTo(192 + sign * i, y + droop * i - 16 * (i / length) ** 5)
      for (let i = 0; i < length; i++) {
        const x = 192 + sign * i,
          h = y + droop * i - 16 * (i / length) ** 5
        ctx.moveTo(x, h)
        ctx.lineTo(x + sign * rng() * 22, h + (rng() - 0.43) * (20 + length * 0.21))
      }
      ctx.stroke()
    }
  })
}
