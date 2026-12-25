import * as T from 'three'
import { model } from './model.js'
import { sky, surface, shadowMap } from './art.js'
import { vec, mesh, paint, solid, decal, dispose } from './mesh.js'

export function showroom(env) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.1, 80)
  scene.environment = env
  scene.environmentIntensity = 1.32
  scene.background = sky(null, true)
  const ground = paint(0x414958, 0.41, 0.49)
  ground.map = surface(512, true)
  ground.map.repeat.set(10, 10)
  const deck = mesh(scene, new T.CircleGeometry(10, 128), ground)
  deck.rotation.x = -Math.PI / 2
  deck.receiveShadow = true
  const trim = solid(0xffb13b),
    border = solid(0x737d82)
  for (const [radius, width, mat] of [
    [3.28, 0.019, trim],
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
  scene.add(new T.HemisphereLight(0xeaf4ff, 0x526484, 1.28))
  const sun = new T.DirectionalLight(0xffdea7, 3.42)
  sun.position.set(-2.9, 3, -4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.024
  scene.add(sun)
  const fill = new T.DirectionalLight(0xe4f2ff, 1.35)
  fill.position.set(2, 4, 3)
  scene.add(fill)
  const spot = new T.PointLight(0xffcc91, 48, 14)
  spot.position.set(2, 1.5, -4)
  scene.add(spot)
  const shadow = decal(scene, shadowMap(), 0, 0.014, 0, 3.35, 6.62)
  shadow.rotation.x = -Math.PI / 2
  let car, last
  const target = vec()
  return {
    scene,
    camera,
    draw(c, view, w, h) {
      if (c !== last) {
        if (car) {
          scene.remove(car)
          dispose(car)
        }
        last = c
        car = model(c)
        scene.add(car)
      }
      const { inspect, angle, elev, zoom } = view
      const narrow = w / h < 1.25
      const cx = narrow ? 0.5 : inspect ? 0.325 : 0.343
      const cy = narrow ? 0.685 : 0.49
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
