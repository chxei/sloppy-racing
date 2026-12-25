// SI units throughout, except RPM, metric PS and the catalog's km/h figures.
// Nominal peak power sets the high-RPM end of the torque curve.
function box(type, final, ...ratios) {
  const seconds = { MT: 0.39, AT: 0.29, SMG: 0.18, MCT: 0.14, PDK: 0.08 }[type]
  return { type, final, ratios, seconds, label: ratios.length + ' ' + type }
}
const mt = (...r) => box('MT', ...r),
  at = (...r) => box('AT', ...r)
const ten = (final) => at(final, 4.7, 2.99, 2.15, 1.77, 1.52, 1.28, 1, 0.85, 0.69, 0.64)

function spec(id, make, name, year, color, engine, performance, dimensions, handling, boxes, style) {
  const [litres, layout, induction, ps, nm, peak, rated, limit, idle, lag, tone] = engine
  const [zero, top, drag] = performance
  const [mass, base, length, width, height, radius] = dimensions
  const [turn, brake, grip, launch] = handling
  const [roof, tail, wing, pipes] = style
  return {
    id,
    make,
    name,
    year,
    color,
    litres,
    layout,
    induction,
    ps,
    nm,
    peak,
    rated,
    limit,
    idle,
    lag,
    tone,
    zero,
    top,
    drag,
    mass,
    base,
    length,
    width,
    height,
    radius,
    turn,
    brake,
    grip,
    launch,
    boxes,
    roof,
    tail,
    wing,
    pipes,
    cylinders: parseInt(layout.slice(1)),
    drive: 'RWD',
    inertia: litres * 0.025 + mass / 22000,
    curve: [
      [idle, nm * (induction.includes('T') ? 0.52 : 0.64)],
      [peak * 0.72, nm * 0.92],
      [peak, nm],
      [rated, (ps * 7023) / rated],
      [limit + 1, ((ps * 7023) / rated) * 0.91],
    ],
  }
}
export const cars = [
  // The K-swap power curve is measured at the wheels. No additional driveline loss.
  spec(
    'nc',
    'Mazda',
    'MX-5 NC3 K-Swap',
    2014,
    0xd32921,
    [2.4, 'I4', 'NA', 405.55, 312, 8100, 10300, 11000, 1250, 0, 0.96],
    [3.9, 0, 0.66],
    [1090, 2.33, 4, 1.72, 1.24, 0.308],
    [1.19, 1.04, 1.06, 0.77],
    [mt(4.1, 3.815, 2.26, 1.64, 1.177, 1, 0.832)],
    ['open', 'oval', 0, 2],
  ),
  spec(
    'f40',
    'Ferrari',
    'F40',
    1990,
    0xe42a18,
    [2.9, 'V8', 'TT', 478, 577, 4000, 7000, 7750, 1000, 0.78, 0.68],
    [4.1, 324, 0.65],
    [1254, 2.45, 4.36, 1.97, 1.125, 0.334],
    [1.07, 1.05, 1.02, 0.68],
    [mt(2.9, 2.769, 1.722, 1.227, 0.96, 0.767)],
    ['wedge', 'quad', 2, 3],
  ),
  spec(
    'srt',
    'Dodge',
    'Charger SRT8',
    2013,
    0x4065c2,
    [6.4, 'V8', 'NA', 477, 637, 4300, 6000, 6400, 680, 0, 0.26],
    [5.1, 280, 0.77],
    [1980, 3.05, 5.08, 1.91, 1.48, 0.364],
    [0.84, 0.96, 0.96, 0.61],
    [at(3.06, 3.59, 2.19, 1.41, 1, 0.83)],
    ['saloon', 'loop', 1, 2],
  ),
  spec(
    'c63',
    'Mercedes-Benz',
    'C63 AMG Black Series',
    2012,
    0xd8dde4,
    [6.2, 'V8', 'NA', 517, 620, 5000, 6800, 7200, 750, 0, 0.42],
    [4.2, 300, 0.75],
    [1710, 2.765, 4.7, 1.87, 1.39, 0.332],
    [1.01, 1.11, 1.09, 0.66],
    [box('MCT', 2.85, 4.38, 2.86, 1.92, 1.37, 1, 0.82, 0.73)],
    ['coupe', 'bars', 1, 4],
  ),
  spec(
    'm5',
    'BMW',
    'M5 E60',
    2008,
    0x365780,
    [5, 'V10', 'NA', 507, 520, 6100, 7750, 8250, 850, 0, 0.85],
    [4.7, 250, 0.68],
    [1830, 2.89, 4.86, 1.85, 1.47, 0.339],
    [0.93, 1.04, 1, 0.62],
    [
      box('SMG', 3.62, 3.985, 2.652, 1.806, 1.392, 1.159, 1, 0.833),
      mt(3.62, 4.055, 2.396, 1.582, 1.192, 1, 0.872),
    ],
    ['saloon', 'angle', 0, 4],
  ),
  spec(
    'gt2',
    'Porsche',
    '911 GT2 RS 991.2',
    2018,
    0xe4e6ea,
    [3.8, 'F6', 'TT', 700, 750, 2500, 7000, 7200, 850, 0.24, 0.76],
    [2.8, 340, 0.84],
    [1470, 2.453, 4.55, 1.88, 1.3, 0.36],
    [1.13, 1.28, 1.29, 1.01],
    [box('PDK', 3.96, 3.75, 2.38, 1.72, 1.34, 1.11, 0.9, 0.71)],
    ['fast', 'slit', 3, 2],
  ),
  spec(
    'acr',
    'Dodge',
    'Viper ACR',
    2017,
    0xebedeb,
    [8.4, 'V10', 'NA', 654, 813, 5000, 6200, 6450, 700, 0, 0.35],
    [3.6, 285, 1.14],
    [1539, 2.51, 4.46, 1.94, 1.25, 0.348],
    [1.04, 1.3, 1.34, 0.83],
    [mt(3.55, 2.26, 1.58, 1.19, 1, 0.77, 0.5)],
    ['long', 'angle', 4, 0],
  ),
  spec(
    'gr',
    'Toyota',
    'GR Supra MKV',
    2023,
    0xf48720,
    [3, 'I6', 'T', 387, 500, 1800, 6100, 7000, 750, 0.18, 0.58],
    [4.4, 250, 0.64],
    [1516, 2.47, 4.38, 1.85, 1.29, 0.333],
    [1.09, 1.07, 1.08, 0.78],
    [
      mt(3.46, 3.498, 2.005, 1.313, 1, 0.809, 0.674),
      at(3.15, 5.25, 3.36, 2.172, 1.72, 1.316, 1, 0.822, 0.64),
    ],
    ['fast', 'slit', 1, 2],
  ),
  spec(
    'ct5',
    'Cadillac',
    'CT5-V Blackwing',
    2022,
    0x30888b,
    [6.2, 'V8', 'SC', 677, 893, 3600, 6500, 6600, 720, 0.06, 0.3],
    [3.9, 322, 0.8],
    [1856, 2.946, 4.95, 1.88, 1.435, 0.342],
    [0.96, 1.14, 1.12, 0.85],
    [mt(3.73, 2.29, 1.61, 1.21, 1, 0.82, 0.68), ten(2.85)],
    ['saloon', 'vertical', 1, 4],
  ),
  spec(
    'voodoo',
    'Ford',
    'Mustang GT350',
    2020,
    0x316bc9,
    [5.2, 'V8', 'NA', 533.3, 582, 4750, 7500, 8250, 850, 0, 0.91],
    [4.4, 280, 0.82],
    [1705, 2.72, 4.78, 1.93, 1.38, 0.349],
    [1.03, 1.13, 1.14, 0.69],
    [mt(3.73, 3.253, 2.233, 1.611, 1.243, 1, 0.629)],
    ['pony', 'triple', 1, 4],
  ),
]
export const policeCar = cars.find((c) => c.id === 'srt')
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b))
export const mix = (a, b, t) => a + (b - a) * t
export function torque(c, rpm) {
  for (let i = 1; i < c.curve.length; i++) {
    const [x, y] = c.curve[i],
      [a, b] = c.curve[i - 1]
    if (rpm <= x) return mix(b, y, clamp((rpm - a) / (x - a)))
  }
  return 0
}
