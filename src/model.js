import { glowMap } from './art.js'
import * as T from 'three'
import { group, paint, solid, mesh, block, ball, texture, bake } from './mesh.js'
import { wheel } from './wheel.js'
import { bodywork } from './body.js'
import { cabin } from './cabin.js'
import { fascia } from './fascia.js'

function honeycomb() {
  const mat = paint(0xffffff, 0.16, 0.63)
  mat.map = texture(384, 192, (ctx, w, h) => {
    ctx.fillStyle = '#06080b'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#343942'
    ctx.lineWidth = 1.9
    for (let i = 0; i <= 24; i++)
      for (let j = -1; j <= 12; j++) {
        ctx.beginPath()
        for (let k = 0; k <= 6; k++) {
          const a = (k * Math.PI) / 3
          ctx.lineTo(i * 16 + 10.66 * Math.cos(a), (j + 0.5 * (i % 2)) * 16 + 9.2 * Math.sin(a))
        }
        ctx.stroke()
      }
  })
  mat.map.wrapS = mat.map.wrapT = T.RepeatWrapping
  mat.map.anisotropy = 4
  return mat
}

export function model(c, detail = true, cop = false) {
  const car = group(),
    body = group()
  const w = c.width / 2,
    h = c.height,
    front = -c.base / 2,
    rear = c.base / 2,
    r = c.radius
  car.add(body)
  const red = solid(0xfa2337),
    white = solid(0xfff7e6)
  const dark = paint(0x151823, 0.27, 0.42)
  const materials = {
    shell: paint(cop ? 0x132134 : c.color, 0.32, 0.34),
    rubber: paint(0x0b0d11, 0, 0.72),
    glass: paint(0x132134, 0.28, 0.18),
    trim: paint(0xb2bbc4, 0.69, 0.31),
    crimson: paint(0xba1820, 0.23, 0.39),
    ivory: paint(0xf0efeb, 0.23, 0.39),
    stitch: paint(0x923322, 0, 0.8),
    grille: honeycomb(),
    dark,
    red,
    white,
  }
  const shape = bodywork(body, c, detail, materials)
  cabin(body, c, detail, shape, materials)
  const { tips, lampY, rearLens } = fascia(body, c, detail, cop, shape, materials)
  if (cop) block(body, dark, 0, h + 0.053, 0, 1, 0.087, 0.19)
  bake(body)
  const open = c.roof === 'open'
  const l = c.length / 2
  if (open) {
    const helmet = ball(body, dark, -0.347, 1.077, 0.287, 0.146, 0.162, 0.162)
    helmet.visible = false
    car.userData.driver = helmet
  }
  const wheels = []
  const master = wheel(c, detail)
  const caliper = paint(c.id === 'gt2' ? 0xffbd15 : 0xe3120b, 0.23, 0.26)
  for (const z of [front, rear])
    for (const s of [-1, 1]) {
      const knuckle = group(),
        tire = master.clone()
      knuckle.position.set(s * (w - 0.136), r, z)
      // Face both hubs outward and keep the sidewall lettering readable.
      tire.scale.set(s, 1, -s)
      if (detail) ball(knuckle, caliper, s * 0.068, 0, r * 0.51, 0.021, r * 0.26, r * 0.115)
      knuckle.add(tire)
      car.add(knuckle)
      wheels.push({ knuckle, tire })
    }
  const halo = glowMap()
  const brake = new T.SpriteMaterial({
    map: halo,
    color: 0xff1505,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const s of [-1, 1]) {
    const lamp = new T.Sprite(brake)
    lamp.position.set(s * w * 0.61, lampY, l + 0.08)
    lamp.scale.set(0.87, 0.5, 1)
    body.add(lamp)
  }
  const flame = new T.SpriteMaterial({
    map: halo,
    color: 0x26aaff,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const jets = tips.map(([x, y, z]) => {
    const m = mesh(body, new T.ConeGeometry(0.061, 0.54, 12), solid(0x53deff), x, y, z + (c.pipes ? 0.28 : 0))
    if (!c.pipes) m.rotation.z = (-Math.sign(x) * Math.PI) / 2
    else m.rotation.x = Math.PI / 2
    m.visible = false
    m.material.transparent = true
    m.material.opacity = 0.54
    m.material.blending = T.AdditiveBlending
    m.material.depthWrite = false
    const plume = new T.Sprite(flame)
    plume.scale.set(0.58, 0.9, 1)
    m.add(plume)
    mesh(m, new T.ConeGeometry(0.038, 0.38, 12), white, 0, -0.083)
    return m
  })
  const flash = cop
    ? [
        block(body, solid(0x087dff), -0.264, h + 0.13, 0, 0.45, 0.078, 0.162),
        block(body, red, 0.264, h + 0.13, 0, 0.45, 0.078, 0.162),
      ]
    : []
  car.userData.update = (a, time) => {
    if (open) car.userData.driver.visible = true
    wheels.forEach(({ knuckle, tire }, i) => {
      if (i < 2) knuckle.rotation.y = -a.steer * 0.29
      tire.rotation.x = -a.wheel
    })
    body.rotation.z = a.roll
    body.rotation.x = a.accel * 0.0025
    body.position.y = Math.sin(a.s * 1.81) * Math.min(0.006, a.v * 0.00015)
    brake.opacity = a.braking ? 0.94 : 0.31
    rearLens.color.setScalar(a.braking ? 1.65 : 1)
    red.color.set(a.braking ? 0xff6574 : 0xff1028)
    jets.forEach((m) => {
      m.visible = !!a.spray
      m.scale.y = 0.88 + 0.26 * Math.sin(time * 71)
    })
    flash.forEach((m, i) => (m.visible = Math.floor(time * 9) % 2 === i))
  }
  return car
}
