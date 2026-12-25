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
export function picture(name) {
  return document.getElementById('art-' + name)
}

export function sky(weather, show = false, alps = false) {
  const photo = picture(show ? 'riviera' : alps ? 'alpine' : 'coast')
  if (show) return texture(2048, 1152, (ctx, w, h) => ctx.drawImage(photo, 0, -h * 0.14, w, h * 1.14))
  return texture(photo.naturalWidth, photo.naturalHeight, (ctx, w, h) => {
    const sunset = weather.id === 'sunset'
    if (sunset) ctx.filter = 'saturate(0.5) brightness(0.86)'
    else if (weather.id !== 'clear') ctx.filter = 'saturate(0.28) brightness(0.86)'
    ctx.drawImage(photo, 0, 0)
    ctx.filter = 'none'
    if (sunset) {
      ctx.globalCompositeOperation = 'hard-light'
      ctx.fillStyle = gradient(ctx, 0, h, ['#435177', '#e18668', '#ffc078', '#925769'])
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'screen'
      const x = w * 0.6,
        y = h * (alps ? 0.3 : 0.68)
      const light = ctx.createRadialGradient(x, y, 11, x, y, 270)
      light.addColorStop(0, '#fffee2')
      light.addColorStop(0.01, '#ffb436')
      light.addColorStop(0.3, '#ff841074')
      light.addColorStop(1, '#ff762000')
      ctx.fillStyle = light
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
    }
    const haze = { clear: '08', sunset: '15', rain: '82', snow: 'ad', fog: 'cf' }[weather.id]
    ctx.fillStyle = gradient(ctx, 0, h, [weather.sky + haze, weather.fog + haze, weather.fog + 'cc'])
    ctx.fillRect(0, 0, w, h)
  })
}

// Reflect the current skyline, with bright softboxes for the display turntable.
export function reflections(image, show = false) {
  const map = texture(1536, 768, (ctx, w, h) => {
    ctx.fillStyle = gradient(ctx, 0, h, ['#829ab9', '#c4d9ec', '#1c2432', '#10131b', '#1a202c'])
    ctx.fillRect(0, 0, w, h)
    for (let flip = 0; flip < 2; flip++) {
      ctx.save()
      if (flip) {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(image, 0, show ? 90 : 164, w / 2, show ? 440 : 282)
      ctx.restore()
    }
    const rng = random(7)
    for (let x = 0; x < w; x += 7) {
      const y = 367 + Math.sin(x * 0.027) * 13 + rng() * 28
      ctx.fillStyle = show ? '#120f19' : '#132332'
      ctx.fillRect(x, y, 8, 460 - y)
    }
    if (show) {
      for (let x = 0; x < w; x += 384) {
        ctx.fillStyle = '#f2f9ff'
        ctx.fillRect(x + 22, 142, 248, 58)
        ctx.fillRect(x + 22, 213, 248, 7)
        ctx.fillRect(x + 45, 323, 151, 16)
        ctx.fillStyle = '#9ab2ce'
        ctx.fillRect(x + 80, 427, 110, 5)
      }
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
      const b = (show ? 61 : 74) + rng() * 52 + rng() * 32
      image.data.set([b, b + 2, b + 5, 255], i)
    }
    ctx.putImageData(image, 0, 0)
    for (let i = 0; i < 340; i++) {
      const x = rng() * w
      ctx.fillStyle = '#0b132503'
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
        ;['#00000000', '#070d1450', '#00000000'].forEach((c, i) => g.addColorStop(i * 0.5, c))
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

// A soft additive halo for lamps, brake lights and exhaust flames.
export function glowMap() {
  return texture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.18, '#ffffff92')
    g.addColorStop(0.48, '#ffffff30')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}

export function verge() {
  const rng = random(82)
  return texture(512, 256, (ctx) => {
    for (let j = 0; j < 500; j++) {
      const x = rng() * 480 + 16,
        y = 252 - rng() * 9
      const h = (50 + rng() * 160) * Math.sin((Math.PI * x) / 512) ** 0.33
      ctx.fillStyle = ['#324231', '#536039', '#8b984b', '#a6a653', '#cabb6e'][j % 5]
      ctx.beginPath()
      ctx.moveTo(x - 2, y + 20)
      ctx.quadraticCurveTo(x, y - h * 0.56, x + rng() * 70 - 35, y - h)
      ctx.lineTo(x + 2, y + 20)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = gradient(ctx, 70, 256, ['#151a1800', '#151a18b6'])
    ctx.fillRect(0, 0, 512, 256)
  })
}

// Vary wet asphalt reflections between patches of standing water.
export function roughness() {
  const rng = random(316)
  const map = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#eeeeee'
    ctx.fillRect(0, 0, w, h)
    ctx.filter = 'blur(5px)'
    for (let i = 0; i < 130; i++) {
      const x = rng() * w,
        y = rng() * h
      const a = rng() * 40 + 4,
        b = rng() * 29 + 4
      ctx.fillStyle = i % 3 ? '#a1a1a181' : '#ffffff80'
      for (const dx of [0, x < 256 ? w : -w])
        for (const dy of [0, y < 256 ? h : -h]) {
          ctx.beginPath()
          ctx.ellipse(x + dx, y + dy, a, b, 0, 0, 7)
          ctx.fill()
        }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.NoColorSpace
  return map
}
