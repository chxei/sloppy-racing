import { solid, texture } from './mesh.js'

// The same map is wrapped over both housings, from the inside corner out.
// Cutouts keep each lens outline crisp without making the paint transparent.
export function lens(c, front, detail) {
  const mat = solid(0xffffff)
  mat.alphaTest = 0.45
  const scale = detail ? 1 : 0.5
  mat.map = texture(640 * scale, 240 * scale, (ctx) => {
    ctx.scale(scale, scale)
    const id = c.id
    const hot = '#ff3441',
      red = '#bb0b21',
      ice = '#edf3fa'
    function gradient(...stops) {
      const g = ctx.createLinearGradient(0, 0, 0, 240)
      stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color))
      return g
    }
    function stroke(path, width, color) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke(typeof path === 'string' ? new Path2D(path) : path)
    }
    function housing(path, fill) {
      const p = new Path2D(path)
      ctx.fillStyle = fill
      ctx.fill(p)
      stroke(p, 11, '#101217')
      ctx.clip(p)
      stroke(p, 9, '#2e3036')
    }
    function circle(x, y, r, fill) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      fill.forEach((color, i) => g.addColorStop(i / (fill.length - 1), color))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    function projector(x, y, r) {
      circle(x, y, r, ['#708198', '#12161e', '#313948', '#0d131b', '#b8bec4', '#202736'])
      circle(x, y, r * 0.56, ['#fafcff', '#c6d5e8', '#5481a1', '#161b27'])
      ctx.beginPath()
      ctx.arc(x, y, r * 0.81, -0.3, Math.PI + 0.3)
      ctx.strokeStyle = ice
      ctx.lineWidth = r * 0.089
      ctx.stroke()
    }
    function ribbing(x, y, w, h) {
      ctx.fillStyle = '#ffffff30'
      for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y, 2, h)
    }
    ctx.lineJoin = 'round'
    if (front) {
      const black = gradient('#656978', '#1a2130', '#10151d', '#3f4a59', '#171b24')
      if (id === 'gt2') {
        housing('M320 7 A304 113 0 1 1 319 7 Z', black)
        ctx.scale(2.62, 1)
        projector(122, 120, 84)
        for (const x of [68, 176])
          for (const y of [63, 177]) circle(x, y, 14, [ice, ice, '#696e77', '#101319'])
        return
      }
      if (id === 'f40') {
        housing('M18 14 H618 L627 218 H12 Z', black)
        projector(167, 107, 89)
        ctx.fillStyle = '#db7422'
        ctx.fillRect(285, 23, 340, 181)
        ctx.fillStyle = '#bfced5'
        ctx.fillRect(294, 32, 215, 163)
        ribbing(270, 12, 340, 200)
        return
      }
      const outlines = {
        nc: 'M14 179 Q126 29 452 11 Q650 3 625 95 Q579 225 131 229 Q54 228 14 179Z',
        m5: 'M10 81 Q372 103 613 8 Q620 150 495 191 Q291 239 54 207Z',
        gr: 'M12 147 Q56 38 216 55 L625 6 L477 180 L294 149 L246 219 L79 222Z',
        acr: 'M12 198 Q119 10 375 35 L626 9 L531 102 Q424 218 185 193Z',
        voodoo: 'M11 75 L624 18 L561 182 L186 219Z',
        ct5: 'M10 87 L618 29 L546 217 L77 175Z',
        srt: 'M12 51 Q199 18 578 44 L626 141 L479 210 L38 189Z',
        c63: 'M10 68 Q183 19 281 56 Q462 5 615 16 L560 173 L204 219 L45 176Z',
      }
      housing(outlines[id], black)
      const narrow = id === 'acr' || id === 'gr' || id === 'ct5'
      if (id === 'gr') {
        for (let j = 0; j < 6; j++) projector(148 + j * 62, 132 - j * 7, 32)
      } else {
        projector(177, 135, narrow ? 54 : 76)
        projector(365, 112, narrow ? 58 : 87)
      }
      ctx.fillStyle = '#cc772a'
      ctx.fillRect(526, 33, 91, 128)
      ribbing(490, 12, 130, 175)
      if (id === 'voodoo') for (let j = 0; j < 3; j++) stroke('M' + (420 + j * 47) + ' 57 l-39 117', 19, ice)
      else
        stroke(
          id === 'm5'
            ? 'M17 90 Q374 113 604 18'
            : narrow
              ? 'M55 166 L254 171 L294 130 L480 132 L561 64'
              : 'M71 141 Q102 213 274 186 L436 161 L519 63',
          11,
          ice,
        )
      return
    }
    if (id === 'nc' || id === 'f40') {
      const mazda = id === 'nc'
      if (mazda)
        housing(
          'M9 129 Q14 35 219 21 Q634 -26 629 83 Q619 205 290 227 Q13 243 9 129Z',
          gradient('#51111c', '#9f0718', '#480813', '#7a0d16'),
        )
      for (const s of [-1, 1]) {
        const silver = mazda && s < 0,
          amber = !mazda && s > 0
        ctx.save()
        ctx.translate(mazda ? 291 + s * 126 : 320 + s * 160, mazda ? 119 - s * 11 : 120)
        ctx.scale(mazda ? 1.17 : 1.33, 1)
        const r = mazda ? 83 : 118
        circle(0, 0, r, ['#34030c', red, '#470411', '#170b0c'])
        circle(0, 0, r * 0.88, ['#d20729', '#750310', '#ff3249', '#e40d1a', '#500509'])
        circle(
          0,
          0,
          r * 0.55,
          silver
            ? [ice, '#858796', '#e1e3e5', '#514a54']
            : amber
              ? ['#d87126', '#ff922c', '#81301a']
              : ['#ee1630', '#ab031a', '#56050d'],
        )
        for (let i = 0; i < 56; i++) {
          ctx.rotate(Math.PI / 28)
          ctx.fillStyle = '#ffabb347'
          ctx.fillRect(-1, r * 0.56, 2, r * 0.265)
        }
        ribbing(-42, -28, 85, 56)
        ctx.restore()
      }
      return
    }
    if (id === 'voodoo') {
      for (let i = 0; i < 3; i++) {
        ctx.save()
        ctx.translate(14 + i * 204, 0)
        housing('M6 15 H158 L190 211 L47 227Z', '#690913')
        stroke('M39 32 H130 L157 187 L69 198Z', 25, hot)
        ribbing(16, 35, 169, 166)
        ctx.restore()
      }
      return
    }
    if (id === 'srt') {
      housing('M0 21 H498 Q615 18 620 94 Q625 203 510 210 H0Z', '#280911')
      const loop = 'M-5 45 H516 Q597 42 594 105 Q587 187 500 185 H-4'
      stroke(loop, 34, red)
      stroke(loop, 18, hot)
      ribbing(0, 12, 626, 209)
      return
    }
    if (id === 'ct5') {
      housing('M12 18 H605 L625 216 L491 211 L415 83 L77 65Z', '#50091a')
      stroke('M23 36 L549 37 L567 208', 38, hot)
      ribbing(435, 21, 170, 195)
      return
    }
    const shapes = {
      gt2: 'M8 45 L614 13 Q621 160 517 189 L86 211Z',
      acr: 'M10 97 L412 21 Q600 4 629 58 L552 177 L201 220 L137 144Z',
      gr: 'M12 163 Q81 65 264 48 L626 9 L551 151 L293 180 Q233 226 96 222Z',
      m5: 'M12 79 L342 28 Q525 11 628 82 L579 193 L96 220Z',
      c63: 'M12 39 Q268 9 587 24 L628 171 L361 209 L101 204Z',
    }
    housing(shapes[id], gradient('#400813', '#9d0717', '#260410', '#95091e', '#350415'))
    if (id === 'acr' || id === 'gr') {
      stroke('M41 157 Q152 69 545 54 L493 103 L315 124 L231 173 L87 172', 35, hot)
      stroke('M311 158 L505 134', 14, '#deaaac')
    } else {
      const european = id === 'm5' || id === 'c63'
      stroke('M28 87 L403 57 L598 64', european ? 31 : 22, hot)
      stroke('M59 125 L404 100 L595 106', 19, european ? '#e5d5d5' : '#671121')
      stroke('M74 176 L476 150 L590 132', 30, hot)
      if (!european) stroke('M63 85 L98 173', 23, hot)
    }
    ribbing(15, 10, 602, 212)
  })
  mat.map.anisotropy = 4
  return mat
}
