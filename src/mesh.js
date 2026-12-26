import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const vec = (...v) => new T.Vector3(...v)
export const group = () => new T.Group()
export const paint = (color, metalness = 0.1, roughness = 0.5) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
export const solid = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function block(parent, mat, x, y, z, w, h, l) {
  return mesh(parent, new T.BoxGeometry(w, h, l), mat, x, y, z)
}
export function ball(parent, mat, x, y, z, w, h, l) {
  const m = mesh(parent, new T.SphereGeometry(1, 20, 12), mat, x, y, z)
  m.scale.set(w, h, l)
  return m
}
export function line(parent, mat, points, size = 0.009) {
  return mesh(
    parent,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => vec(...p))),
      Math.max(6, points.length * 2),
      size,
      5,
      false,
    ),
    mat,
  )
}
export function grid(w, h, fn) {
  const xyz = [],
    uv = [],
    index = []
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const u = i / w,
        v = j / h
      xyz.push(...fn(u, v))
      uv.push(u, v)
      const a = j * (w + 1) + i
      if (i < w && j < h) index.push(a, a + 1, a + w + 1, a + w + 1, a + 1, a + w + 2)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
// Batch static details once per material, preserving separately animated parts.
export function bake(parent) {
  const bins = new Map()
  for (const child of [...parent.children]) {
    if (!child.isMesh) continue
    child.updateMatrix()
    const g = child.geometry
    g.applyMatrix4(child.matrix)
    if (!bins.has(child.material)) bins.set(child.material, [])
    bins.get(child.material).push(g)
    parent.remove(child)
  }
  for (const [material, geos] of bins) {
    // Preserve shared grid vertices when every geometry in the batch is indexed.
    const batch = geos.every((g) => g.index) ? geos : geos.map((g) => (g.index ? g.toNonIndexed() : g))
    const m = mesh(parent, mergeGeometries(batch), material)
    for (const g of geos) g.dispose()
    m.castShadow = true
    m.receiveShadow = true
  }
}
export function texture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function decal(parent, map, x, y, z, w, h) {
  const m = mesh(
    parent,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  )
  return m
}
export function dispose(root) {
  const items = new Set()
  root.traverse((o) => {
    if (o.geometry) items.add(o.geometry)
    if (o.material) {
      items.add(o.material)
      if (o.material.map) items.add(o.material.map)
      if (o.material.roughnessMap) items.add(o.material.roughnessMap)
      if (o.material.bumpMap) items.add(o.material.bumpMap)
    }
    if (o.isInstancedMesh) items.add(o)
  })
  items.forEach((m) => m.dispose())
}
