import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  PointLight,
  SphereGeometry,
  SpotLight,
} from 'three'

// Mounting coordinates in metres. Local +Z points away from the wall.
const fixtures = [
  ['玄关', '双筒玄关灯', 'spots', -3.62, 2.8, 3.27, 0, [0.48, 0.12, 0.148]],
  ['玄关', '鞋柜镜格灯带', 'strip', -3.62, 1.65, 4.035, 0, [1.57, 0.024, 0.015]],
  ['主卧', '黄铜包边柔光吸顶灯', 'disc', 3.35, 2.8, -0.985, 0, [0.56, 0.56, 0.102]],
  ['次卧', '黄铜包边柔光吸顶灯', 'disc', -2.05, 2.8, -2.65, 0, [0.46, 0.46, 0.102]],
  ['和室', '黄铜包边柔光吸顶灯', 'disc', 0.75, 2.8, -3.45, 0, [0.42, 0.42, 0.102]],
  ['和室', '工作台层板灯', 'strip', 1.62, 1.491, -1.825, Math.PI / 2, [1.22, 0.024, 0.015]],
  ['主卧', '床头射灯 · 柜侧', 'sconce', 2.27, 1.49, -2.526, 0, [0.082, 0.154, 0.134]],
  ['主卧', '床头射灯 · 窗侧', 'sconce', 4.175, 1.49, -2.526, 0, [0.082, 0.154, 0.134]],
  ['次卧', '床头射灯 · 柜侧', 'sconce', -3.37, 1.32, -2.265, Math.PI / 2, [0.082, 0.154, 0.134]],
  ['次卧', '床头射灯 · 窗侧', 'sconce', -3.37, 1.32, -4.115, Math.PI / 2, [0.082, 0.154, 0.134]],
]
export const fixtureItems = fixtures.map(([room, name, type, x, y, z, angle, size]) => {
  const offset = type === 'sconce' ? 0.09 : 0
  return { room, name, size, position: [x + offset * Math.sin(angle), y, z + offset * Math.cos(angle)] }
})

export function addFixtures(parent, lamps) {
  const brass = new MeshLambertMaterial({ color: 0xb68850 })
  const ivory = new MeshLambertMaterial({ color: 0xece5d6 })
  const bronze = new MeshLambertMaterial({ color: 0x564536 })
  const glass = new MeshLambertMaterial({ color: 0xfff6dc, emissive: 0xffe3b2 })
  for (const [, name, type, x, y, z, angle, [width]] of fixtures) {
    const group = new Group()
    group.name = name
    group.position.set(x, y, z)
    group.rotation.y = angle
    parent.add(group)
    function part(geometry, material, u, v, w) {
      const mesh = new Mesh(geometry, material)
      mesh.position.set(u, v, w)
      group.add(mesh)
      return mesh
    }
    function drum(radius, h, material, u, v, w) {
      return part(new CylinderGeometry(radius, radius, h, 36), material, u, v, w)
    }
    function glow(u, v, w, power, range) {
      const lamp = new PointLight(0xffdeb0, power, range, 1.6)
      lamp.position.set(u, v, w)
      lamp.userData = { base: power, local: true }
      group.add(lamp)
      lamps.push(lamp)
    }
    if (type === 'disc') {
      const r = width / 2
      drum(r - 0.04, 0.045, ivory, 0, -0.0225, 0)
      drum(r, 0.039, ivory, 0, -0.059, 0)
      drum(r, 0.008, brass, 0, -0.08, 0)
      part(new SphereGeometry(1, 48, 16), glass, 0, -0.08, 0).scale.set(r - 0.011, 0.022, r - 0.011)
    } else if (type === 'spots') {
      part(new BoxGeometry(width, 0.035, 0.12), ivory, 0, -0.0175, 0)
      for (const u of [-0.163, 0.163]) {
        drum(0.057, 0.105, ivory, u, -0.087, 0)
        drum(0.057, 0.009, brass, u, -0.1435, 0)
        drum(0.046, 0.004, glass, u, -0.146, 0)
      }
      glow(0, -0.52, 0, 3.35, 2.85)
    } else if (type === 'strip') {
      part(new BoxGeometry(width, 0.01, 0.024), brass, 0, -0.005, 0)
      part(new BoxGeometry(width - 0.01, 0.005, 0.019), glass, 0, -0.0125, 0)
      for (const u of [-width * 0.28, width * 0.28]) glow(u, -0.12, 0, 0.15, 0.94)
    } else {
      drum(0.041, 0.018, ivory, 0, 0, 0.009).rotation.x = Math.PI / 2
      drum(0.009, 0.08, ivory, 0, 0, 0.055).rotation.x = Math.PI / 2
      const tilt = -0.27
      function barrel(radius, h, offset, mat) {
        drum(radius, h, mat, 0, -offset * Math.cos(tilt), 0.1 - offset * Math.sin(tilt)).rotation.x =
          tilt
      }
      barrel(0.038, 0.115, 0, ivory)
      barrel(0.032, 0.004, 0.058, bronze)
      barrel(0.023, 0.002, 0.06, glass)
      const beam = new SpotLight(0xffe2b9, 1.25, 1.65, 0.73, 0.78, 1.5)
      beam.position.set(0, -0.065, 0.118)
      beam.target.position.set(0, -1, 0.38)
      beam.userData = { base: 1.25, local: true }
      group.add(beam, beam.target)
      lamps.push(beam)
    }
  }
  return glass
}
