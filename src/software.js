import { weather } from './tracks.js'
import { sky } from './art.js'

export function swatch(c) {
  return '#' + c.color.toString(16).padStart(6, '0')
}
// Small hand-drawn side elevation shared by the selector and low-spec garage.
export function profile(ctx, c) {
  const color = swatch(c),
    open = c.roof === 'open',
    long = c.roof === 'saloon',
    mid = c.roof === 'wedge' || c.roof === 'mid'
  ctx.save()
  ctx.scale(ctx.canvas.width / 256, ctx.canvas.height / 96)
  ctx.fillStyle = '#08101888'
  ctx.beginPath()
  ctx.ellipse(127, 77, 118, 8, 0, 0, Math.PI * 2)
  ctx.fill()
  const y = long ? 11 : mid ? 26 : 18
  const glass = open ? 'L109 27L98 47L172 47' : 'L99 ' + y + ' Q137 ' + (y - 9) + ' 166 ' + y + ' L205 43'
  const g = ctx.createLinearGradient(0, y, 0, 78)
  ;['#fff', color, color, '#12171e'].forEach((v, i) => g.addColorStop([0, 0.35, 0.68, 1][i], v))
  ctx.fillStyle = g
  ctx.fill(
    new Path2D(
      'M10 72L12 53Q18 44 64 41L' + (mid ? 53 : 67) + ' 41 ' + glass + ' L229 42Q245 45 242 69L215 73H15Z',
    ),
  )
  ctx.fillStyle = '#192632'
  if (!open)
    ctx.fill(new Path2D('M76 41 L104 ' + (y + 3) + ' Q136 ' + (y - 2) + ' 160 ' + (y + 3) + ' L190 42Z'))
  if (!open) ctx.fillRect(123, y + 3, 5, 41 - y)
  if (c.wing > 1) {
    ctx.fillRect(215, 26, 32, 4)
    ctx.fillRect(227, 28, 4, 17)
  }
  ctx.fillStyle = '#fff8df'
  ctx.fill(new Path2D('M14 55 L21 50 L42 49 L31 55Z'))
  ctx.fillStyle = '#f03735'
  ctx.fillRect(221, 47, 19, 6)
  ctx.fillStyle = '#ffffff69'
  ctx.fillRect(71, 53, 111, 1.8)
  for (const x of [53, 200]) {
    for (const [r, col] of [
      [21, '#0c1017'],
      [14, '#c5cbd2'],
      [12, '#1d2632'],
      [4, '#9297a2'],
    ]) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(x, 68, r, 0, 7)
      ctx.fill()
    }
    ctx.save()
    ctx.translate(x, 68)
    for (let i = 0; i < 7; i++) {
      ctx.rotate(6.283 / 7)
      ctx.fillRect(0, 0, 2, 13)
    }
    ctx.restore()
  }
  ctx.restore()
}
function rear(ctx, a, x, y, k, time) {
  const c = a.c,
    col = a.cop ? '#27416a' : swatch(c)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k * c.width * 0.005, k * c.height * 0.0075)
  ctx.rotate(-a.roll)
  function rect(x, y, w, h, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  ctx.fillStyle = '#0c10189c'
  ctx.beginPath()
  ctx.ellipse(0, -4, 114, 14, 0, 0, Math.PI * 2)
  ctx.fill()
  for (const s of [-1, 1]) rect(s * 79 - 15, -41, 30, 41, 6, '#11161e')
  const g = ctx.createLinearGradient(0, -135, 0, -6)
  g.addColorStop(0, col)
  g.addColorStop(0.3, '#ffffff')
  g.addColorStop(0.42, col)
  g.addColorStop(0.74, col)
  g.addColorStop(1, '#101621')
  ctx.fillStyle = g
  ctx.fill(
    new Path2D('M-97 -29 Q-104 -80 -88 -89L-64 -125 Q0 -141 64 -125L88 -89Q104 -80 97 -29L84 -15H-84Z'),
  )
  ctx.fillStyle = '#1a2e42'
  ctx.fill(new Path2D('M-76 -94L-60 -120Q0 -132 60 -120L76 -94Z'))
  rect(-89, -32, 178, 17, 6, '#12161a')
  if (c.wing > 1) {
    for (const d of [-1, 1]) rect(d * 61, -110, 5, 27, 1, '#242832')
    rect(-103, -115, 206, 8, 2, '#191e2a')
  }
  if (a.cop) rect(-53, -138, 106, 11, 3, Math.sin(time * 17) > 0 ? '#0ba4ff' : '#fe2642')
  for (const s of [-1, 1]) {
    const lamp = a.braking ? '#ffada0' : '#fb193d'
    rect(64 * s - 25, -77, 50, 19, 7, '#381420')
    if (['oval', 'round', 'quad'].includes(c.tail)) {
      for (const m of [-1, 1]) rect(64 * s + m * 11 - 7, -75, 15, 15, 8, lamp)
    } else rect(64 * s - 22, -73, 44, c.tail === 'slit' ? 5 : 10, 3, lamp)
    rect(s * 68 - 9, -30, 18, 12, 6, '#a9afb4')
    rect(s * 68 - 7, -28, 14, 9, 5, '#04080e')
    if (a.spray) {
      ctx.fillStyle = '#48e5ff'
      ctx.beginPath()
      ctx.moveTo(s * 68 - 7, -24)
      ctx.lineTo(s * 68 + 7, -24)
      ctx.lineTo(s * 68, 18 + 8 * Math.sin(time * 56))
      ctx.fill()
    }
  }
  rect(-24, -52, 48, 15, 2, '#131927')
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.font = 'bold 10px sans-serif'
  ctx.fillText(a.cop ? 'PATROL' : 'SLOPPY', 0, -41)
  ctx.restore()
}
export function fallback(canvas) {
  const ctx = canvas.getContext('2d')
  let backdrop, last, thumb, course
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
      ctx.drawImage(backdrop, 0, 0, w, h)
      if (!r) {
        if (thumb?.vehicle !== c) {
          thumb = document.createElement('canvas')
          thumb.width = 1280
          thumb.height = 480
          profile(thumb.getContext('2d'), c)
          thumb.vehicle = c
        }
        const size = ((w / h < 1.25 ? 0.82 : 0.55) * w) / view.zoom
        ctx.save()
        ctx.translate(w * (w / h < 1.25 ? 0.5 : 0.34), h * (w / h < 1.25 ? 0.32 : 0.5))
        ctx.scale(view.angle > 0 ? -1 : 1, 1)
        ctx.drawImage(thumb, -size / 2, -size * 0.17, size, size * 0.375)
        ctx.restore()
        return
      }
      const p = r.player,
        t = r.track,
        base = t.get(p.s),
        sn = Math.sin(base.yaw),
        cs = Math.cos(base.yaw)
      function project(s, x) {
        const [xx, yy, zz] = t.point(s, x)
        const z = (xx - base.x) * sn - (zz - base.z) * cs + 7
        const k = (h * 0.86) / Math.max(1, z)
        return [
          w * 0.5 + ((xx - base.x) * cs + (zz - base.z) * sn - p.x) * k,
          h * 0.41 + (base.y - yy + 2.8) * k,
          k,
        ]
      }
      function quad(s, x1, x2, col) {
        ctx.fillStyle = col
        ctx.beginPath()
        for (const [d, x] of [
          [s, x1],
          [s, x2],
          [s + 3, x2],
          [s + 3, x1],
        ]) {
          const [a, b] = project(d, x)
          ctx.lineTo(a, b)
        }
        ctx.fill()
      }
      ctx.fillStyle = index === 4 ? '#e2ebf4' : '#687f52'
      ctx.fillRect(0, h * 0.49, w, h)
      let range = 3
      const far = index === 3 ? 105 : 330
      while (range < far && Math.abs(t.get(p.s + range).yaw - base.yaw) < 1.35) range += 3
      for (let i = range; i >= -6; i -= 3) {
        const s = p.s + i,
          b = t.get(s)
        if (b.tunnel) quad(s, -24, 24, '#18232e')
        if (!r.opts.track && !b.tunnel) quad(s, -125, -9, '#347e9a')
        if (Math.floor(s / 3) % 5 === 0) {
          for (const side of [-1, 1]) {
            const [x, y, k] = project(s, side * 10)
            ctx.fillStyle = '#182833'
            ctx.fillRect(x - 0.12 * k, y - 1.4 * k, k * 0.24, k * 1.42)
            ctx.fillStyle = '#e9dfd2'
            ctx.fillRect(x - 0.19 * k, y - 1.4 * k, k * 0.38, k * 0.4)
            if (!b.tunnel && !b.bridge && (side > 0 || r.opts.track)) {
              ctx.fillStyle = '#244935'
              ctx.beginPath()
              ctx.moveTo(x, y - k * 7)
              ctx.lineTo(x + side * k * 4, y)
              ctx.lineTo(x - side * k * 0.45, y)
              ctx.fill()
            }
          }
        }
        quad(s, -9, 9, index === 2 ? '#344257' : '#434951')
        for (const x of [-6.6, 6.4]) quad(s, x, x + 0.2, '#eee')
        if (Math.floor(s / 4) % 2) quad(s, -0.09, 0.09, '#ffc34b')
        for (const a of r.actors)
          if ((a === p || !a.time) && a.s >= s && a.s < s + 3) {
            if (a.s >= p.s) rear(ctx, a, ...project(a.s, a.x), r.elapsed)
          }
      }
    },
  }
}
