import {
  Group,
  Float32BufferAttribute,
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

export const home = [4.61, 1.34]
const mat = (color, roughness = 0.9) => new MeshStandardMaterial({ color, roughness })
const wool = (color) =>
  new MeshStandardMaterial({
    color,
    vertexColors: true,
    roughness: 1,
    side: DoubleSide,
    emissive: 0x656d76,
  })
const fur = wool(0xf9fbff),
  ears = wool(0xf4f7fb),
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
// Vary the woolly undercoat and curl direction in local space so the pattern
// stays attached to each moving limb, including during the assembly replay.
function fluff(parent, m, x, y, z, a, b, c, count, length = 0.032, groom = 'body') {
  const radius = new Vector3(a, b, c)
  const segments = Math.round(Math.sqrt(count) * 5)
  const shape = new SphereGeometry(1, segments, Math.ceil(segments * 0.68))
  const base = shape.attributes.position
  const indices = Array.from(shape.index.array)
  const coreCount = indices.length
  const vertices = [],
    normals = [],
    colors = []
  let seed = Math.round(1e5 * (x + 2 * y + 3 * z)) + count
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const dir = new Vector3(),
    normal = new Vector3(),
    center = new Vector3()
  const tangent = new Vector3(),
    cross = new Vector3(),
    point = new Vector3(),
    shade = new Vector3()
  function surface() {
    center.copy(dir).multiply(radius)
    normal.copy(dir).divide(radius).normalize()
    const u = center.x * 154,
      v = center.y * 154,
      w = center.z * 154
    const wave =
      Math.sin(u + 0.8 * Math.cos(w)) * Math.cos(v + w * 0.49) +
      0.5 * Math.cos(1.8 * v - u) * Math.sin(w * 1.9 + u * 0.61)
    center.addScaledVector(normal, Math.min(0.019, length) * (0.18 * wave - 0.23))
    return wave
  }
  function vertex(p, n, value) {
    vertices.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    colors.push(value * 1.26, value * 1.34, value * 1.51)
  }
  for (let i = 0; i < base.count; i++) {
    dir.fromBufferAttribute(base, i)
    const wave = surface()
    vertex(center, normal, 0.84 + 0.105 * wave)
  }
  const strands = count * 17
  const steps = 8
  for (let i = 0; i < strands; i++) {
    const v = 1 - (2 * (i + random())) / strands
    const theta = i * 2.39996323 + (0.5 - random()) * 0.035
    const ring = Math.sqrt(1 - v * v)
    dir.set(ring * Math.cos(theta), v, ring * Math.sin(theta))
    const wave = surface()
    // Nearby strands share the direction and phase of an S-wave. Fan the
    // forehead out from the eyes and sweep the long plume back over the spine.
    const brow = groom === 'head'
    const plume = groom === 'tail'
    if (brow) tangent.set(dir.x * 0.75, dir.y + 0.16, -0.7)
    else if (plume) tangent.set(0.38 * dir.x, -0.48, 0.91)
    else tangent.set(0.22 * dir.x, -1, -0.4)
    tangent.addScaledVector(normal, -tangent.dot(normal)).normalize()
    cross.crossVectors(tangent, normal).normalize()
    const eyeDistance =
      brow && center.z > 0.055 ? Math.hypot(Math.abs(center.x) - 0.049, center.y + y - 0.027) : 1
    const strand = length * Math.min(1, Math.max(0.07, (eyeDistance - 0.021) / 0.04))
    const reach = strand * (0.74 + 0.44 * random() + wave * 0.09)
    const width = Math.min(0.0029, strand * 0.18) * (0.45 + 0.57 * random())
    const phase = wave * 1.7 + random() * 0.55
    const bend = wave * 0.25 + (random() - 0.5) * 0.42
    const tint = 0.94 + 0.13 * random() + 0.075 * wave
    const first = vertices.length / 3
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const curve = t * (plume ? 6 : 8.1) + phase
      const lift = reach * (0.58 * Math.sin(2.35 * t) - 0.07 + 0.08 * Math.sin(curve))
      const shift = reach * (t * bend + 0.13 * (Math.cos(curve) - Math.cos(phase)))
      for (const sign of [-1, 1]) {
        const offset = shift + sign * width * (1 - t * t)
        point
          .copy(center)
          .addScaledVector(normal, lift)
          .addScaledVector(tangent, reach * t * 0.84)
          .addScaledVector(cross, offset)
        shade
          .copy(normal)
          .addScaledVector(tangent, -0.34 * Math.cos(curve))
          .addScaledVector(cross, sign * 0.18 + 0.28 * Math.sin(curve))
          .normalize()
        vertex(point, shade, tint * (0.66 + 0.46 * t))
      }
      const k = first + 2 * j
      if (j < steps) indices.push(k, k + 1, k + 2)
      if (j < steps - 1) indices.push(k + 1, k + 3, k + 2)
    }
  }
  shape.deleteAttribute('uv')
  shape.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  shape.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
  shape.setIndex(indices)
  const mesh = add(parent, new Mesh(shape, m), x, y, z)
  // At room scale the strands are subpixel. Keep only the shaped undercoat.
  mesh.onBeforeRender = (_, scene, camera) => {
    center.setFromMatrixPosition(mesh.matrixWorld)
    shape.setDrawRange(0, center.distanceToSquared(camera.position) < 16 ? shape.index.count : coreCount)
  }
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
      0.032 + 0.078 * Math.sin(t),
      -0.059 * Math.cos(t),
      0.037,
      0.043,
      0.043,
      16,
      0.058,
      'tail',
    )
  }
  const legs = []
  let frontPaw
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const leg = add(body, new Group(), side * 0.061, 0.172, end * 0.113)
      fluff(leg, fur, 0, -0.063, 0, 0.043, 0.093, 0.046, 45, 0.018)
      fluff(leg, fur, 0, -0.142, 0.01, 0.045, 0.032, 0.056, 22, 0.009)
      oval(leg, pink, 0, -0.174, 0.002, 0.019, 0.005, 0.017)
      for (const toe of [-1, 0, 1])
        oval(leg, pink, toe * 0.017, -0.17, 0.032 - Math.abs(toe) * 0.006, 0.007, 0.006, 0.009)
      if (side === 1 && end === 1) frontPaw = leg
      legs.push({ leg, side, end })
    }
    fluff(head, ears, side * 0.118, -0.016, 0.001, 0.052, 0.097, 0.07, 66, 0.032)
  }
  fluff(head, fur, 0, 0.029, 0, 0.14, 0.135, 0.122, 196, 0.029, 'head')
  const eyes = []
  oval(head, black, 0, -0.05, 0.115, 0.037, 0.033, 0.022)
  const tongue = oval(head, pink, 0, -0.069, 0.133, 0.021, 0.026, 0.011)
  for (const s of [-1, 1]) {
    const eye = add(head, new Group(), s * 0.049, 0.027, 0.116)
    oval(eye, black, 0, 0, 0, 0.019, 0.021, 0.013)
    oval(eye, white, -0.005, 0.007, 0.012, 0.0046, 0.0046, 0.002)
    eyes.push(eye)
    fluff(head, fur, s * 0.029, -0.023, 0.111, 0.047, 0.038, 0.039, 46, 0.012)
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
  const mouth = add(head, new Group(), 0, -0.067, 0.164)
  const smooth = (v) => {
    v = Math.max(0, Math.min(1, v))
    return v * v * (3 - 2 * v)
  }
  function pose(time, phase, walking, sleep, joy, action = '', elapsed = 0, dip = 0, carrying = false) {
    const envelope = (duration, ramp = 0.45) =>
      smooth(elapsed / ramp) * smooth((duration - elapsed) / ramp)
    const paw = action === 'paw' ? envelope(3) : 0
    const bow = action === 'bow' ? envelope(2.5) : 0
    const jump =
      action === 'jump' ? Math.max(0, Math.sin((Math.PI * (elapsed - 0.18)) / 0.72)) ** 0.8 : 0
    const roll = action === 'roll' || action === 'belly'
    const tuck = roll ? envelope(action === 'belly' ? 5 : 2.7) : 0
    const angle =
      action === 'roll'
        ? 2 * Math.PI * smooth((elapsed - 0.35) / 2)
        : action === 'belly'
          ? Math.PI * envelope(5, 1) + 0.11 * tuck * Math.sin(time * 6)
          : 0
    const wave = Math.sin(time * 9)
    const bounce = walking ? 0.009 * Math.abs(Math.sin(phase)) : 0
    // Rotate around the chest while the paws tuck in. Keep the shadow on the floor.
    body.rotation.z = angle
    body.position.x = 0.21 * Math.sin(angle)
    body.position.y =
      bounce -
      sleep * 0.103 +
      Math.sin(time * 3) * 0.002 +
      0.21 * (1 - Math.cos(angle)) -
      0.021 * tuck +
      0.17 * jump -
      0.03 * bow
    for (const { leg, side, end } of legs) {
      const front = end === 1
      const shake = front && side === 1 ? paw : 0
      leg.rotation.x = walking ? 0.58 * Math.sin(phase) * side * end : -sleep * 1.32 * end
      leg.rotation.x -=
        shake * (1.58 + 0.22 * wave) +
        tuck * end * (0.55 + 0.3 * wave * side) +
        (front ? bow * 1.13 : 0) +
        jump * end * 0.55
      leg.rotation.z = side * (tuck * 0.42 + shake * 0.18)
      leg.position.y =
        0.172 + sleep * 0.019 + tuck * 0.046 + shake * 0.047 + (front ? -bow * 0.05 : bow * 0.03)
    }
    tongue.visible = sleep < 0.5 && !carrying && dip < 0.1
    const excited = joy || paw || bow || carrying || jump
    tail.rotation.y = (1 - sleep) * Math.sin(time * (excited ? 17 : 8)) * (excited ? 0.94 : 0.42)
    tail.rotation.x = -tuck * 0.94
    head.position.y =
      0.316 -
      0.079 * sleep +
      0.009 * Math.sin(time * 3) +
      (joy ? 0.026 : 0) -
      tuck * 0.135 -
      dip * 0.095 -
      bow * 0.093
    head.rotation.x =
      0.05 +
      sleep * 0.28 +
      (joy ? (tuck ? 0.1 : -0.42) : 0.045 * Math.sin(time * 2)) -
      0.31 * paw -
      0.28 * bow -
      0.23 * jump +
      dip * 0.86 +
      tuck * 0.54
    head.rotation.z = joy ? 0.21 * Math.sin(time * 7) : 0.05 * Math.sin(time * 1.6) + 0.16 * paw
    head.rotation.y = joy ? 0.17 * Math.sin(time * 5) : 0.09 * bow * wave
    for (const eye of eyes) eye.scale.y = sleep > 0.6 || time % 4.2 < 0.13 || joy ? 0.08 : 1
    heart.visible = joy
    heart.position.y = 0.58 + 0.025 * Math.sin(time * 6)
  }
  return { root, pose, heart, mouth, frontPaw }
}
