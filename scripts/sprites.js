// Bake the same models used on the road for the garage cards and software renderer.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { images } from './assets.js'

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import * as T from 'three'
      import { cars, policeCar } from './src/cars.js'
      import { model } from './src/model.js'
      import { dispose } from './src/mesh.js'
      import { reflections, picture } from './src/art.js'
      const gl = new T.WebGLRenderer({ alpha: true, antialias: true })
      const sheet = document.createElement('canvas')
      const ctx = sheet.getContext('2d')
      sheet.width = 1152
      sheet.height = 288 * (cars.length + 1)
      const scene = new T.Scene()
      scene.environment = reflections(picture('riviera'), true)
      scene.environmentIntensity = 1.4
      const key = new T.DirectionalLight(0xffead6, 2.7)
      key.position.set(-2, 4, 3)
      scene.add(key, new T.HemisphereLight(0xeeeeff, 0x696873, 1.25))
      for (const [i, c] of [...cars, policeCar].entries()) {
        const vehicle = model(c, true, i === cars.length)
        vehicle.traverse((part) => { if (part.isSprite) part.visible = false })
        scene.add(vehicle)
        for (const rear of [false, true]) {
          const w = rear ? 384 : 768, width = rear ? c.width * 1.41 : c.length * 1.12
          gl.setSize(w, 288)
          const h = width * 288 / w
          const camera = new T.OrthographicCamera(-width/2, width/2, h/2, -h/2, 0.1, 50)
          camera.position.set(rear ? 0 : -10, rear ? 2.3 : 1.5, rear ? 10 : 3.5)
          camera.lookAt(0, c.height * (rear ? 0.41 : 0.48), 0)
          gl.render(scene, camera)
          ctx.drawImage(gl.domElement, rear ? 768 : 0, i * 288)
        }
        scene.remove(vehicle)
        dispose(vehicle)
      }
      window.sheet = sheet.toDataURL('image/webp', 0.92)
    `,
  },
  write: false,
  bundle: true,
})
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.setContent(images(['riviera']))
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const data = await page.evaluate(() => window.sheet)
  writeFileSync('assets/cars.webp', Buffer.from(data.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
