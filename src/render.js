import * as T from 'three'
import { model } from './model.js'
import { sky, reflections, shadowMap } from './art.js'
import { landscape } from './world.js'
import { showroom } from './showroom.js'
import { weather } from './tracks.js'
import { clamp, mix } from './cars.js'
import { vec, decal, dispose, solid, mesh } from './mesh.js'
import { fallback } from './software.js'

function course(r, env) {
  const t = r.track,
    p = r.player,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.13, 3200)
  const { world, update } = landscape(t)
  scene.add(world)
  scene.fog = new T.FogExp2(0xffffff, 0.002)
  scene.environment = env
  const sun = new T.DirectionalLight(0xffffee, 2)
  const ambient = new T.HemisphereLight(0xf6fbff, 0x928579, 1.3)
  sun.castShadow = true
  sun.shadow.camera.left = sun.shadow.camera.bottom = -32
  sun.shadow.camera.right = sun.shadow.camera.top = 32
  sun.shadow.camera.far = 185
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.046
  const lights = new T.SpotLight(0xf6f7ff, 125, 62, 0.55, 0.61, 1.2)
  const behind = new T.PointLight(0x00caff, 0, 5)
  scene.add(ambient, sun, sun.target, lights, lights.target, behind)
  const shade = shadowMap()
  const fleet = r.actors.map((a) => {
    const m = model(a.c, a === p, a.cop)
    decal(m, shade, 0, 0.024, 0, a.c.width * 1.7, a.c.length * 1.44).rotation.x = -Math.PI / 2
    scene.add(m)
    return m
  })
  const marks = Array.from({ length: 144 }, () => {
    const mat = solid(0x13151b)
    mat.transparent = true
    mat.opacity = 0.72
    const m = mesh(scene, new T.PlaneGeometry(0.232, 1.2), mat)
    m.visible = false
    return m
  })
  const haze = Array.from({ length: 38 }, () => {
    const m = new T.Sprite(
      new T.SpriteMaterial({ map: shade, color: 0xdce5e8, transparent: true, depthWrite: false }),
    )
    m.visible = false
    scene.add(m)
    return m
  })
  // Use the shadow's alpha as a soft white sprite.
  const smoke = new T.CanvasTexture(document.createElement('canvas'))
  smoke.image.width = smoke.image.height = 128
  const ctx = smoke.image.getContext('2d')
  ctx.drawImage(shade.image, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 128, 128)
  smoke.needsUpdate = true
  haze.forEach((m) => (m.material.map = smoke))
  let lastWeather = -1,
    lastMark = -20,
    mark = 0,
    particle = 0,
    followX = p.x,
    drift = 0
  const target = vec()
  return {
    scene,
    camera,
    draw(w, h, level, motion, delta) {
      const wi = r.opts.weather,
        climate = weather[wi]
      if (wi !== lastWeather) {
        scene.background?.dispose()
        scene.background = sky(climate, false, r.opts.track === 1)
        scene.fog.color.set(climate.fog)
        scene.fog.density = 1.48 / climate.haze
        sun.color.set(climate.sun)
        lastWeather = wi
      }
      update(p.s, level, wi)
      const road = t.get(p.s)
      const shadows = level === 2 ? 2048 : 1024
      if (sun.shadow.mapSize.width !== shadows) {
        sun.shadow.map?.dispose()
        sun.shadow.map = null
        sun.shadow.mapSize.set(shadows, shadows)
      }
      const time = r.elapsed
      const light = road.tunnel ? 0.12 : 1
      sun.intensity = (wi < 2 ? 2.6 : 0.92) * light
      ambient.intensity = road.tunnel ? 0.5 : 1.63
      scene.environmentIntensity = (level === 0 ? 0.38 : level === 1 ? 0.78 : 1.14) * (0.48 + light * 0.52)
      sun.target.position.set(...t.point(p.s + 11))
      sun.position.copy(sun.target.position).add(vec(wi === 1 ? -62 : 45, wi === 1 ? 25 : 73, 27))
      lights.intensity = road.tunnel ? 395 : wi > 0 ? 130 : 34
      lights.position.set(...t.point(p.s + 2, p.x, 0.82))
      lights.target.position.set(...t.point(p.s + 21, p.x, 0))
      behind.position.set(...t.point(p.s - 2.5, p.x, 0.31))
      behind.intensity = p.spray ? 7 : p.braking ? 2.4 : 0
      behind.color.set(p.spray ? 0x00abff : 0xff1345)
      for (let i = 0; i < fleet.length; i++) {
        const m = fleet[i],
          a = r.actors[i],
          pose = t.get(a.s)
        m.visible = a.s - p.s > -11 && a.s - p.s < 450 && (!a.time || a === p)
        if (!m.visible) continue
        m.position.set(...t.point(a.s, a.x, 0.033))
        m.rotation.set(Math.atan(pose.grade), -pose.yaw - a.yaw, -pose.bank, 'YXZ')
        m.userData.update(a, time)
      }
      if (p.drift > 0.12 && p.s - lastMark > 0.59) {
        for (const sign of [-1, 1]) {
          const x = p.x + sign * p.c.width * 0.4 - p.yaw
          const m = marks[mark++ % marks.length]
          m.visible = true
          m.position.set(...t.point(p.s - p.c.base * 0.5, x, 0.044))
          m.rotation.set(-Math.PI / 2 + road.grade, -road.yaw - p.yaw, -road.bank, 'YXZ')
          if (level || mark % 4 < 2) {
            const f = haze[particle++ % haze.length]
            f.position.copy(m.position)
            f.visible = true
            f.userData.born = time
          }
        }
        lastMark = p.s
      }
      for (const f of haze)
        if (f.visible) {
          const life = time - f.userData.born
          f.position.y += delta * 1.22
          f.scale.setScalar(1 + life * 3)
          f.material.opacity = 0.66 * (1 - life / 0.83)
          f.visible = life < 0.83
        }
      const speed = clamp(p.v / 86)
      const rate = 1 - Math.exp(-delta * 8)
      followX = mix(followX, p.x, rate)
      drift = mix(drift, p.slip, rate)
      const shake = motion ? p.hit * 0.21 * Math.sin(time * 89) : 0
      const dist = p.c.length * 0.5 + 4.42 + (motion ? speed * 0.33 : 0)
      const height = 1.92 + p.c.height * 0.47 + (motion ? -p.accel * 0.012 : 0)
      camera.position.set(...t.point(p.s - dist, followX - drift * 2 + shake, height + shake))
      target.set(...t.point(p.s + 13, p.x + p.side * 0.29, 0.75))
      camera.lookAt(target)
      camera.rotateZ(-road.bank * 0.46 + (motion ? p.roll * 0.42 + shake * 0.26 : 0))
      camera.aspect = w / h
      camera.fov = mix(camera.fov, 58 + (motion ? speed * 12 + (p.spray ? 9 : 0) : 5), rate)
      camera.updateProjectionMatrix()
    },
  }
}
export function renderer(canvas) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!context) return fallback(canvas)
  const gl = new T.WebGLRenderer({ canvas, context })
  gl.shadowMap.type = T.PCFShadowMap
  const env = reflections(),
    garage = showroom(env)
  // MSAA on a separate framebuffer allows live switching without replacing the canvas.
  const flat = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = mesh(flat, new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial())
  let target
  let run,
    street,
    scale = 1,
    elapsed = 0,
    frames = 0
  return {
    type: 'WebGL 2',
    draw(c, view, r, opts, delta) {
      const w = innerWidth,
        h = innerHeight
      if (run !== r) {
        if (street) {
          dispose(street.scene)
          street.scene.background.dispose()
          street.scene.traverse((o) => o.shadow?.dispose())
        }
        street = r ? course(r, env) : null
        run = r
      }
      if (opts.quality === 1 && r && delta > 0) {
        elapsed += delta
        frames++
        if (elapsed > 0.87) {
          scale = clamp(scale + (frames / elapsed < 53 ? -0.095 : frames / elapsed > 58 ? 0.025 : 0), 0.55, 1)
          elapsed = frames = 0
        }
      }
      const level = opts.quality === 1 ? (scale < 0.7 ? 0 : 1) : opts.quality
      const pixel =
        Math.min(devicePixelRatio, 3840 / w, 2160 / h) *
        (opts.quality === 0 ? 0.66 : opts.quality === 1 ? scale : 1)
      if (canvas.width !== Math.floor(w * pixel) || canvas.height !== Math.floor(h * pixel))
        gl.setSize(w * pixel, h * pixel, false)
      gl.shadowMap.enabled = level > 0
      const active = r ? street : garage
      if (r) street.draw(w, h, level, opts.motion, delta)
      else garage.draw(c, view, w, h)
      const samples = [0, 2, 4][level]
      if (target && target.samples !== samples) {
        target.dispose()
        target = null
      }
      if (samples) {
        if (!target) {
          target = new T.WebGLRenderTarget(canvas.width, canvas.height, {
            samples,
            colorSpace: T.SRGBColorSpace,
          })
          quad.material.map = target.texture
        }
        target.setSize(canvas.width, canvas.height)
        gl.setRenderTarget(target)
      }
      gl.render(active.scene, active.camera)
      if (samples) {
        gl.setRenderTarget(null)
        gl.render(flat, ortho)
      }
    },
  }
}
