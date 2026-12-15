import { Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three'

export const tricks = {
  paw: ['握握手', 3],
  roll: ['打个滚', 2.7],
  belly: ['等你揉肚子', 5],
  bow: ['伸懒腰', 2.5],
  jump: ['开心跳跳', 1.08],
}

export function floorHeight(x, z, home) {
  const rug = (x > 0.6 && x < 3.4 && z > 1.49 && z < 3.69) || (x > 3.58 && z > 1.6 && z < 3.84)
  const edge = Math.hypot((x - home[0]) / 0.35, (z - home[1]) / 0.24)
  return Math.max(rug ? 0.037 : 0.012, 0.116 * Math.min(1, (1.36 - edge) * 2))
}

// Use an unobstructed throw so the ball and the running dog have the same clear path.
export function createFetch(scene, root, mouth, clear, home) {
  const ball = new Group(),
    radius = 0.053
  const rubber = new MeshStandardMaterial({ color: 0xef582a, roughness: 0.6 })
  const stripe = new MeshStandardMaterial({ color: 0xffefa5 })
  ball.add(new Mesh(new SphereGeometry(radius, 32, 20), rubber))
  for (const side of [-1, 1]) {
    const ring = new Mesh(new TorusGeometry(0.05, 0.004, 8, 32), stripe)
    ring.position.z = side * 0.017
    ball.add(ring)
  }
  scene.add(ball)
  ball.visible = false
  const pos = root.position,
    origin = new Vector3(),
    dir = new Vector3(),
    end = new Vector3()
  let stage = '',
    clock = 0,
    distance = 0,
    run = 0,
    heading = 0
  function start() {
    origin.copy(pos)
    let best = -1
    for (let i = 0; i < 36; i++) {
      const angle = root.rotation.y + (i * Math.PI) / 18
      const x = Math.sin(angle),
        z = Math.cos(angle)
      let d = 0
      while (d < 2.2 && clear(pos.x + (d + 0.05) * x, pos.z + (d + 0.05) * z)) d += 0.05
      const score = d + 0.24 * Math.cos(angle - root.rotation.y)
      if (score > best) {
        best = score
        distance = d
        heading = angle
        dir.set(x, 0, z)
      }
    }
    if (distance < 0.62) return false
    end.copy(origin).addScaledVector(dir, distance)
    run = clock = 0
    stage = '瞄准小球'
    return true
  }
  function next(label) {
    stage = label
    clock = 0
  }
  function turn(angle, dt) {
    const diff = angle - root.rotation.y
    const delta = Math.atan2(Math.sin(diff), Math.cos(diff))
    root.rotation.y += Math.sign(delta) * Math.min(dt * 6, Math.abs(delta))
    return Math.abs(delta) <= dt * 6
  }
  function step(dt) {
    clock += dt
    let stride = 0,
      dip = 0
    if (stage === '瞄准小球') {
      if (turn(heading, dt)) {
        next('追球中')
        ball.position.copy(origin).addScaledVector(dir, 0.37)
        ball.position.y += 0.34
      }
    } else if (stage === '追球中') {
      const t = Math.min(1, clock / 0.88)
      ball.position.copy(origin).addScaledVector(dir, distance - (distance - 0.37) * (1 - t) ** 2)
      ball.position.y =
        floorHeight(ball.position.x, ball.position.z, home) +
        radius +
        0.29 * (1 - t) ** 4 +
        0.34 * Math.abs(Math.sin(Math.PI * 2 * t)) * (1 - t) ** 1.6
      ball.rotation.x = t * 13
      if (clock > 0.32) {
        stride = Math.min(dt * 1.16, distance - 0.22 - run)
        run += stride
        pos.copy(origin).addScaledVector(dir, run)
        if (run >= distance - 0.221 && t >= 1) next('捡起小球')
      }
    } else if (stage === '捡起小球') {
      dip = Math.min(1, clock / 0.36)
      if (dip === 1) next('叼球转身')
    } else if (stage === '叼球转身') {
      dip = Math.max(0, 1 - clock / 0.34)
      if (turn(heading + Math.PI, dt)) next('叼回来了')
    } else if (stage === '叼回来了') {
      stride = Math.min(run, dt * 1.02)
      run -= stride
      pos.copy(origin).addScaledVector(dir, run)
      if (run === 0) next('放下小球')
    } else if (stage === '放下小球') {
      // Turn back into the clear lane before placing the ball at the paws.
      if (turn(heading, dt)) next('送给你')
    } else if (stage === '送给你') {
      dip = Math.max(0, 1 - Math.abs(clock - 0.4) / 0.4)
      if (clock > 0.4) {
        ball.position.copy(origin).addScaledVector(dir, 0.22 + Math.min(0.22, (clock - 0.4) * 0.38))
        ball.position.y = floorHeight(ball.position.x, ball.position.z, home) + radius
        ball.rotation.x = 13 + (clock - 0.4) * 5
      }
      if (clock > 2.8) next('')
    }
    const carrying =
      ['叼球转身', '叼回来了', '放下小球'].includes(stage) || (stage === '送给你' && clock <= 0.4)
    ball.visible = !!stage && stage !== '瞄准小球'
    return { stride, dip, carrying }
  }
  return {
    ball,
    start,
    step,
    get stage() {
      return stage
    },
    carry() {
      mouth.getWorldPosition(ball.position)
    },
  }
}
