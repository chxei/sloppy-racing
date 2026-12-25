import { corner } from './tracks.js'
import { clamp } from './cars.js'
import { clock } from './ui.js'
import { standings } from './race.js'

const amber = '#ffba34',
  white = '#fff',
  cyan = '#51efff',
  ink = '#08111fe3',
  danger = '#ff5351'
export function instruments(canvas, t) {
  const ctx = canvas.getContext('2d')
  function text(value, x, y, size, color = white, align = 'left', italic = false) {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = (italic ? 'italic 800 ' : '700 ') + size + 'px ' + (size >= 24 ? 'Barlow,Noto' : 'Noto')
    ctx.fillText(value, x, y)
  }
  function box(x, y, w, h) {
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 9)
    ctx.fill()
  }
  function arc(x, y, r, a, b, width, color) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(x, y, r, a, b)
    ctx.stroke()
  }
  return (r, count, o) => {
    const ratio = Math.min(2, devicePixelRatio),
      w = innerWidth,
      h = innerHeight
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    const factor = Math.min(w / 1130, h / 690)
    const W = w / factor,
      H = h / factor
    ctx.setTransform(factor * ratio, 0, 0, factor * ratio, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const a = r.player,
      c = a.c,
      v = a.v * 3.6,
      tm = r.elapsed,
      wi = r.opts.weather
    if (wi > 1 && wi !== 3 && !r.track.get(a.s).tunnel) {
      ctx.strokeStyle = '#e0f1ff70'
      ctx.lineWidth = wi === 2 ? 0.95 : 2.6
      ctx.beginPath()
      for (let i = 0; i < [76, 161, 272][o.quality]; i++) {
        const x = ((Math.sin(i * 371.7) * 0.5 + 0.5) * W + tm * (40 + (i % 11))) % W,
          y = ((i * 17.71) ** 2 + tm * (wi === 2 ? 720 + (i % 281) : 86 + (i % 56))) % H
        ctx.moveTo(x, y)
        ctx.lineTo(x + (wi === 2 ? -4 : 1), y + (wi === 2 ? 7 + (i % 15) : 1 + (i % 3)))
      }
      ctx.stroke()
    }
    if (a.spray && o.motion) {
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.61)
      g.addColorStop(0, '#006eff00')
      g.addColorStop(1, '#048cff99')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = '#c0f4ff88'
      ctx.lineWidth = 1.8
      for (let i = 0; i < 46; i++) {
        const x = (0.36 + 0.14 * ((i * 0.347 + tm * 3) % 1)) * W * (i % 2 ? 1 : -1),
          y = (((i * 0.32) % 1) - 0.5) * H
        ctx.beginPath()
        ctx.moveTo(W / 2 + x, H / 2 + y)
        ctx.lineTo(W / 2 + x * 1.12, H / 2 + y * 1.12)
        ctx.stroke()
      }
    }
    box(27, 25, 204, 86)
    text(t('POSITION', 'პოზიცია'), 44, 51, 13, amber)
    text(standings(r).indexOf(a) + 1, 44, 94, 49, white, 'left', true)
    text('/ 6', 75, 92, 29, '#b6c2cd')
    text(Math.floor(100 * clamp(a.s / r.track.length)) + '%', 214, 55, 24, white, 'right')
    text((Math.max(0, r.track.length - a.s) / 1000).toFixed(2) + t(' km', ' კმ'), 214, 89, 20, white, 'right')
    box(W - 250, 25, 223, 86)
    text(clock(a.time || tm + r.penalty), W - 43, 70, 43, white, 'right', true)
    text(
      t('SECTOR', 'სექტორი') + '  ' + Math.min(a.sectors.length + 1, 3) + ' / 3',
      W - 43,
      97,
      14,
      amber,
      'right',
    )
    if (a.sectors.length && tm + r.penalty - a.sectors.at(-1) < 4) {
      box(W - 250, 116, 223, 36)
      text(clock(a.sectors.at(-1) - (a.sectors.at(-2) || 0)), W - 43, 140, 20, amber, 'right')
    }
    if (o.police) {
      box(27, 117, 204, 37)
      text(
        r.notice
          ? t('CAUGHT  +5 s', 'დაგაკავეს  +5 წმ')
          : r.pursuit
            ? t('PURSUIT', 'დევნა') + '   ' + '◆'.repeat(r.pursuit)
            : t('CLEAR', 'თავისუფალი'),
        43,
        141,
        15,
        r.pursuit ? danger : cyan,
      )
    }
    const turn = corner(r.track, a.s, c.grip * r.grip)
    if (turn && turn.distance < 430) {
      const brake =
        (a.v * a.v - turn.speed * turn.speed) / (17 * r.grip) > turn.distance - 30 && a.v > turn.speed
      const color = brake ? danger : amber
      box(W * 0.5 - 123, 27, 246, 67)
      text(turn.right ? '↱' : '↰', W * 0.5 - 104, 75, 42, color)
      text(Math.round(turn.speed * 3.6) + t(' km/h', ' კმ/სთ'), W * 0.5 - 53, 56, 22)
      text(
        brake ? t('BRAKE', 'დამუხრუჭება') : Math.ceil(turn.distance) + t(' m', ' მ'),
        W * 0.5 - 53,
        82,
        16,
        color,
      )
    }
    // Track-up local map, drawn from the road centerline.
    const mx = 137,
      my = H - 138,
      base = r.track.get(a.s)
    ctx.save()
    ctx.translate(mx, my)
    ctx.fillStyle = '#071525ce'
    ctx.beginPath()
    ctx.arc(0, 0, 99, 0, 7)
    ctx.fill()
    ctx.clip()
    ctx.translate(0, 38)
    ctx.rotate(base.yaw)
    for (const [color, width] of [
      ['#121e27', 12],
      ['#ecf2f7', 5],
    ]) {
      ctx.beginPath()
      ctx.strokeStyle = color
      ctx.lineWidth = width
      for (let s = Math.max(0, a.s - 260); s < Math.min(r.track.length, a.s + 610); s += 4) {
        const b = r.track.get(s)
        ctx.lineTo((b.x - base.x) * 0.35, (b.z - base.z) * 0.35)
      }
      ctx.stroke()
    }
    for (const b of r.actors) {
      const [x, , z] = r.track.point(b.s, b.x)
      ctx.beginPath()
      ctx.fillStyle = b.cop ? danger : cyan
      ctx.arc((x - base.x) * 0.35, (z - base.z) * 0.35, 3.9, 0, 7)
      ctx.fill()
    }
    ctx.rotate(-base.yaw)
    ctx.fillStyle = amber
    ctx.fill(new Path2D('M0 -14L10 9L0 5L-10 9Z'))
    ctx.restore()
    if (a.drift > 0.1) text(t('DRIFT', 'დრიფტი'), W / 2, H - 65, 37, amber, 'center', true)
    const x = W - 168,
      y = H - 166,
      end = c.id === 'nc' ? 12000 : Math.ceil((c.limit + 500) / 1000) * 1000
    const start = 2.38,
      angle = (rpm) => start + (4.66 * rpm) / end
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.arc(x, y, 131, 0, 7)
    ctx.fill()
    const up = a.rpm > c.limit * 0.93 && a.gear < a.box.ratios.length - 1
    arc(x, y, 115, start, angle(end), 10, '#43505d')
    arc(x, y, 115, angle(c.limit), angle(end), 10, danger)
    arc(x, y, 115, start, angle(a.rpm), 10, up ? danger : amber)
    for (let i = 0; i <= end; i += 500) {
      const theta = angle(i)
      arc(x, y, 103, theta - 0.008, theta + 0.008, i % 1000 ? 5 : 10, white)
      if (i % 1000 === 0)
        text(
          i / 1000,
          x + Math.cos(theta) * 89,
          y + Math.sin(theta) * 89 + 5,
          12,
          i >= c.limit ? danger : white,
          'center',
        )
    }
    const th = angle(a.rpm)
    ctx.strokeStyle = white
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(th) * 65, y + Math.sin(th) * 65)
    ctx.lineTo(x + Math.cos(th) * 121, y + Math.sin(th) * 121)
    ctx.stroke()
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = a.rpm >= c.limit - 1000 + i * 145 ? (i >= 5 ? danger : amber) : '#475561'
      ctx.fillRect(x - 40 + i * 12, y - 63, 9, 5)
    }
    text(Math.round(v), x, y + 9, 74, white, 'center', true)
    text(t('KM/H', 'კმ/სთ'), x, y + 30, 13, '#cedce5', 'center')
    text(Math.round(a.rpm) + ' RPM', x, y + 53, 14, up ? danger : white, 'center')
    text((o.manual ? 'M' : 'D') + (a.gear + 1), x, y + 95, a.shiftTime ? 45 : 37, amber, 'center', true)
    if (up) text(t('SHIFT ↑', 'გადართე ↑'), x, y - 147, 24, amber, 'center', true)
    if (o.nitro) {
      arc(x, y, 126, 1.01, 2.13, 7, '#263d4c')
      arc(x, y, 126, 1.01, 1.01 + 1.12 * a.nitro, 7, cyan)
      text(t('NITRO', 'ნიტრო'), x, y + 112, 10, cyan, 'center')
    }
    if (count > -0.69) {
      ctx.save()
      ctx.shadowColor = '#081323'
      ctx.shadowBlur = 18
      text(count > 0 ? Math.ceil(count) : t('GO!', 'წინ!'), W / 2, H * 0.39, 118, amber, 'center', true)
      ctx.restore()
    }
  }
}
