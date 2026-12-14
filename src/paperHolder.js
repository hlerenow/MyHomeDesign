import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, RingGeometry, DoubleSide } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function addPaperHolder(parent) {
  const rack = new Group()
  rack.name = '壁挂卷纸架'
  rack.position.set(-1.665, 0.7, 0.115)
  parent.add(rack)
  const dark = new MeshStandardMaterial({ color: 0x342e29, roughness: 0.48, metalness: 0.35 })
  const brass = new MeshStandardMaterial({ color: 0xc4955b, roughness: 0.34, metalness: 0.42 })
  const paper = new MeshStandardMaterial({ color: 0xfffcf5, roughness: 1, side: DoubleSide })
  const core = new MeshStandardMaterial({ color: 0x967652, side: DoubleSide })
  function part(shape, mat, x, y, z) {
    const mesh = new Mesh(shape, mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    rack.add(mesh)
    return mesh
  }
  function bar(w, h, d, x, y, z, mat = dark) {
    return part(new RoundedBoxGeometry(w, h, d, 2, 0.002), mat, x, y, z)
  }
  bar(0.008, 0.09, 0.176, -0.004, 0.032, 0)
  bar(0.142, 0.006, 0.18, -0.071, 0.074, 0)
  bar(0.082, 0.016, 0.012, -0.046, 0, 0.076)
  function tube(radius, length, material, z, open = false) {
    part(new CylinderGeometry(radius, radius, length, 48, 1, open), material, -0.077, 0, z).rotation.x =
      Math.PI / 2
  }
  tube(0.008, 0.158, brass, 0.002)
  tube(0.014, 0.009, brass, -0.081)
  tube(0.056, 0.112, paper, 0, true)
  tube(0.019, 0.113, core, 0, true)
  for (const side of [-1, 1]) {
    part(new RingGeometry(0.019, 0.056, 48), paper, -0.077, 0, side * 0.056)
  }
  bar(0.001, 0.09, 0.111, -0.133, -0.045, 0, paper)
}
