import * as T from 'three'
import { model } from './model.js'
import { sky, reflections, shadowMap, glowMap, random } from './art.js'
import { landscape } from './world.js'
import { showroom } from './showroom.js'
import { weather } from './tracks.js'
import { clamp, mix } from './cars.js'
import { vec, decal, dispose, solid, mesh, texture } from './mesh.js'
import { fallback } from './software.js'

function course(r) {
  const t = r.track,
    p = r.player,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.13, 3200)
  const { world, update } = landscape(t)
  scene.add(world)
  scene.fog = new T.FogExp2(0xffffff, 0.002)
  // Wrap the landscape around the camera so the horizon stays level through turns.
  const backdrop = mesh(
    scene,
    new T.CylinderGeometry(1000, 1000, 2400, 96, 1, true, Math.PI / 2),
    new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false }),
  )
  backdrop.renderOrder = -1
  const sun = new T.DirectionalLight(0xffffee, 2)
  const ambient = new T.HemisphereLight(0xd9ebff, 0x797889, 1.3)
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
  const glow = glowMap()
  const streak = texture(128, 256, (ctx, w, h) => {
    const rng = random(7)
    for (let y = 0; y < h; y++) {
      ctx.globalAlpha = 0.32 + rng() * 0.68
      ctx.drawImage(glow.image, 0, y / 2, w, 1, rng() * 16 - 8, y, w, 1)
    }
  })
  const fleet = r.actors.map((a) => {
    const m = model(a.c, a === p, a.cop)
    decal(m, shade, 0, 0.024, 0, a.c.width * 1.7, a.c.length * 1.44).rotation.x = -Math.PI / 2
    const reflections = [-1, 1].map((side) => {
      const beam = decal(m, streak, side * a.c.width * 0.33, 0.039, a.c.length * 0.5 + 1, 0.82, 3.8)
      beam.rotation.x = -Math.PI / 2
      beam.material.blending = T.AdditiveBlending
      beam.material.color.set(0xff1910)
      return beam
    })
    scene.add(m)
    return { m, reflections }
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
      new T.SpriteMaterial({ map: glow, color: 0xdce5e8, transparent: true, depthWrite: false }),
    )
    m.visible = false
    scene.add(m)
    return m
  })
  let lastWeather = -1,
    lastMark = -20,
    lastSpray = -20,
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
        backdrop.material.map?.dispose()
        scene.environment?.dispose()
        const alps = r.opts.track === 1
        const panorama = sky(climate, false, alps)
        panorama.wrapS = T.MirroredRepeatWrapping
        panorama.repeat.set(2, alps ? 2.45 : 2)
        panorama.offset.y = alps ? -0.88 : -0.85
        backdrop.material.map = panorama
        scene.environment = reflections(panorama.image)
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
      sun.intensity = [3.3, 3.7, 0.7, 1.1, 1.5][wi] * light
      ambient.intensity = road.tunnel ? 0.4 : [1.05, 0.78, 0.95, 1.45, 1.6][wi]
      scene.environmentIntensity = road.tunnel ? 0.25 : wi === 2 ? 0.8 : 1.18
      sun.target.position.set(...t.point(p.s + 11))
      sun.position.copy(sun.target.position).add(vec(61, wi === 1 ? 24 : 54, -38))
      lights.intensity = road.tunnel ? 395 : wi > 0 ? 130 : 34
      lights.position.set(...t.point(p.s + 2, p.x, 0.82))
      lights.target.position.set(...t.point(p.s + 21, p.x, 0))
      behind.position.set(...t.point(p.s - 2.5, p.x, 0.31))
      behind.intensity = p.spray ? 7 : p.braking ? 2.4 : 0
      behind.color.set(p.spray ? 0x00abff : 0xff1345)
      for (let i = 0; i < fleet.length; i++) {
        const { m, reflections } = fleet[i],
          a = r.actors[i],
          pose = t.get(a.s)
        m.visible = a.s - p.s > -11 && a.s - p.s < 450 && (!a.time || a === p)
        if (!m.visible) continue
        m.position.set(...t.point(a.s, a.x, 0.033))
        m.rotation.set(Math.atan(pose.grade), -pose.yaw - a.yaw, -pose.bank, 'YXZ')
        m.userData.update(a, time)
        for (const beam of reflections) {
          beam.visible = wi === 2 && !pose.tunnel
          beam.material.opacity = a.braking ? 0.95 : 0.45
        }
      }
      const spray = wi === 2 && !road.tunnel && p.v > 7 && p.s - lastSpray > 0.85
      const skid = p.drift > 0.12 && p.s - lastMark > 0.59
      if (skid || spray) {
        for (const sign of [-1, 1]) {
          const x = p.x + sign * p.c.width * 0.4 - p.yaw
          const pos = t.point(p.s - p.c.base * 0.5, x, 0.044)
          if (skid) {
            const m = marks[mark++ % marks.length]
            m.visible = true
            m.position.set(...pos)
            m.rotation.set(-Math.PI / 2 + road.grade, -road.yaw - p.yaw, -road.bank, 'YXZ')
          }
          if (level || (skid && mark % 4 < 2)) {
            const f = haze[particle++ % haze.length]
            f.position.set(...pos)
            f.visible = true
            f.userData.born = time
            f.userData.opacity = skid ? 0.87 : 0.32
          }
        }
        if (skid) lastMark = p.s
        if (spray) lastSpray = p.s
      }
      for (const f of haze)
        if (f.visible) {
          const life = time - f.userData.born
          f.position.y += delta * 1.22
          f.scale.setScalar(1 + life * 3)
          f.material.opacity = f.userData.opacity * (1 - life / 0.83)
          f.visible = life < 0.83
        }
      const speed = clamp(p.v / 86)
      const rate = 1 - Math.exp(-delta * 8)
      followX = mix(followX, p.x, rate)
      drift = mix(drift, p.slip, rate)
      const shake = motion ? p.hit * 0.21 * Math.sin(time * 89) : 0
      const dist = p.c.length * 0.5 + 3.91 + (motion ? speed * 0.32 : 0)
      const height = 1.52 + p.c.height * 0.47 + (motion ? -p.accel * 0.012 : 0)
      camera.position.set(...t.point(p.s - dist, followX - drift * 2 + shake, height + shake))
      backdrop.position.copy(camera.position)
      target.set(...t.point(p.s + 13, p.x + p.side * 0.29, 0.75))
      camera.lookAt(target)
      camera.rotateZ(-road.bank * 0.46 + (motion ? p.roll * 0.42 + shake * 0.26 : 0))
      camera.aspect = w / h
      camera.fov = mix(camera.fov, 56 + (motion ? speed * 11 + (p.spray ? 6 : 0) : 5), rate)
      camera.updateProjectionMatrix()
    },
  }
}
export function renderer(canvas) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!context) return fallback(canvas)
  const gl = new T.WebGLRenderer({ canvas, context })
  gl.shadowMap.type = T.PCFShadowMap
  const garage = showroom()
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
          street.scene.environment.dispose()
          street.scene.traverse((o) => o.shadow?.dispose())
        }
        street = r ? course(r) : null
        run = r
      }
      if (opts.quality === 1 && r && delta > 0) {
        elapsed += delta
        frames++
        if (elapsed > 0.87) {
          scale = clamp(scale + (frames / elapsed < 53 ? -0.075 : frames / elapsed > 58 ? 0.025 : 0), 0.72, 1)
          elapsed = frames = 0
        }
      }
      const level = opts.quality === 1 ? (r && scale < 0.8 ? 0 : 1) : opts.quality
      const pixel =
        Math.min(devicePixelRatio, 3840 / w, 2160 / h) *
        (opts.quality === 0 ? 0.66 : r && opts.quality === 1 ? scale : 1)
      if (canvas.width !== Math.floor(w * pixel) || canvas.height !== Math.floor(h * pixel))
        gl.setSize(w * pixel, h * pixel, false)
      gl.shadowMap.enabled = level > 0
      const active = r ? street : garage
      if (r) street.draw(w, h, level, opts.motion, delta)
      else garage.draw(c, view, w, h, level)
      const samples = r ? [0, 2, 4][level] : level ? 4 : 0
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
