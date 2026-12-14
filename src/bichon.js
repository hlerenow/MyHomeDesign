import {
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
  TubeGeometry,
  CatmullRomCurve3,
  CanvasTexture,
  PlaneGeometry,
  DoubleSide,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const home = [4.61, 1.34]
const mat = (color, roughness = 0.9) => new MeshStandardMaterial({ color, roughness })
const fur = mat(0xfffdf6),
  cream = mat(0xeee5d4),
  black = mat(0x211915, 0.24),
  pink = mat(0xe9807e),
  green = mat(0x577963),
  gold = mat(0xd7a35b)
const white = new MeshBasicMaterial({ color: 0xffffff })
const ball = new SphereGeometry(1, 20, 14)
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function oval(parent, m, x, y, z, a, b, c) {
  const o = add(parent, new Mesh(ball, m), x, y, z)
  o.scale.set(a, b, c)
  return o
}
function line(parent, m, points, r, closed = false) {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    closed,
  )
  return add(parent, new Mesh(new TubeGeometry(curve, closed ? 80 : 20, r, 10, closed), m))
}
// Rounded curls use one merged mesh per articulated part.
function fluff(parent, m, x, y, z, a, b, c, count) {
  const pieces = [new SphereGeometry(1, 24, 16).scale(a * 0.979, b * 0.979, c * 0.979)]
  for (let i = 0; i < count; i++) {
    const v = 1 - (2 * (i + 0.5)) / count,
      theta = i * 2.39996,
      ring = Math.sqrt(1 - v * v)
    const size = (1.83 + 0.26 * Math.sin(i * 7.9)) / Math.sqrt(count)
    const k = 1 - size * 0.83
    pieces.push(
      new SphereGeometry(1, 8, 6)
        .scale(a * size, b * size, c * size)
        .translate(k * a * ring * Math.cos(theta), k * b * v, k * c * ring * Math.sin(theta)),
    )
  }
  const shape = mergeGeometries(pieces)
  pieces.forEach((p) => p.dispose())
  return add(parent, new Mesh(shape, m), x, y, z)
}
function shadow(parent, width, depth) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d'),
    gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, '#271309a0')
  gradient.addColorStop(0.55, '#27130965')
  gradient.addColorStop(1, '#27130900')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  const plane = add(
    parent,
    new Mesh(
      new PlaneGeometry(width, depth),
      new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }),
    ),
    0,
    0.003,
    0,
  )
  plane.rotation.x = -Math.PI / 2
  return plane
}
export function makeBed() {
  const bed = new Group()
  bed.name = '窗边狗窝'
  bed.position.set(home[0], 0.013, home[1])
  shadow(bed, 0.82, 0.59)
  const linen = mat(0x9ba78a),
    trim = mat(0xd9cfac)
  oval(bed, green, 0, 0.043, 0, 0.341, 0.043, 0.232)
  oval(bed, mat(0xe8d4b1), 0, 0.063, 0, 0.309, 0.04, 0.199)
  const rim = []
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32
    const low = Math.max(0, Math.cos(a - 2.45)) ** 6
    rim.push([0.289 * Math.cos(a), 0.096 - 0.043 * low, 0.18 * Math.sin(a)])
  }
  line(bed, linen, rim, 0.06, true)
  line(
    bed,
    trim,
    rim.map(([x, y, z]) => [x, y + 0.059, z]),
    0.003,
    true,
  )
  line(
    bed,
    green,
    rim.map(([x, y, z]) => [x * 1.203, y - 0.008, z * 1.326]),
    0.0025,
    true,
  )
  oval(bed, gold, 0, 0.092, 0.24, 0.043, 0.021, 0.004)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) oval(bed, cream, s * 0.019, 0.092 + t * 0.005, 0.245, 0.006, 0.006, 0.002)
  oval(bed, cream, 0, 0.092, 0.245, 0.021, 0.005, 0.002)
  return bed
}
export function makeBichon() {
  const root = new Group(),
    body = add(root, new Group()),
    head = add(body, new Group(), 0, 0.316, 0.166)
  root.name = '糯米 · 白色比熊'
  shadow(root, 0.39, 0.64)
  fluff(body, fur, 0, 0.211, -0.006, 0.11, 0.111, 0.206, 132)
  fluff(body, fur, 0, 0.225, 0.112, 0.108, 0.125, 0.099, 60)
  const tail = add(body, new Group(), 0, 0.235, -0.171)
  for (let i = 0; i < 6; i++) {
    const t = i * 0.55
    fluff(
      tail,
      fur,
      0.022 * Math.sin(t),
      0.038 + 0.066 * Math.sin(t),
      -0.059 * Math.cos(t),
      0.037,
      0.043,
      0.043,
      16,
    )
  }
  const legs = []
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const leg = add(body, new Group(), side * 0.061, 0.172, end * 0.113)
      fluff(leg, fur, 0, -0.063, 0, 0.043, 0.093, 0.046, 45)
      oval(leg, fur, 0, -0.142, 0.01, 0.045, 0.032, 0.056)
      legs.push({ leg, side, end })
    }
    fluff(head, cream, side * 0.118, -0.016, 0.001, 0.052, 0.097, 0.07, 66)
  }
  fluff(head, fur, 0, 0.029, 0, 0.14, 0.135, 0.122, 196)
  const eyes = []
  oval(head, black, 0, -0.05, 0.115, 0.037, 0.033, 0.022)
  const tongue = oval(head, pink, 0, -0.069, 0.133, 0.021, 0.026, 0.011)
  for (const s of [-1, 1]) {
    const eye = add(head, new Group(), s * 0.049, 0.027, 0.113)
    oval(eye, black, 0, 0, 0, 0.019, 0.021, 0.013)
    oval(eye, white, -0.005, 0.007, 0.012, 0.0046, 0.0046, 0.002)
    eyes.push(eye)
    fluff(head, fur, s * 0.029, -0.023, 0.111, 0.047, 0.038, 0.039, 46)
  }
  oval(head, black, 0, -0.008, 0.148, 0.025, 0.018, 0.016)
  oval(head, white, -0.007, -0.002, 0.163, 0.004, 0.002, 0.001)
  oval(body, green, 0, 0.234, 0.145, 0.114, 0.027, 0.107)
  oval(body, gold, 0, 0.203, 0.248, 0.018, 0.019, 0.005)
  const heart = add(root, new Group(), 0, 0.56, 0)
  const red = new MeshBasicMaterial({ color: 0xef6257, side: DoubleSide })
  for (const side of [-1, 1])
    oval(heart, red, side * 0.016, 0, 0, 0.025, 0.041, 0.016).rotation.z = -side * 0.64
  heart.visible = false
  function pose(time, phase, walking, sleep, joy) {
    const bounce = walking ? 0.009 * Math.abs(Math.sin(phase)) : 0
    body.position.y = bounce - sleep * 0.103 + Math.sin(time * 3) * 0.002
    for (const { leg, side, end } of legs) {
      leg.rotation.x = walking ? 0.58 * Math.sin(phase) * side * end : -sleep * 1.32 * end
      leg.position.y = 0.172 + sleep * 0.019
    }
    tongue.visible = sleep < 0.5
    tail.rotation.y = (1 - sleep) * Math.sin(time * (joy ? 17 : 8)) * (joy ? 0.94 : 0.42)
    head.position.y = 0.316 - 0.079 * sleep + 0.009 * Math.sin(time * 3) + (joy ? 0.026 : 0)
    head.rotation.x = 0.05 + sleep * 0.28 + (joy ? -0.42 : 0.045 * Math.sin(time * 2))
    head.rotation.z = joy ? 0.21 * Math.sin(time * 7) : 0.05 * Math.sin(time * 1.6)
    for (const eye of eyes) eye.scale.y = sleep > 0.6 || time % 4.2 < 0.13 || joy ? 0.08 : 1
    heart.visible = joy
    heart.position.y = 0.58 + 0.025 * Math.sin(time * 6)
  }
  return { root, pose, heart }
}
