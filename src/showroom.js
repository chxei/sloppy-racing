import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { model } from './model.js'
import { sky, surface, shadowMap, reflections } from './art.js'
import { vec, mesh, paint, solid, decal, dispose } from './mesh.js'

export function showroom() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.1, 80)
  scene.background = sky(null, true)
  scene.environment = reflections(scene.background.image, true)
  scene.environmentIntensity = 1.58
  const ground = paint(0x626878, 0.32, 0.46)
  ground.map = surface(512, true)
  ground.map.repeat.set(12, 12)
  ground.side = T.FrontSide
  ground.transparent = true
  const deck = mesh(scene, new T.CircleGeometry(6.5, 128), ground)
  deck.rotation.x = -Math.PI / 2
  deck.renderOrder = -1
  deck.receiveShadow = true
  const reflection = new Reflector(deck.geometry, { textureWidth: 768, textureHeight: 432, multisample: 0 })
  reflection.rotation.x = -Math.PI / 2
  reflection.position.y = -0.005
  scene.add(reflection)
  const trim = solid(0xffb13b),
    border = solid(0x737d82)
  for (const [radius, width, mat] of [
    [3.28, 0.039, trim],
    [3.43, 0.008, border],
    [3.18, 0.009, border],
    [4.78, 0.008, border],
  ]) {
    const ring = mesh(scene, new T.RingGeometry(radius, radius + width, 160), mat, 0, 0.006)
    ring.rotation.x = -Math.PI / 2
  }
  const stripes = new T.InstancedMesh(new T.BoxGeometry(0.018, 0.005, 0.091), border, 128)
  for (let i = 0; i < 128; i++) {
    const a = (i * Math.PI) / 64
    stripes.setMatrixAt(
      i,
      new T.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * 3.36, 0.008, Math.cos(a) * 3.36),
    )
  }
  scene.add(stripes)
  scene.add(new T.HemisphereLight(0xdbe9ff, 0x4b5166, 0.69))
  const sun = new T.DirectionalLight(0xffc284, 3.28)
  sun.position.set(3.2, 2.4, -4.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.024
  scene.add(sun)
  const fill = new T.DirectionalLight(0xe4f2ff, 1.5)
  fill.position.set(-2, 4, 3)
  scene.add(fill)
  const spot = new T.PointLight(0xffab68, 18, 14)
  spot.position.set(3, 1.1, -1)
  scene.add(spot)
  const shadow = decal(scene, shadowMap(), 0, 0.014, 0, 3.35, 6.62)
  shadow.rotation.x = -Math.PI / 2
  let car, last
  const target = vec()
  return {
    scene,
    camera,
    draw(c, view, w, h, level) {
      reflection.visible = level > 0
      ground.opacity = level ? 0.83 : 1
      if (c !== last) {
        if (car) {
          scene.remove(car)
          dispose(car)
        }
        last = c
        car = model(c)
        scene.add(car)
        shadow.scale.set(c.width / 1.72, c.length / 4, 1)
      }
      const { inspect, angle, elev, zoom } = view
      const narrow = w / h < 1.25
      const cx = narrow ? 0.5 : inspect ? 0.325 : 0.343
      const cy = narrow ? 0.685 : 0.48
      const width = narrow ? 0.77 : inspect ? 0.57 : 0.544
      const distance = ((c.length * 0.98 + c.width * 0.22) / ((0.536 * width * w) / h)) * zoom
      const rise = elev + Math.min(0.12, 1 / distance)
      target.set(0, c.height * 0.45, 0)
      camera.position.set(
        Math.sin(angle) * distance * Math.cos(rise),
        Math.sin(rise) * distance + target.y,
        Math.cos(angle) * distance * Math.cos(rise),
      )
      camera.lookAt(target)
      camera.setViewOffset(w, h, (0.5 - cx) * w, (cy - 0.5) * h, w, h)
      camera.updateProjectionMatrix()
    },
  }
}
