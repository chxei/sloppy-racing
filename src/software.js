import { weather } from './tracks.js'
import { cars } from './cars.js'
import { sky, picture, surface } from './art.js'

// Each row from scripts/sprites.js holds one garage view and one chase view.
export function profile(ctx, c, x = 0, y = 0, w = ctx.canvas.width, h = ctx.canvas.height) {
  ctx.drawImage(picture('cars'), 0, cars.indexOf(c) * 288, 768, 288, x, y, w, h)
}

function rear(ctx, a, x, y, k, time) {
  const c = a.c
  const row = a.cop ? cars.length : cars.indexOf(c)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale((k * c.width) / 200, (k * c.width) / 200)
  ctx.rotate(-a.roll)
  ctx.fillStyle = '#0c1018a3'
  ctx.beginPath()
  ctx.ellipse(0, -5, 120, 16, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.drawImage(picture('cars'), 768, row * 288, 384, 288, -141, -200, 282, 211.5)
  if (a.cop) {
    ctx.fillStyle = Math.sin(time * 17) > 0 ? '#0ba4ff' : '#fe2642'
    ctx.fillRect(-53, -193, 106, 10)
  }
  for (const s of [-1, 1]) {
    if (a.braking) {
      const g = ctx.createRadialGradient(s * 62, -80, 1, s * 62, -80, 56)
      g.addColorStop(0, '#ff9479')
      g.addColorStop(1, '#ff001100')
      ctx.fillStyle = g
      ctx.fillRect(s * 62 - 56, -136, 112, 112)
    }
    if (a.spray) {
      const x = s * (c.pipes === 3 ? 12 : c.pipes ? 69 : 99)
      const g = ctx.createLinearGradient(0, -30, 0, 32)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.38, '#4aeaff')
      g.addColorStop(1, '#1e72ff00')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x - 7, -30)
      ctx.lineTo(x + 7, -30)
      ctx.lineTo(x, 26 + 8 * Math.sin(time * 56))
      ctx.fill()
    }
  }
  ctx.restore()
}
export function fallback(canvas) {
  const ctx = canvas.getContext('2d')
  const grain = ctx.createPattern(surface(512).image, 'repeat')
  let backdrop, last, course
  return {
    type: 'Canvas 2D',
    draw(c, view, r, opts) {
      const w = innerWidth,
        h = innerHeight
      const q = opts.quality === 0 ? 0.7 : 1
      if (canvas.width !== Math.round(w * q) || canvas.height !== Math.round(h * q)) {
        canvas.width = Math.round(w * q)
        canvas.height = Math.round(h * q)
      }
      ctx.setTransform(q, 0, 0, q, 0, 0)
      const index = r ? r.opts.weather : -1
      if (last !== index || course !== r?.opts.track) {
        course = r?.opts.track
        backdrop = sky(weather[index], !r, r?.opts.track === 1).image
        last = index
      }
      if (!r) {
        ctx.drawImage(backdrop, 0, 0, w, h)
        const size = ((w / h < 1.25 ? 0.82 : 0.55) * w) / view.zoom
        const cy = h * (w / h < 1.25 ? 0.32 : 0.5)
        const deck = ctx.createLinearGradient(0, cy, 0, h)
        deck.addColorStop(0, '#755957')
        deck.addColorStop(0.36, '#252b36')
        deck.addColorStop(1, '#090f1a')
        ctx.fillStyle = deck
        ctx.fillRect(0, cy, w, h)
        ctx.save()
        ctx.translate(w * (w / h < 1.25 ? 0.5 : 0.34), cy)
        ctx.scale(view.angle > 0 ? -1 : 1, 1)
        ctx.fillStyle = '#090d16cf'
        ctx.beginPath()
        ctx.ellipse(0, size * 0.137, size * 0.48, size * 0.046, 0, 0, Math.PI * 2)
        ctx.fill()
        profile(ctx, c, -size / 2, -size * 0.18, size, size * 0.375)
        ctx.restore()
        return
      }
      const p = r.player,
        t = r.track,
        base = t.get(p.s),
        sn = Math.sin(base.yaw),
        cs = Math.cos(base.yaw)
      const skyX = w * (-0.35 - 0.26 * sn)
      if (course) ctx.drawImage(backdrop, skyX, 0, w * 1.7, h * 0.68)
      else {
        const shore = Math.floor(backdrop.height * 0.89)
        ctx.drawImage(backdrop, 0, 0, backdrop.width, shore, skyX, 0, w * 1.7, h * 0.45 + 1)
        ctx.drawImage(backdrop, 0, shore, backdrop.width, backdrop.height - shore, skyX, h * 0.45, w * 1.7, h * 0.55)
      }
      const ground = ctx.createLinearGradient(0, h * 0.43, 0, h * (course ? 0.66 : 1))
      ground.addColorStop(0, 'transparent')
      ground.addColorStop(1, course ? (index === 4 ? '#e2ebf4' : '#647653') : '#116388')
      ctx.fillStyle = ground
      ctx.fillRect(0, h * 0.43, w, h)
      const asphalt = ctx.createLinearGradient(0, h * 0.4, 0, h)
      asphalt.addColorStop(0, index === 2 ? '#8599ac' : '#787e85')
      asphalt.addColorStop(1, index === 2 ? '#142335' : '#2a2d36')
      function project(s, x) {
        const [xx, yy, zz] = t.point(s, x)
        const z = (xx - base.x) * sn - (zz - base.z) * cs + 7
        const k = (h * 0.86) / Math.max(1, z)
        return [
          w * 0.5 + ((xx - base.x) * cs + (zz - base.z) * sn - p.x) * k,
          h * 0.41 + (base.y - yy + 3.24) * k,
          k,
        ]
      }
      function quad(s, x1, x2, col) {
        ctx.fillStyle = col
        ctx.beginPath()
        for (const [d, x] of [
          [s, x1],
          [s, x2],
          [s + 3.1, x2],
          [s + 3.1, x1],
        ]) {
          const [a, b] = project(d, x)
          ctx.lineTo(a, b + (d === s ? 0.65 : -0.65))
        }
        ctx.fill()
      }
      let range = 3
      const far = index === 3 ? 105 : 330
      while (range < far && Math.abs(t.get(p.s + range).yaw - base.yaw) < 1.35) range += 3
      for (let i = range; i >= -6; i -= 3) {
        const s = p.s + i,
          b = t.get(s)
        if (b.tunnel) quad(s, -24, 24, '#18232e')
        else if (!b.bridge) {
          quad(s, -13, -8, index === 4 ? '#cbd6e2' : '#788155')
          quad(s, 8, 48, index === 4 ? '#cbd6e2' : '#596e49')
        }
        quad(s, -9, 9, asphalt)
        ctx.globalAlpha = 0.2
        ctx.fillStyle = grain
        ctx.fill()
        ctx.globalAlpha = 1
        for (const x of [-6.6, 6.4]) quad(s, x, x + 0.2, '#eee')
        for (const x of [-0.18, 0.034]) quad(s, x, x + 0.14, '#ffc34b')
        if (Math.floor(s / 3) % 5 === 0) {
          for (const side of [-1, 1]) {
            const [x, y, k] = project(s, side * 8.5)
            ctx.fillStyle = '#182833'
            ctx.fillRect(x - 0.12 * k, y - 1.4 * k, k * 0.24, k * 1.42)
            ctx.fillStyle = '#e9dfd2'
            ctx.fillRect(x - 0.19 * k, y - 1.4 * k, k * 0.38, k * 0.4)
            if (!b.tunnel && !b.bridge) {
              const height = k * (9 + 3 * Math.sin(Math.floor(s / 15)))
              const width = height * (r.opts.track ? 0.45 : 0.65)
              ctx.drawImage(
                picture(r.opts.track ? 'fir' : 'palm'),
                x + side * k * 2 - width / 2,
                y - height,
                width,
                height,
              )
            }
          }
        }
        for (const a of r.actors)
          if ((a === p || !a.time) && a.s >= s && a.s < s + 3) {
            if (a.s >= p.s) {
              const [x, y, k] = project(a.s, a.x)
              rear(ctx, a, x, y, k * 1.25, r.elapsed)
            }
          }
      }
    },
  }
}
