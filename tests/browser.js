import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync } from 'node:fs'
const local = pathToFileURL('docs/index.html').href
const url = process.argv[2] || local
mkdirSync('test-results', { recursive: true })
async function check(software) {
  const browser = await chromium.launch({
    args: [software ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = [],
      network = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (request) => {
      if (request.url() !== url && !request.url().startsWith('data:')) network.push(request.url())
    })
    if (url === local) await page.context().setOffline(true)
    // Advance the real game's frame callback without sleeping for simulated race time.
    await page.addInitScript(() => {
      let next = [],
        now = 0
      window.requestAnimationFrame = (fn) => next.push(fn)
      window.advance = (frames, ms = 200) => {
        now = Math.max(now, performance.now())
        for (let i = 0; i < frames; i++) {
          now += ms
          const list = next
          next = []
          list.forEach((fn) => fn(now))
        }
      }
      const write = CanvasRenderingContext2D.prototype.fillText
      window.labels = []
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        if (this.canvas.id === 'hud') window.labels.push(String(args[0]))
        return write.call(this, ...args)
      }
      const connect = DynamicsCompressorNode.prototype.connect
      DynamicsCompressorNode.prototype.connect = function (dest) {
        window.analyser = this.context.createAnalyser()
        connect.call(this, window.analyser)
        return connect.call(this, dest)
      }
    })
    const go = async (n = 1) =>
      page.evaluate((n) => {
        window.labels = []
        window.advance(n)
        return window.labels.slice(-40)
      }, n)
    const press = (k) => page.keyboard.press(k)
    const click = (key) => page.locator(`[data-act="${key}"]:visible`).first().click({ timeout: 5000 })
    const snap = async (name) =>
      page.screenshot({ path: `test-results/${software ? 'canvas' : 'webgl'}-${name}.png` })
    await page.goto(url)
    assert(
      await page
        .locator('img[id^=art-]')
        .evaluateAll((art) => art.length > 0 && art.every((img) => img.naturalWidth > 0)),
    )
    assert.deepEqual(
      await page.locator('#art-cars').evaluate((img) => [img.naturalWidth, img.naturalHeight]),
      [1152, 11 * 288],
    )
    await page.evaluate(() => document.fonts.ready)
    await go()
    assert.equal(await page.title(), 'sloppy racing')
    await press('F2')
    await go()
    assert.match(await page.locator('#monitor').textContent(), software ? /Canvas 2D/ : /WebGL 2/)
    await press('F2')
    await go()
    await snap('garage')
    await click('preview')
    await go()
    await page.waitForFunction(
      () => {
        const buf = new Float32Array(2048)
        window.analyser?.getFloatTimeDomainData(buf)
        return buf.some((x) => Math.abs(x) > 0.0001)
      },
      null,
      { polling: 50, timeout: 5000 },
    )
    await press('m')
    await go()
    await press('2')
    await go()
    await press('v')
    await go()
    assert.match(await page.locator('#inspection').innerText(), /F40/)
    await snap('inspect')
    await press('v')
    await click('language')
    await go()
    assert.equal(await page.locator('html').getAttribute('lang'), 'ka')
    await page.evaluate(() =>
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'გ', code: 'KeyG', bubbles: true })),
    )
    assert(await page.locator('dialog').isVisible())
    await press('Escape')
    await go()
    await snap('ka')
    await click('language')
    await press('1')
    await press('ArrowLeft')
    assert.match(await page.locator('#title').textContent(), /2020.*Mustang GT350/s)
    assert.match(await page.locator('#stats').textContent(), /526 hp/)
    assert.equal(await page.locator('#setup .count').textContent(), '10 / 10')
    assert.equal(await page.locator('#setup select').count(), 0)
    await press('ArrowRight')
    assert.match(await page.locator('#title').textContent(), /MX-5/)
    await press('ArrowLeft')
    await press('ArrowLeft')
    await page.selectOption('#box', '1')
    if (software) {
      await page.reload()
      assert.match(await page.locator('#title').textContent(), /CT5-V/)
      assert.equal(await page.locator('#box').inputValue(), '1')
      // Check old roster positions, including the two removed entries.
      for (const [car, title] of [[2, /MX-5/], [3, /Charger/], [11, /2020.*Mustang GT350/s]]) {
        await page.evaluate((car) => {
          const key = 'sloppy-racing/1/settings'
          localStorage[key] = JSON.stringify({ ...JSON.parse(localStorage[key]), car, box: 1 })
        }, car)
        await page.reload()
        assert.match(await page.locator('#title').textContent(), title)
      }
    }
    await press('1')
    if (!software) {
      await click('track')
      await click('manual')
      await click('police')
    }
    await click('start')
    await go()
    await page.keyboard.down('w')
    const labels = await go(26)
    console.log(software ? 'Canvas' : 'WebGL', labels.slice(-6))
    assert(labels.some((v) => /^[MD]1$/.test(v)))
    assert(labels.some((v) => /^\d{4,5} RPM$/.test(v) && parseInt(v) > 1500))
    if (!software) {
      await press('e')
      assert((await go(3)).includes('M2'))
    }
    await page.keyboard.down('Shift')
    await go(2)
    await snap('race')
    if (!software) {
      const width = await page.locator('#render').evaluate((canvas) => canvas.width)
      assert(width >= Math.floor(1280 * 0.72) && width < 1280)
    }
    await page.keyboard.up('Shift')
    await press('g')
    await page.selectOption('#quality', '0')
    await page.locator('dialog [data-act=weather2]').click()
    await go()
    assert.equal(
      await page.locator('#render').evaluate((c) => c.width),
      Math.floor(1280 * (software ? 0.7 : 0.66)),
    )
    await snap('settings')
    await page.selectOption('#quality', '2')
    await go()
    assert.equal(await page.locator('#render').evaluate((c) => c.width), 1280)
    await press('Escape')
    await go()
    assert(!(await page.locator('dialog').isVisible()))
    await snap('rain')
    if (!software) {
      await press('g')
      await page.selectOption('#quality', '1')
      await press('Escape')
      await go()
    }
    await press('p')
    await click('restart')
    await go()
    await press('p')
    await click('garage')
    await go()
    assert.equal(await page.locator('#render').evaluate((canvas) => canvas.width), 1280)
    if (software) {
      await click('weather0')
      await click('start')
      await page.keyboard.up('w')
      await page.keyboard.down('w')
      for (let i = 0; i < 16 && !(await page.locator('dialog').isVisible()); i++) await go(100)
      assert.match(await page.locator('dialog').innerText(), /personal best/i)
      await snap('result')
      const record = await page.evaluate(() =>
        Object.keys(localStorage).find((k) => k.includes('/nc/coast/')),
      )
      assert(record)
      await page.reload()
      await go()
      assert(await page.evaluate((k) => JSON.parse(localStorage[k]).sectors.length === 3, record))
      assert.equal(await page.locator('[data-act=sound]').getAttribute('title'), 'Sound (M)')
    }
    for (const [width, height] of [
      [1920, 1080],
      [2560, 1440],
      [3840, 2160],
    ]) {
      await page.evaluate(() => {
        window.resized = new Promise((resolve) =>
          addEventListener('resize', () => resolve(true), { once: true }),
        )
      })
      await page.setViewportSize({ width, height })
      await page.evaluate(() => window.resized)
      await go()
      assert(await page.locator('#setup').evaluate((el) => el.scrollHeight <= el.clientHeight + 1))
      assert.deepEqual(await page.locator('#render').evaluate((el) => [el.width, el.height]), [width, height])
    }
    if (url === local) {
      assert.deepEqual(network, [])
      // Emulate the static project URL while still denying network access.
      await page.route('https://example.test/sloppy-racing/', (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: readFileSync('docs/index.html'),
        }),
      )
      await page.goto('https://example.test/sloppy-racing/')
      await go()
      await press('Enter')
      await go()
      assert(await page.locator('#hud').isVisible())
    }
    assert.deepEqual(errors, [])
    console.log(software ? 'Canvas 2D' : 'WebGL 2', 'passed', url)
  } finally {
    await browser.close()
  }
}
await check(false)
await check(true)
