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
  let r
  window.shot=([track,weather,s,car])=>{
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
  for (const [label, args] of Object.entries({
    coastline: [0, 0, 150, 0],
    village: [0, 1, 589, 1],
    bridge: [0, 0, 2020, 1],
    tunnel: [0, 3, 1750, 1],
    forest: [1, 0, 212, 6],
    viaduct: [1, 0, 1880, 6],
    pass: [1, 4, 1853, 6],
    rain: [1, 2, 3920, 6],
    snowfall: [1, 4, 248, 6],
    finish: [1, 1, 5974, 6],
  })) {
    assert.equal(await page.evaluate((args) => window.shot(args), args), 'WebGL 2')
    await page.screenshot({ path: 'test-results/' + label + '.png' })
  }
  assert.deepEqual(errors, [])
  console.log('Ten WebGL course views captured')
} finally {
  await browser.close()
}
