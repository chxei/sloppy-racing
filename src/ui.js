import { garage, cars } from './cars.js'
import { benchmark } from './physics.js'
import { weather, tracks } from './tracks.js'
import { profile } from './software.js'
import { sky } from './art.js'
import { standings } from './race.js'
const [miataZero, miataTop] = benchmark(cars[0])
export const $ = (id) => document.getElementById(id)
export function clock(seconds) {
  const ms = Math.round(seconds * 1000)
  return (
    Math.floor(ms / 60000) +
    ':' +
    String(Math.floor(ms / 1000) % 60).padStart(2, '0') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  )
}
const paths = {
  sound: 'M3 9v6h4l5 4V5L7 9H3M16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9v6h4l5 4V5L7 9H3M16 9l6 6m0-6-6 6',
  globe: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  help: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3v.2',
  settings:
    'M3 6h3m4 0h11M3 12h10m4 0h4M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-5 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  inspect: 'M2 12 12 6l10 6-10 6zM12 6V2m0 16v4M2 8V5h3m14 0h3v3M2 16v3h3m14 0h3v-3',
  preview: 'M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4',
  clear:
    'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  sunset: 'M3 16h18M6 16a6 6 0 0 1 12 0M12 4v2M3 8l2 2m14 0 2-2M5 20h14',
  rain: 'M5 15C0 15 1 8 6 8 8 0 19 3 18 9c6 0 5 6 1 6M8 14l-2 5m7-5-3 8m8-8-2 5',
  fog: 'M3 6h12m4 0h2M2 10h5m4 0h10M4 14h12m4 0h1M2 18h7m4 0h7',
  snow: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m15 8-4 2 1 4M3 13l4 2-1 4m15-8-4-2 1-4',
  nitro: 'M12 6 4 14a4 4 0 0 0 6 6l8-8-1-4zM14 5l3-3 5 5-3 3M8 10l6 6',
  police: 'M3 19h18v3H3zM5 19l1-8a6 6 0 0 1 12 0l1 8M12 1v1M2 4l2 2m18-2-2 2M9 14v-2',
  start: 'M5 22V3m0 1 5-1 5 2 6-1v11l-6 1-5-2-5 1m5-12v11m5 2V5M5 9l5-1 5 2 6-1',
  next: 'M9 5l7 7-7 7',
  prev: 'M15 5l-7 7 7 7',
  close: 'M5 5l14 14M5 19 19 5',
}
const icon = (id) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`
const button = (action, title, content = icon(action), extra = '') =>
  `<button data-act="${action}" title="${title}" aria-label="${title}" ${extra}>${content}</button>`
const pad = (n) => String(n).padStart(2, '0')
const options = (id, title, items, n) =>
  `<select id="${id}" aria-label="${title}">${items.map((v, i) => `<option value="${i}" ${n === i ? 'selected' : ''}>${v}</option>`).join('')}</select>`
const art = []
function trackArt(i) {
  const canvas = $('trackArt'),
    ctx = canvas.getContext('2d'),
    track = tracks[i]
  art[i] ??= sky(weather[i ? 0 : 1], !i, !!i).image
  ctx.drawImage(art[i], 0, i ? 65 : 140, art[i].width, 560, 0, 0, 800, 240)
  ctx.save()
  ctx.translate(665, 120)
  const end = track.get(track.length),
    angle = Math.atan2(-end.z, end.x)
  ctx.rotate(angle - 0.85)
  const scale = 0.053
  ctx.lineJoin = 'round'
  ctx.beginPath()
  for (const p of track.samples)
    if (p.s >= 0 && p.s <= track.length) ctx.lineTo((p.x - end.x * 0.5) * scale, (p.z - end.z * 0.5) * scale)
  ctx.lineWidth = 13
  ctx.strokeStyle = '#0b192a'
  ctx.stroke()
  ctx.lineWidth = 6
  ctx.strokeStyle = 'white'
  ctx.stroke()
  for (const dir of [-1, 1]) {
    ctx.fillStyle = dir < 0 ? '#ffb027' : '#fff'
    ctx.beginPath()
    ctx.arc(dir * end.x * scale * 0.5, dir * end.z * scale * 0.5, 9, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
export function interfaceFor(o) {
  const t = (en, ka) => (o.ka ? ka : en)
  const climate = () =>
    t(['Clear', 'Sunset', 'Rain', 'Fog', 'Snow'], ['მზიანი', 'მზის ჩასვლა', 'წვიმა', 'ნისლი', 'თოვლი'])
  const names = () =>
    t(['Coastal Highway', 'Alpine Mountain Pass'], ['სანაპირო გზატკეცილი', 'ალპური უღელტეხილი'])
  const toggle = (key, title) =>
    `<button class="toggle" role="switch" aria-checked="${!!o[key]}" data-act="${key}">${paths[key] ? icon(key) : ''}${title}<i class="switch"></i></button>`
  function climateRow() {
    return `<div><div class="row"><span class="small">${t('Weather', 'ამინდი')}</span><b>${climate()[o.weather]}</b></div>
      <div class="weather">${weather.map((v, i) => button('weather' + i, climate()[i], icon(v.id), `aria-pressed="${i === o.weather}"`)).join('')}</div></div>`
  }
  function garageUI(inspect) {
    document.documentElement.lang = o.ka ? 'ka' : 'en'
    const c = cars[o.car],
      b = c.boxes[o.box],
      n = Math.min(10, o.car)
    const power =
      c.id === 'nc'
        ? '400 WHP'
        : c.roof === 'pony'
          ? o.car === 10
            ? '526 hp'
            : '810 hp'
          : Math.round(c.ps) + ' PS'
    const speed = (c.top || miataTop) + ' ' + t('km/h', 'კმ/სთ')
    const zero = (c.id === 'nc' ? miataZero.toFixed(1) : c.zero) + ' ' + t('s', 'წმ')
    const volume = t('Sound', 'ხმა')
    $('tools').innerHTML =
      button('language', t('ქართული', 'English'), icon('globe') + (o.ka ? 'EN' : 'ქა')) +
      button('sound', volume + ' (M)', icon(o.sound ? 'sound' : 'mute')) +
      button('full', t('Fullscreen', 'სრული ეკრანი') + ' (F)') +
      button('help', t('Controls', 'მართვა') + ' (H)') +
      button('settings', t('Settings', 'პარამეტრები') + ' (G)')
    $('garage').hidden = inspect
    $('inspection').hidden = !inspect
    const buttons = `<div class="meta">${button('inspect', inspect ? t('Back', 'უკან') : t('Inspect', 'დათვალიერება'), icon('inspect') + (inspect ? t('Back', 'უკან') : t('Inspect', 'დათვალიერება')) + ' <kbd>V</kbd>')}
      ${button('preview', t('Engine sound', 'ძრავის ხმა'), icon('preview') + t('Rev engine', 'ძრავის ხმა'))}</div>`
    const engineFamily = [
      'K-series',
      'Tipo F120',
      'F136',
      'HEMI',
      'M156',
      'S85',
      'MDH.NA',
      'Viper',
      'B58',
      'LT4',
      'Voodoo',
      'Coyote',
    ][o.car]
    const induction = {
      NA: t('Naturally aspirated', 'ატმოსფერული'),
      TT: t('Twin turbo', 'ორი ტურბო'),
      T: t('Turbo', 'ტურბო'),
      SC: t('Supercharged', 'მექანიკური კომპრესორი'),
    }
    const engine = `${c.litres.toFixed(1)}L ${c.layout} · ${c.induction}`
    if (inspect) {
      const spec = [
        [t('Year', 'წელი'), c.year],
        [t('Engine', 'ძრავა'), engineFamily + ' · ' + engine.split(' · ')[0]],
        [t('Induction', 'შევსება'), induction[c.induction]],
        [t('Power', 'სიმძლავრე'), power],
        [t('Torque', 'მომენტი'), c.nm + ' Nm'],
        [t('Gearbox', 'კოლოფი'), b.label + ' · ' + c.drive],
        [t('Weight', 'წონა'), c.mass + ' ' + t('kg', 'კგ')],
        [
          t('Power / tonne', 'სიმძლავრე / ტ'),
          ((c.ps * 1000) / c.mass).toFixed(1) + (o.car ? ' PS/t' : ' PS/t*'),
        ],
        [t('Redline', 'ზღვარი'), c.limit + ' RPM'],
        ['0–100', zero],
        [t('Top speed', 'სიჩქარე'), speed],
      ]
      $('inspection').innerHTML =
        buttons +
        `<div class="panel"><div class="label">${c.make}</div><h2>${c.name}</h2>
        <dl>${spec.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        ${[t('Handling', 'მართვადობა'), t('Braking', 'დამუხრუჭება'), t('Traction', 'მოჭიდება')]
          .map((k, i) => {
            const pct = Math.round([c.turn / 1.2, c.brake / 1.3, c.grip / 1.34][i] * 100)
            return `<div><div class="row small">${k}<b>${pct}</b></div><meter value="${pct}" max="100"></meter></div>`
          })
          .join('')}
        <p>${t('Drag or use arrows to rotate · Scroll or + / − to zoom', 'მოატრიალეთ მაუსით ან ისრებით · მასშტაბი + / −')}</p>
        ${o.car === 0 ? `<small>${t('* Wheel power · Estimated build', '* სიმძლავრე ბორბლებზე · მიახლოებითი მონაცემები')}</small>` : ''}</div>`
      return
    }
    $('title').innerHTML = `<div class="label">${c.make} <span>/ &nbsp;${c.year}</span></div>
      <h1 class="${c.name.length > 16 ? 'long' : ''}">${c.name.replace('K-Swap', '<em>K-Swap</em>')}</h1>${buttons}`
    const stats = [
      [t('Power', 'სიმძლავრე'), power],
      [t('0–100 km/h', '0–100 კმ/სთ'), zero],
      [t('Top speed', 'სიჩქარე'), speed],
      [t('Engine', 'ძრავა'), engine],
    ]
    $('stats').innerHTML = stats
      .map(
        ([label, v]) =>
          `<div><small>${label}</small><p class="metric">${v.replace(' ', ' <span>')}</span></p></div>`,
      )
      .join('')
    const count = innerWidth <= 600 ? 3 : 5
    const first = Math.max(0, Math.min(n - Math.floor(count / 2), garage.length - count))
    $('rail').innerHTML =
      button('prev', t('Previous car', 'წინა მანქანა'), icon('prev'), 'class="arrow"') +
      garage
        .slice(first, first + count)
        .map((car, i) =>
          button(
            'car' + (i + first),
            car.make + ' ' + car.name,
            `<small>${pad(i + first + 1)}</small><canvas width="376" height="141"></canvas><div>${car.name.replace(' K-Swap', '').replace(' Black Series', '').replace(' 991.2', '')}</div>`,
            `class="card" aria-pressed="${i + first === n}"`,
          ),
        )
        .join('') +
      button('next', t('Next car', 'შემდეგი მანქანა'), icon('next'), 'class="arrow"')
    document
      .querySelectorAll('.card canvas')
      .forEach((cv, i) => profile(cv.getContext('2d'), garage[first + i]))
    const trans = t('Transmission', 'გადაცემათა კოლოფი')
    const track = tracks[o.track]
    $('setup').innerHTML =
      `<div class="row"><h2>${t('Race setup', 'რბოლის პარამეტრები')}</h2><div class="count"><strong>${pad(n + 1)}</strong> / 11</div></div>
      <button class="track" data-act="track"><canvas id="trackArt" width="800" height="240"></canvas><div>
      <small>${t('Track', 'ტრასა')} &nbsp; 0${o.track + 1} / 02</small><h3>${names()[o.track]}</h3>
      <small>${(track.length / 1000).toFixed(1)} ${t('km', 'კმ')} &nbsp; · &nbsp; ${track.turns.length} ${t('turns', 'მოსახვევი')}</small></div>${icon('next')}</button>
      ${climateRow()}
      <div class="divider"><div class="row"><span class="small">${trans}</span><div class="pair">
      ${n === 10 ? options('variant', 'GT350', ['2020', '2026'], o.car - 10) : ''}
      ${
        c.boxes.length > 1
          ? options(
              'box',
              trans,
              c.boxes.map((v) => v.label),
              o.box,
            )
          : `<b>${b.label}</b>`
      }</div></div>
      <div class="tabs"><button data-act="auto" aria-pressed="${!o.manual}">${t('Automatic', 'ავტომატური')}</button>
      <button data-act="manual" aria-pressed="${o.manual}">${t('Manual', 'მექანიკური')}</button></div></div>
      <div class="divider">${toggle('nitro', t('Nitro', 'ნიტრო'))}${toggle('police', t('Police pursuit', 'პოლიციის დევნა'))}</div>
      <button class="cta" data-act="start">${icon('start')}${t('Start race', 'დაწყება')}<kbd>↵</kbd></button>`
    trackArt(o.track)
  }
  function modal(type, r, previous) {
    const dialog = $('modal')
    const title = {
      help: t('Controls', 'მართვა'),
      settings: t('Settings', 'პარამეტრები'),
      pause: t('Paused', 'პაუზა'),
      result: t('Race results', 'შედეგები'),
    }[type]
    let body = `<div class="row"><h2>${title}</h2>${type === 'result' ? '' : button('close', t('Close', 'დახურვა'))}</div>`
    if (type === 'settings') {
      const quality = t('Graphics', 'გრაფიკა')
      body += `<div class="row">${quality}${options('quality', quality, t(['Performance', 'Automatic', 'Quality'], ['სწრაფი', 'ავტომატური', 'მაღალი']), o.quality)}</div>
        ${climateRow()}${toggle('motion', t('Camera effects', 'კამერის ეფექტები'))}${toggle('sound', t('Sound', 'ხმა'))}
        <label class="row">${t('Volume', 'ხმის სიმაღლე')}<input id="volume" type="range" min="0" max="100" value="${o.volume}"></label>
        ${toggle('monitor', t('FPS and resolution', 'FPS და გარჩევადობა'))}
        <div class="row">${button('language', t('ქართული', 'English'), icon('globe') + (o.ka ? 'English' : 'ქართული'))}${button('full', t('Fullscreen', 'სრული ეკრანი'), icon('full') + t('Fullscreen', 'სრული ეკრანი'))}</div>`
    }
    if (type === 'help') {
      const keys = [
        ['W / ↑', t('Accelerate', 'აჩქარება')],
        [
          'S / ↓',
          t('Brake · Tap while turning to drift', 'დამუხრუჭება · მოკლე დაჭერა მოსახვევში სრიალისთვის'),
        ],
        [
          'A D / ← →',
          t('Steer · Countersteer to recover', 'მოხვევა · სრიალისას საპირისპირო მხარეს მოუხვიეთ'),
        ],
        ['Space', t('Handbrake', 'ხელის მუხრუჭი')],
        ['E / Q', t('Shift up / down', 'მაღალი / დაბალი გადაცემა')],
        ['Shift', t('Nitro', 'ნიტრო')],
        ['Esc / P', t('Pause or resume', 'პაუზა ან გაგრძელება')],
        ['G', t('Graphics and weather', 'გრაფიკა და ამინდი')],
        ['F / F2', t('Fullscreen / monitor', 'სრული ეკრანი / FPS')],
        ['M', t('Sound', 'ხმა')],
        ['V', t('Inspect car in garage', 'მანქანის დათვალიერება')],
        ['H', t('Help', 'დახმარება')],
        ['1–6 / ← →', t('Select car', 'მანქანის არჩევა')],
        ['Enter', t('Start race', 'დაწყება')],
      ]
      body += `<dl>${keys.map(([key, label]) => `<dt>${key}</dt><dd>${label}</dd>`).join('')}</dl>`
    }
    if (type === 'result') {
      const a = r.player
      const best = previous ? clock(previous.time) : '—'
      const splits = a.sectors.map((s, i) => s - (a.sectors[i - 1] || 0))
      body += `<div class="row"><h2 class="gold">${clock(a.time)}</h2> ${!previous || a.time < previous.time ? t('New personal best', 'ახალი რეკორდი') : t('Previous best', 'წინა რეკორდი')} · ${best}</div>
        <p>${t('Sectors', 'სექტორები')} &nbsp; ${splits.map(clock).join(' &nbsp; / &nbsp; ')}</p>
        <div class="stack">${standings(r)
          .map(
            (b, i) =>
              `<div class="row ${b === a ? 'gold' : ''}"><span>${i + 1} &nbsp; ${b.c.name} ${b === a ? t('(You)', '(თქვენ)') : ''}</span>${clock(b.time)}</div>`,
          )
          .join('')}</div>`
    }
    if (type === 'pause' || type === 'result')
      body += `<div class="stack">${type === 'pause' ? button('close', t('Resume', 'გაგრძელება'), t('Resume', 'გაგრძელება'), 'class="cta"') + button('settings', t('Settings', 'პარამეტრები'), t('Settings', 'პარამეტრები')) : ''}
        ${button('restart', t('Restart race', 'თავიდან დაწყება'), t('Restart race', 'თავიდან დაწყება'))}
        ${button('garage', t('Return to garage', 'ავტოფარეხში დაბრუნება'), t('Return to garage', 'ავტოფარეხში დაბრუნება'))}</div>`
    dialog.innerHTML = body
    if (!dialog.open) dialog.showModal()
  }
  return { t, garageUI, modal }
}
