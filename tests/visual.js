import { cars } from '../src/cars.js'
import { images } from '../scripts/assets.js'
// Render deliberate viewpoints in the same WebGL renderer without adding release cheats.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const source = `
  import {renderer} from './src/render.js'
  import {race} from './src/race.js'
  import {cars} from './src/cars.js'
  const gl=renderer(document.querySelector('canvas'))
  window.garage = ([id, angle]) => {
    gl.draw(cars.find(c=>c.id===id),{angle,elev:.04,zoom:1},null,{quality:2},.017)
    return gl.type
  }
  let r
  window.shot=([track,weather,s,id])=>{
    const car=cars.findIndex(c=>c.id===id)
    if(r?.opts.track!==track || r.opts.car!==car)r=race({track,weather,box:0,car,police:true})
    r.opts.weather=weather
    r.player.s=s
    r.player.v=36
    gl.draw(cars[car],{},r,{quality:2,motion:true},.017)
    return gl.type
  }
`
const bundle = await build({
  stdin: { contents: source, resolveDir: process.cwd() },
  write: false,
  bundle: true,
})
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
mkdirSync('test-results', { recursive: true })
try {
  await page.setContent(
    images() + '<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas>',
  )
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const { id } of cars) {
    for (const [view, angle] of [
      ['front', -2.32],
      ['rear', -0.87],
    ]) {
      assert.equal(await page.evaluate((args) => window.garage(args), [id, angle]), 'WebGL 2')
      await page.screenshot({
        path: `test-results/${id}-${view}.png`,
        clip: { x: 0, y: 90, width: 660, height: 360 },
      })
    }
  }
  for (const [label, args] of Object.entries({
    coastline: [0, 0, 150, 'nc'],
    village: [0, 1, 589, 'f40'],
    bridge: [0, 0, 2020, 'f40'],
    tunnel: [0, 3, 1750, 'f40'],
    forest: [1, 0, 212, 'gt2'],
    viaduct: [1, 0, 1880, 'gt2'],
    pass: [1, 4, 1853, 'gt2'],
    rain: [1, 2, 3920, 'gt2'],
    snowfall: [1, 4, 248, 'gt2'],
    finish: [1, 1, 5974, 'gt2'],
  })) {
    assert.equal(await page.evaluate((args) => window.shot(args), args), 'WebGL 2')
    await page.screenshot({ path: 'test-results/' + label + '.png' })
  }
  assert.deepEqual(errors, [])
  console.log('Front and rear garage views for every car and ten WebGL course views captured')
} finally {
  await browser.close()
}
