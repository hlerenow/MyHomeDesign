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
    emissive: 0x646971,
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
// A dense layer of overlapping short velvet tufts softens the outer edge.
// Each patch uses the same deformed surface as the base, including the eye trim.
function fleece(shape, count, length) {
  const p = shape.attributes.position,
    n = shape.attributes.normal,
    col = shape.attributes.color
  const baseIndices = shape.index.array
  const indices = Array.from(baseIndices),
    vertices = Array.from(p.array),
    normals = Array.from(n.array),
    colors = Array.from(col.array)
  let seed = count * 131
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const origin = new Vector3(),
    normal = new Vector3(),
    point = new Vector3(),
    u = new Vector3(),
    v = new Vector3(),
    q = new Vector3()
  const size = Math.min(0.007, length * 0.4)
  for (let i = 0; i < count * 38; i++) {
    const triangle = Math.floor(random() * (baseIndices.length / 3)) * 3
    const a = baseIndices[triangle],
      b = baseIndices[triangle + 1],
      c = baseIndices[triangle + 2]
    const k = Math.sqrt(random()),
      f = random() * k
    origin
      .fromBufferAttribute(p, a)
      .multiplyScalar(1 - k)
      .addScaledVector(q.fromBufferAttribute(p, b), f)
      .addScaledVector(q.fromBufferAttribute(p, c), k - f)
    normal.fromBufferAttribute(n, a)
    u.set(random() - 0.5, -0.84, random() - 0.6)
      .cross(normal)
      .normalize()
    v.crossVectors(normal, u)
    const h = size * (0.42 + 0.56 * random()),
      r = size * (0.21 + 0.31 * random()),
      bend = (random() - 0.5) * size
    const start = vertices.length / 3
    for (let j = 0; j < 5; j++) {
      const t = j < 2 ? 0 : j < 4 ? 0.6 : 1
      const side = j === 4 ? 0 : j % 2 ? 1 : -1
      point
        .copy(origin)
        .addScaledVector(normal, h * (t - 0.18))
        .addScaledVector(v, t * size * 0.7)
        .addScaledVector(u, side * r * (1 - 0.53 * t) + bend * t * t)
      vertices.push(point.x, point.y, point.z)
      q.copy(normal)
        .addScaledVector(u, side * 0.31)
        .normalize()
      normals.push(q.x, q.y, q.z)
      const tint = 0.65 + 0.54 * t
      colors.push(col.getX(a) * tint, col.getY(a) * tint, col.getZ(a) * tint)
    }
    indices.push(
      start,
      start + 1,
      start + 2,
      start + 1,
      start + 3,
      start + 2,
      start + 2,
      start + 3,
      start + 4,
    )
  }
  shape.deleteAttribute('uv')
  shape.setIndex(indices)
  shape.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  shape.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return baseIndices.length
}
// A continuous fleece surface keeps the silhouette soft even at close range.
// All waves are evaluated in the limb's own coordinates, so the coat doesn't
// swim when the dog rolls or raises a paw.
function fluff(parent, m, x, y, z, a, b, c, count, length = 0.032, groom = 'body') {
  const segments = Math.round(Math.sqrt(count) * 8)
  const shape = new SphereGeometry(1, segments, Math.ceil(segments * 0.76))
  const position = shape.attributes.position
  const colors = new Float32Array(position.count * 3)
  const dir = new Vector3(),
    point = new Vector3(),
    normal = new Vector3()
  const isTail = groom === 'tail',
    isHead = groom === 'head'
  const phase = 17 * x + 11 * y + 5 * z
  for (let i = 0; i < position.count; i++) {
    dir.fromBufferAttribute(position, i)
    point.set(a * dir.x, b * dir.y, c * dir.z)
    normal.set(dir.x / a, dir.y / b, dir.z / c).normalize()
    const u = point.x * 70 + phase,
      v = point.y * 51,
      w = point.z * 66
    const flow = u + 0.85 * Math.sin(v + 0.42 * w) + 0.65 * Math.cos(w - 0.63 * v)
    const lock =
      Math.sin(flow) * Math.cos(v + 0.52 * w) + 0.55 * Math.sin(1.4 * w - 0.57 * u + 0.42 * Math.sin(v))
    const ripple =
      Math.sin(2.25 * flow + 0.76 * Math.cos(w)) * Math.cos(1.82 * v + w) +
      0.36 * Math.cos(3 * w - 2 * v + flow)
    const velvet = Math.cos(4 * flow + w) * Math.sin(3 * v + 2 * w)
    const eyeGap =
      isHead && point.z > 0.05 ? Math.hypot(Math.abs(point.x) - 0.049, point.y + y - 0.027) : 1
    const trim = Math.max(0, Math.min(1, (eyeGap - 0.02) / 0.032))
    const density = trim * trim * (3 - 2 * trim)
    const loft = length * (0.37 + 0.12 * lock + 0.046 * ripple + 0.019 * velvet)
    point.addScaledVector(normal, loft * density - 0.004 * (1 - density))
    if (isTail) {
      point.z += length * 0.4 * (1 + dir.y) * 0.5
      point.y -= length * 0.18 * dir.z
    }
    position.setXYZ(i, point.x, point.y, point.z)
    const tint = (0.96 + 0.078 * lock + 0.056 * ripple + 0.028 * velvet) * (0.83 + 0.17 * density)
    colors.set([1.24 * tint, 1.32 * tint, 1.46 * tint], i * 3)
  }
  shape.computeVertexNormals()
  const normals = shape.attributes.normal
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    normal.set(point.x / (a * a), point.y / (b * b), point.z / (c * c)).normalize()
    dir.fromBufferAttribute(normals, i).lerp(normal, 0.44).normalize()
    normals.setXYZ(i, dir.x, dir.y, dir.z)
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const core = fleece(shape, count, length)
  const mesh = add(parent, new Mesh(shape, m), x, y, z)
  mesh.onBeforeRender = (_, scene, camera) => {
    point.setFromMatrixPosition(mesh.matrixWorld)
    shape.setDrawRange(0, point.distanceToSquared(camera.position) < 16 ? shape.index.count : core)
  }
  return mesh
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
  const plume = []
  const tail = add(body, new Group(), 0, 0.235, -0.171)
  for (let i = 0; i < 6; i++) {
    const t = i * 0.55
    plume.push(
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
        0.041,
        'tail',
      ),
    )
  }
  const legs = [],
    earTips = []
  let frontPaw
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const leg = add(body, new Group(), side * 0.061, 0.172, end * 0.113)
      fluff(leg, fur, 0, -0.035, 0, 0.048, 0.074, 0.05, 38, 0.018)
      const ankle = add(leg, new Group(), 0, -0.082, 0)
      fluff(ankle, fur, 0, -0.024, 0, 0.042, 0.052, 0.046, 23, 0.016)
      fluff(ankle, fur, 0, -0.06, 0.01, 0.045, 0.032, 0.056, 22, 0.009)
      oval(ankle, pink, 0, -0.092, 0.002, 0.019, 0.005, 0.017)
      for (const toe of [-1, 0, 1])
        oval(ankle, pink, toe * 0.017, -0.088, 0.032 - Math.abs(toe) * 0.006, 0.007, 0.006, 0.009)
      if (side === 1 && end === 1) frontPaw = ankle
      legs.push({ leg, ankle, side, end })
    }
    earTips.push(fluff(head, ears, side * 0.118, -0.016, 0.001, 0.052, 0.097, 0.07, 66, 0.026))
  }
  fluff(head, fur, 0, 0.029, 0, 0.14, 0.132, 0.122, 196, 0.029, 'head')
  const eyes = []
  const iris = mat(0x482d21, 0.26),
    pupil = mat(0x0b0b10, 0.18),
    lip = mat(0x351f22),
    nose = mat(0x261e20, 0.39)
  const glint = new MeshBasicMaterial({ color: 0xe4f0fe })
  const jaw = add(head, new Group(), 0, -0.052, 0.133)
  oval(jaw, lip, 0, -0.008, 0, 0.03, 0.016, 0.015)
  const tongue = add(jaw, new Group(), 0, -0.007, 0.011)
  const tongueGeo = new SphereGeometry(1, 32, 20)
  const pts = tongueGeo.attributes.position
  for (let i = 0; i < pts.count; i++) {
    const t = (1 - pts.getY(i)) * 0.5
    pts.setXYZ(
      i,
      pts.getX(i) * (0.014 + 0.004 * t),
      -0.036 * t,
      0.022 * Math.sin(t * 1.85) + pts.getZ(i) * 0.006,
    )
  }
  tongueGeo.computeVertexNormals()
  add(tongue, new Mesh(tongueGeo, mat(0xef8890, 0.46)))
  line(
    tongue,
    mat(0xc1626b),
    [
      [0, -0.007, 0.012],
      [0, -0.014, 0.0198],
      [0, -0.023, 0.026],
    ],
    0.00055,
  )
  for (const s of [-1, 1]) {
    const eye = add(head, new Group(), s * 0.047, 0.022, 0.114)
    eye.rotation.y = s * 0.19
    oval(eye, mat(0x3b2e29), 0, 0, -0.004, 0.022, 0.02, 0.011)
    oval(eye, black, 0, 0, 0, 0.02, 0.019, 0.012)
    oval(eye, iris, -s * 0.001, -0.0005, 0.004, 0.016, 0.016, 0.009)
    oval(eye, pupil, -s * 0.002, 0.001, 0.007, 0.013, 0.014, 0.007)
    oval(eye, glint, -0.005, 0.006, 0.013, 0.0031, 0.0021, 0.0012).rotation.z = 0.38
    oval(eye, white, 0.005, 0.002, 0.014, 0.001, 0.001, 0.0006)
    eyes.push(eye)
    fluff(head, fur, s * 0.029, -0.026, 0.109, 0.047, 0.034, 0.039, 46, 0.012)
    line(
      head,
      lip,
      [
        [0, -0.05, 0.149],
        [s * 0.014, -0.055, 0.143],
        [s * 0.026, -0.056, 0.135],
        [s * 0.035, -0.051, 0.127],
      ],
      0.0013,
    )
  }
  const snout = oval(head, nose, 0, -0.019, 0.152, 0.023, 0.015, 0.014)
  snout.geometry = snout.geometry.clone()
  const tip = snout.geometry.attributes.position
  for (let i = 0; i < tip.count; i++) tip.setX(i, tip.getX(i) * (1 + 0.29 * tip.getY(i)))
  snout.geometry.computeVertexNormals()
  for (const s of [-1, 1])
    oval(head, pupil, s * 0.011, -0.02, 0.164, 0.0047, 0.003, 0.002).rotation.z = s * 0.45
  line(
    head,
    lip,
    [
      [0, -0.031, 0.16],
      [0, -0.04, 0.154],
      [0, -0.05, 0.149],
    ],
    0.0011,
  )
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
  let lastTime = 0,
    wag = 0,
    pace = 0,
    energy = 0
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
    const dt = Math.min(0.1, time - lastTime)
    lastTime = time
    const blend = 1 - Math.exp(-dt * 12)
    pace += (Number(walking) - pace) * blend
    energy += (Number(!!(joy || paw || bow || carrying || jump)) - energy) * blend
    const step = Math.sin(phase) * pace
    const bounce = 0.006 * pace * Math.sin(phase * 2 - 0.6)
    const sway = 0.034 * step + 0.013 * Math.sin(time * 2) * (1 - sleep - tuck)
    body.rotation.y = 0.046 * step
    body.rotation.x = 0.022 * pace * Math.cos(phase * 2) + 0.14 * bow
    // Rotate around the chest while the paws tuck in. Keep the shadow on the floor.
    body.rotation.z = angle + sway
    body.position.x = 0.21 * Math.sin(angle + sway) - 0.015 * paw
    body.position.y =
      bounce -
      sleep * 0.103 +
      Math.sin(time * 3) * 0.002 +
      0.21 * (1 - Math.cos(angle)) -
      0.021 * tuck +
      0.17 * jump -
      0.03 * bow
    for (const { leg, ankle, side, end } of legs) {
      const front = end === 1
      const shake = front && side === 1 ? paw : 0
      const swing = phase + (side === end ? 0 : Math.PI) + (front ? 0 : 0.26)
      const raise = Math.max(0, -Math.cos(swing)) * pace
      ankle.rotation.x =
        (front ? 0.68 : -0.54) * raise -
        0.17 * pace * Math.sin(swing) +
        0.16 * shake * wave +
        0.24 * tuck * wave
      leg.rotation.x = 0.52 * pace * Math.sin(swing) - 0.42 * ankle.rotation.x - sleep * 1.32 * end
      leg.rotation.x -=
        shake * (1.58 + 0.22 * wave) +
        tuck * end * (0.55 + 0.3 * wave * side) +
        (front ? bow * 1.13 : 0) +
        jump * end * 0.55
      leg.rotation.z = side * (tuck * 0.42 + shake * 0.18)
      leg.position.y =
        0.172 +
        0.019 * raise -
        pace * 0.014 * Math.sin(swing) ** 2 +
        sleep * 0.019 +
        tuck * 0.046 +
        shake * 0.047 +
        (front ? -bow * 0.05 : bow * 0.03)
    }
    const pant =
      (0.43 + 0.39 * energy + 0.14 * pace + 0.1 * Math.sin(time * 6.6)) * (1 - sleep) * (1 - dip)
    jaw.scale.y = carrying ? 0.7 : 0.22 + 0.78 * pant
    tongue.visible = !carrying && pant > 0.17
    tongue.rotation.x = 0.13 * Math.sin(time * 6.6)
    tongue.scale.set(0.84 + 0.16 * energy, 0.58 + 0.53 * pant, 1)
    wag += dt * (5.2 + energy * 7.5 + pace * 2)
    const lift = (1 - sleep) * (1 - 0.8 * tuck)
    tail.rotation.x = -tuck * 0.94 - 0.64 * sleep
    for (const [i, part] of plume.entries()) {
      const t = i / 5,
        arc = t * 2.75,
        delay = wag - t * 1.08
      const swing = lift * (0.038 + 0.055 * energy + 0.017 * pace) * Math.sin(delay)
      part.position.x = 0.01 * Math.sin(arc) + swing * (0.18 + 1.02 * t)
      part.position.y =
        0.032 + 0.077 * Math.sin(arc) + lift * t * (0.011 * Math.cos(delay * 2) + 0.009 * step)
      part.position.z = -0.059 * Math.cos(arc) + 0.012 * t * Math.cos(delay)
      part.rotation.z = -swing * 4
    }
    for (const [i, ear] of earTips.entries()) {
      ear.position.y = -0.016 + 0.006 * pace * Math.sin(phase * 2 - 0.8) + 0.003 * Math.sin(time * 3 + i)
      ear.rotation.x = 0.09 * step + 0.07 * Math.sin(time * 3 + i)
    }
    head.position.y =
      0.316 -
      0.079 * sleep +
      0.004 * Math.sin(time * 3) +
      0.005 * pace * Math.sin(2 * phase - 0.9) +
      (joy ? 0.026 : 0) -
      tuck * 0.135 -
      dip * 0.095 -
      bow * 0.093
    head.rotation.x =
      -0.09 +
      sleep * 0.42 +
      (joy ? (tuck ? 0.1 : -0.3) : 0.045 * Math.sin(time * 2)) -
      0.31 * paw -
      0.28 * bow -
      0.23 * jump +
      dip * 1 +
      tuck * 0.68
    head.rotation.z = joy ? 0.21 * Math.sin(time * 7) : 0.05 * Math.sin(time * 1.6) + 0.16 * paw
    head.rotation.y = joy
      ? 0.17 * Math.sin(time * 5)
      : 0.09 * bow * wave -
        0.065 * step +
        0.1 * Math.sin(time * 1.15) * (1 - sleep) * (1 - tuck) * (1 - dip)
    const blink = smooth(Math.abs((time % 4.2) - 0.16) / 0.135)
    for (const eye of eyes) eye.scale.y = 0.085 + 0.915 * (1 - sleep) * blink * (joy ? 0.12 : 1)
    heart.visible = joy
    heart.position.y = 0.58 + 0.025 * Math.sin(time * 6)
  }
  return { root, pose, heart, mouth, frontPaw }
}
