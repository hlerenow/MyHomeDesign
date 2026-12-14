import {
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Float32BufferAttribute,
  Color,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Local origin at the middle of the cabinet opening. Positive Z goes into the fridge.
export function buildFridge(parts, layer) {
  const [, solid, gasket, panels, trim, display, digits] = parts
  const root = new Group()
  root.position.set(-0.1215, 0, 3.79)
  layer.add(root)
  for (const mesh of parts.slice(1, 7)) mesh.removeFromParent()
  solid.geometry.dispose()
  gasket.geometry.dispose()
  parts.splice(1, 6, root)
  const contents = new Group()
  root.add(contents)
  const glass = new MeshStandardMaterial({
    color: 0xb9e5ef,
    transparent: true,
    opacity: 0.26,
    roughness: 0.18,
    depthWrite: false,
  })
  const enamel = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })
  const lit = new MeshStandardMaterial({ vertexColors: true, roughness: 0.48 })
  const batches = new Map()
  // Batch static details per moving part so the individual leaves and bottles cost no extra draws.
  function put(parent, geo, color, x, y, z) {
    geo.translate(x, y, z)
    if (color === glass) {
      parent.add(new Mesh(geo, glass))
      return
    }
    const rgb = new Color(color),
      count = geo.attributes.position.count,
      colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3)
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    if (!batches.has(parent)) batches.set(parent, [])
    batches.get(parent).push(geo.index ? geo.toNonIndexed() : geo)
  }
  function box(parent, c, x, y, z, w, h, d, r = 0) {
    put(parent, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d), c, x, y, z)
  }
  function oval(parent, c, x, y, z, w, h, d, angle = 0) {
    put(parent, new SphereGeometry(1, 14, 10).scale(w, h, d).rotateZ(angle), c, x, y, z)
  }
  function round(parent, c, x, y, z, r, h, top = r) {
    put(parent, new CylinderGeometry(top, r, h, 20), c, x, y + h / 2, z)
  }
  const white = 0xf4f5ef,
    liner = 0xcadce0,
    edge = 0x92b2b7,
    green = 0x488440
  const shelf = (y) => {
    box(contents, glass, 0, y - 0.008, 0.315, 0.654, 0.013, 0.365)
    box(contents, white, 0, y - 0.011, 0.127, 0.654, 0.022, 0.023, 0.005)
    box(contents, edge, 0, y - 0.018, 0.114, 0.63, 0.003, 0.002)
  }
  function bottle(parent, x, y, z, c, cap, k = 1) {
    round(parent, c, x, y, z, 0.034 * k, 0.146 * k)
    round(parent, c, x, y + 0.146 * k, z, 0.034 * k, 0.032 * k, 0.016 * k)
    round(parent, c, x, y + 0.178 * k, z, 0.016 * k, 0.02 * k)
    round(parent, cap, x, y + 0.198 * k, z, 0.019 * k, 0.016 * k)
    round(parent, white, x, y + 0.035 * k, z, 0.0346 * k, 0.081 * k)
    round(parent, cap, x, y + 0.043 * k, z, 0.035 * k, 0.006 * k)
    oval(parent, c, x, y + 0.083 * k, z - 0.034 * k, 0.017 * k, 0.018 * k, 0.002 * k)
    oval(parent, c, x, y + 0.083 * k, z + 0.034 * k, 0.017 * k, 0.018 * k, 0.002 * k)
  }
  box(root, liner, 0, 0.98, 0.524, 0.736, 1.855, 0.048)
  for (const s of [-1, 1]) {
    box(root, 0xded9d0, s * 0.348, 0.982, 0.255, 0.04, 1.855, 0.51, 0.006)
    box(root, 0x585755, s * 0.352, 0.98, -0.004, 0.02, 1.82, 0.009)
  }
  for (const y of [0.081, 0.764, 1.882]) box(root, white, 0, y, 0.252, 0.732, 0.054, 0.51, 0.006)
  box(root, 0x545452, 0, 0.764, -0.005, 0.693, 0.034, 0.01)
  const led = new Mesh(
    new BoxGeometry(0.51, 0.018, 0.045),
    new MeshStandardMaterial({ color: 0xf1ffff, emissive: 0xe5ffff, emissiveIntensity: 2 }),
  )
  led.position.set(0, 1.841, 0.16)
  contents.add(led)
  for (const y of [1.012, 1.266, 1.504]) shelf(y)
  // Fresh milk, juice and sparkling water.
  for (let i = 0; i < 3; i++) {
    const x = -0.25 + i * 0.096
    box(contents, white, x, 1.631, 0.24, 0.085, 0.252, 0.088, 0.005)
    box(contents, [0x43818f, 0x90ad76, 0x43818f][i], x, 1.56, 0.24, 0.086, 0.086, 0.09)
    round(contents, 0x398091, x + 0.016, 1.757, 0.224, 0.016, 0.012)
    oval(contents, 0x51939d, x, 1.677, 0.195, 0.02, 0.029, 0.002)
  }
  for (let i = 0; i < 3; i++)
    bottle(contents, 0.065 + i * 0.097, 1.504, 0.23, [0xe98d22, 0xd75047, 0x64996a][i], white, 1.31)
  for (let i = 0; i < 6; i++) {
    const x = -0.261 + i * 0.104,
      y = 1.316
    oval(contents, i < 3 ? 0xc6382b : 0xffa61c, x, y, 0.22, 0.05, 0.048, 0.049)
    round(contents, 0x724226, x, y + 0.04, 0.22, 0.003, 0.019)
    oval(contents, green, x + 0.012, y + 0.054, 0.218, 0.021, 0.008, 0.009, 0.42)
  }
  box(contents, glass, 0, 1.305, 0.159, 0.63, 0.077, 0.006)
  for (let i = 0; i < 3; i++) {
    const x = -0.213 + i * 0.21
    for (let j = 0; j < 9; j++) {
      const a = (j * Math.PI * 2) / 9
      oval(
        contents,
        [0x73ae42, 0x468340, 0x98bf48][j % 3],
        x + 0.043 * Math.sin(a),
        1.096,
        0.231 + 0.046 * Math.cos(a),
        0.039,
        0.087,
        0.043,
        -0.58 * Math.sin(a),
      )
    }
    oval(contents, 0xb0ce6a, x, 1.103, 0.23, 0.056, 0.093, 0.054)
  }
  for (let i = 0; i < 8; i++) {
    const x = -0.263 + i * 0.075
    round(contents, i < 4 ? 0xed791e : green, x, 0.797, 0.211, 0.015, 0.148, 0.031)
    oval(contents, 0x528137, x, 0.955, 0.21, 0.012, 0.026, 0.012, 0.24)
  }
  box(contents, glass, 0, 0.885, 0.137, 0.644, 0.175, 0.012)
  box(contents, white, 0, 0.964, 0.13, 0.644, 0.015, 0.022, 0.005)
  // Frosted freezer bins.
  for (const y of [0.25, 0.555])
    for (const s of [-1, 1]) {
      box(contents, 0xb4cbd2, s * 0.162, y, 0.285, 0.311, 0.28, 0.407, 0.016)
      box(contents, white, s * 0.162, y + 0.111, 0.078, 0.295, 0.039, 0.025, 0.008)
      box(contents, edge, s * 0.162, y + 0.086, 0.071, 0.182, 0.012, 0.009)
    }
  const doors = [],
    doorRacks = []
  for (const side of [-1, 1]) {
    const door = new Group()
    door.position.set(side * 0.37, 0, -0.077)
    root.add(door)
    doors.push(door)
    // Each half of the original panel batch has two door fronts and one recessed grip.
    for (const source of [panels, trim, ...(side === 1 ? [display, digits] : [])]) {
      const geometry = source.geometry.clone()
      if (source === panels || source === trim) {
        const half = geometry.attributes.position.count / 2
        geometry.setDrawRange(side === 1 ? half : 0, half)
      }
      geometry.translate(-root.position.x - door.position.x, 0, -3.713)
      const face = new Mesh(geometry, source.material)
      face.castShadow = face.receiveShadow = true
      door.add(face)
    }
    const racks = new Group()
    racks.position.set(-side * 0.184, 0, 0.076)
    door.add(racks)
    doorRacks.push(racks)
    box(racks, white, 0, 1.342, 0.006, 0.319, 1.058, 0.012, 0.006)
    box(racks, liner, 0, 0.408, 0.009, 0.313, 0.612, 0.018, 0.009)
    for (const y of [0.864, 1.19, 1.512]) {
      box(racks, white, 0, y - 0.011, 0.054, 0.289, 0.022, 0.104, 0.006)
      box(racks, glass, 0, y + 0.042, 0.102, 0.287, 0.084, 0.006)
      box(racks, liner, 0, y + 0.084, 0.102, 0.289, 0.008, 0.009)
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.083
        if (y === 1.19) {
          round(racks, side > 0 ? 0x4c9296 : 0xca5143, x, y, 0.055, 0.033, 0.134)
          for (const h of [0, 0.13]) round(racks, liner, x, y + h, 0.055, 0.034, 0.004)
          round(racks, white, x, y + 0.05, 0.055, 0.0335, 0.043)
        } else
          bottle(
            racks,
            x,
            y,
            0.055,
            side > 0 ? 0xe4a33f : 0x519079,
            side > 0 ? green : 0xc74936,
            y > 1 ? 0.85 : 1.08,
          )
      }
    }
  }
  for (const [parent, geos] of batches) {
    const mesh = new Mesh(mergeGeometries(geos), parent === root ? enamel : lit)
    parent.add(mesh)
    for (const g of geos) g.dispose()
  }
  let progress = 0,
    open = false
  function update(dt) {
    const target = Number(open)
    if (progress === target) return false
    progress += Math.sign(target - progress) * Math.min(Math.abs(target - progress), dt / 0.8)
    const t = progress * progress * (3 - 2 * progress)
    doors[0].rotation.y = t * 1.86
    doors[1].rotation.y = -t * 1.86
    lit.color.setScalar(1 + 0.42 * t)
    lit.emissive.setRGB(0.013 * t, 0.023 * t, 0.028 * t)
    contents.visible = progress > 0
    for (const rack of doorRacks) rack.visible = contents.visible
    return true
  }
  contents.visible = false
  for (const rack of doorRacks) rack.visible = false
  return {
    toggle() {
      open = !open
    },
    get open() {
      return open
    },
    get progress() {
      return progress
    },
    hit(o, dir) {
      return (
        root.visible &&
        dir.z > 0 &&
        new Raycaster(o, dir, 0, 3.1).intersectObjects(doors).some((hit) => hit.object.parent.visible)
      )
    },
    update,
  }
}
