import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Shape,
  Path,
  ExtrudeGeometry,
  Mesh,
  MeshLambertMaterial,
  PointLight,
  SphereGeometry,
  SpotLight,
} from 'three'

// Mounting coordinates in metres. Local +Z points away from the wall.
const fixtures = [
  ['餐厅', '椭圆光环吊灯', 'oval', -1.498, 2.8, 1.924, 0, [1.06, 0.36, 0.75]],
  ['过道', '过道柔光大顶灯', 'disc', -0.143, 2.8, -0.138, 0, [0.5, 0.5, 0.102], 4.6],
  ['餐厅', '酒柜底部台面灯带', 'counter', -1.648, 1.558, 4.079, 0, [2.096, 0.024, 0.015]],
  ['餐厅', '酒柜上层灯带', 'wine', -1.648, 2.662, 4.081, 0, [2.09, 0.024, 0.015]],
  ['餐厅', '酒柜中层灯带', 'wine', -1.648, 2.296, 4.081, 0, [2.09, 0.024, 0.015]],
  ['餐厅', '酒柜下层灯带', 'wine', -1.92, 1.926, 4.081, 0, [1.54, 0.024, 0.015]],
  ['客厅', '沙发吊顶灯带', 'cove', 1.96, 2.578, 1.265, 0, [3.17, 0.024, 0.015]],
  ['客厅', '悬浮电视柜底灯带', 'floor', 1.93, 0.228, 3.983, 0, [3.13, 0.024, 0.015]],
  ['卫浴', '淋浴区吸顶灯', 'disc', -2.91, 2.8, -0.05, 0, [0.31, 0.31, 0.102], 2.1],
  ['卫浴', '马桶区吸顶灯', 'disc', -2.025, 2.8, -0.05, 0, [0.24, 0.24, 0.102], 1.6],
  ['厨房', '厨房长条平板灯', 'panel', -3.79, 2.8, 1.26, Math.PI / 2, [1.1, 0.265, 0.068]],
  ['阳台', '洗衣区吸顶灯', 'disc', -4.38, 2.8, -0.72, 0, [0.37, 0.37, 0.102], 3.4],
  ['阳台', '窗边休闲区吸顶灯', 'disc', 4.52, 2.8, 2.56, 0, [0.4, 0.4, 0.102]],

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
  for (const [, name, type, x, y, z, angle, [width], power] of fixtures) {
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
    if (type === 'oval') {
      // Continuous opal lens below a narrow champagne-coloured rim.
      function oval(rx, rz, band, depth, y, material) {
        const outer = new Shape()
        outer.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false)
        const inner = new Path()
        inner.absellipse(0, 0, rx - band, rz - band, 0, Math.PI * 2, true)
        outer.holes.push(inner)
        const ring = new ExtrudeGeometry(outer, {
          depth,
          curveSegments: 64,
          bevelEnabled: true,
          bevelSize: 0.0015,
          bevelThickness: 0.0015,
          bevelSegments: 2,
        })
        part(ring, material, 0, y, 0).rotation.x = Math.PI / 2
      }
      const champagne = new MeshLambertMaterial({ color: 0xc6a16a })
      part(new BoxGeometry(0.77, 0.03, 0.068), ivory, 0, -0.015, 0)
      for (const side of [-1, 1]) {
        for (const depth of [-1, 1]) {
          const cord = drum(0.0016, 0.697, bronze, side * 0.346, -0.368, depth * 0.062)
          cord.rotation.x = depth * -0.174
          drum(0.005, 0.014, champagne, side * 0.346, -0.708, depth * 0.122)
        }
      }
      oval(0.5285, 0.1785, 0.031, 0.021, -0.714, champagne)
      oval(0.526, 0.176, 0.026, 0.0125, -0.736, glass)
    } else if (type === 'disc') {
      const r = width / 2
      drum(r - 0.04, 0.045, ivory, 0, -0.0225, 0)
      drum(r, 0.039, ivory, 0, -0.059, 0)
      drum(r, 0.008, brass, 0, -0.08, 0)
      part(new SphereGeometry(1, 48, 16), glass, 0, -0.08, 0).scale.set(r - 0.011, 0.022, r - 0.011)
      if (power) glow(0, -0.51, 0, power, 2.7)
    } else if (type === 'panel') {
      part(new BoxGeometry(width, 0.056, 0.265), ivory, 0, -0.028, 0)
      part(new BoxGeometry(width - 0.026, 0.012, 0.239), glass, 0, -0.062, 0)
      // Cabinet and cooker hood diffusers are already in the original mesh.
      glow(-1.09, -1.32, -0.31, 0.61, 1.18)
      glow(0.57, -1.29, -0.93, 0.53, 1.13)
    } else if (type === 'spots') {
      part(new BoxGeometry(width, 0.035, 0.12), ivory, 0, -0.0175, 0)
      for (const u of [-0.163, 0.163]) {
        drum(0.057, 0.105, ivory, u, -0.087, 0)
        drum(0.057, 0.009, brass, u, -0.1435, 0)
        drum(0.046, 0.004, glass, u, -0.146, 0)
      }
      glow(0, -0.52, 0, 3.35, 2.85)
    } else if (['strip', 'wine', 'cove', 'floor', 'counter'].includes(type)) {
      part(new BoxGeometry(width, 0.01, 0.024), brass, 0, -0.005, 0)
      part(new BoxGeometry(width - 0.01, 0.005, 0.019), glass, 0, -0.0125, 0)
      if (type === 'counter') {
        for (const u of [-0.7, 0, 0.7]) glow(u, -0.135, 0.04, 0.255, 1.04)
      } else if (type === 'wine') {
        for (const u of [-0.26 * width, 0.26 * width]) glow(u, -0.11, -0.03, 0.085, 0.68)
      } else if (type === 'cove') {
        for (const u of [-0.97, 0, 0.97]) glow(u, -0.24, 0, 0.43, 1.78)
      } else if (type === 'strip') {
        for (const u of [-width * 0.28, width * 0.28]) glow(u, -0.12, 0, 0.15, 0.94)
      }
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
