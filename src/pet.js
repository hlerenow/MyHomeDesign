import { Raycaster, Vector3 } from 'three'
import { home, makeBed, makeBichon } from './bichon'

// Sample the same floor and door clearances as the tour, reserving both table positions.
function navigation(canStand) {
  function clear(x, z) {
    if (x > 0.58 && x < 3.43 && z > 0.68 && z < 2.17) return false
    if (x > 3.71 && x < 4.77 && ((z < 1.22 && z > 0.69) || (z > 2.19 && z < 3.25))) return false
    if (Math.hypot(x - 4.19, z - 2.055) < 0.46 || Math.hypot(x - 4.29, z - 3.385) < 0.46) return false
    for (const dx of [-0.085, 0.085])
      for (const dz of [-0.085, 0.085]) if (!canStand(x + dx, z + dz)) return false
    return true
  }
  const cells = [],
    grid = new Map()
  for (let i = -100; i <= 8; i++)
    for (let j = -60; j <= 31; j++) {
      const x = home[0] + i * 0.1,
        z = home[1] + j * 0.1,
        key = i * 128 + j
      if (!clear(x, z)) continue
      const cell = { x, z, links: [] }
      for (const n of [grid.get(key - 128), grid.get(key - 1)])
        if (n) {
          cell.links.push(n)
          n.links.push(cell)
        }
      grid.set(key, cell)
    }
  const start = grid.get(0)
  cells.push(start)
  start.connected = true
  for (const a of cells)
    for (const n of a.links)
      if (!n.connected) {
        n.connected = true
        cells.push(n)
      }
  function nearest(x, z) {
    let best,
      dist = Infinity
    for (const n of cells) {
      const d = (n.x - x) ** 2 + (n.z - z) ** 2
      if (d < dist) {
        best = n
        dist = d
      }
    }
    return best
  }
  function straight(a, b) {
    const steps = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.04)
    for (let i = 1; i < steps; i++)
      if (!clear(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false
    return true
  }
  return (pos, x, z) => {
    const first = nearest(pos.x, pos.z),
      end = nearest(x, z)
    const queue = [first],
      prev = new Map([[first, null]])
    for (const n of queue) {
      if (n === end) break
      for (const a of n.links)
        if (!prev.has(a)) {
          prev.set(a, n)
          queue.push(a)
        }
    }
    const path = []
    for (let n = end; n; n = prev.get(n)) path.push(n)
    const route = []
    let a = pos
    while (path.length) {
      let i = path.findIndex((n) => straight(a, n))
      if (i < 0) i = path.length - 1
      a = path[i]
      route.push(a)
      path.length = i
    }
    return route
  }
}

export function createPet(scene, layers, canStand) {
  const { root, pose, heart } = makeBichon(),
    bed = makeBed()
  layers.main.add(bed)
  scene.add(root)
  const pos = root.position,
    route = navigation(canStand)
  pos.set(home[0], 0.116, home[1])
  root.rotation.y = -1.12
  const stops = [
    [2.55, 2.83],
    [-1.91, 3.26],
    [0.21, 0.24],
    [2, -1.52],
    [-3.39, 1.25],
    [-1.04, -2.07],
    [0.23, -2.45],
    [-3.79, 3.33],
    home,
  ]
  let mode = 'free',
    path = [],
    last = 0,
    phase = 0,
    wait = 5,
    sleep = 0,
    joy = 0,
    first = true,
    goal = null
  function command(next) {
    if (next === 'pat') {
      joy = 2.3
      return
    }
    mode = next
    path = []
    wait = 0
    goal = null
    joy = 0
    if (mode === 'home') path = route(pos, ...home)
  }
  const status = () =>
    joy
      ? '开心摇尾巴'
      : mode === 'home'
        ? path.length
          ? '正在回窝'
          : '窝里打盹'
        : mode === 'follow'
          ? path.length
            ? '正在跟随'
            : '等你一起走'
          : path.length
            ? '四处散步'
            : '东张西望'
  const marker = new Vector3()
  function update(now, paused, player, yaw, camera, focused) {
    root.visible = !paused
    if (paused) {
      last = now
      return false
    }
    if (now - last < (joy || path.length || mode === 'follow' || (sleep > 0 && sleep < 1) ? 33 : 100))
      return false
    const dt = Math.min(0.25, (now - last) / 1000)
    last = now
    joy = Math.max(0, joy - dt)
    wait -= dt
    if (!joy && wait <= 0) {
      if (mode === 'free' && !path.length) {
        const options = stops.filter(([x, z]) => Math.hypot(pos.x - x, pos.z - z) > 1.7)
        const target = first ? stops[0] : options[Math.floor(Math.random() * options.length)]
        first = false
        path = route(pos, ...target)
      } else if (mode === 'follow' && player) {
        const x = player.x + 0.92 * Math.sin(yaw),
          z = player.z - 0.92 * Math.cos(yaw)
        if (!goal || Math.hypot(x - goal.x, z - goal.z) > 0.32) {
          goal = { x, z }
          path = route(pos, x, z)
        }
        wait = 0.45
      }
    }
    const settling = mode === 'home' && !path.length && !joy
    const resting = settling && Math.cos(root.rotation.y + 1.12) > 0.995
    sleep = Math.max(0, Math.min(1, sleep + (resting ? 1 : -1) * dt * 2.4))
    const target = path[0] || (mode === 'follow' && player)
    let moving = false
    if (!joy && !sleep) {
      const angle = target
        ? Math.atan2(target.x - pos.x, target.z - pos.z)
        : settling
          ? -1.12
          : root.rotation.y
      const error = angle - root.rotation.y,
        turn = Math.atan2(Math.sin(error), Math.cos(error))
      root.rotation.y += Math.sign(turn) * Math.min(Math.abs(turn), dt * 5)
      if (
        path.length &&
        (Math.abs(turn) < 0.75 || Math.hypot(target.x - pos.x, target.z - pos.z) < 0.001)
      ) {
        const dx = target.x - pos.x,
          dz = target.z - pos.z,
          d = Math.hypot(dx, dz)
        const step = Math.min(d, dt * (mode === 'free' ? 0.68 : 0.94))
        if (d > 0) {
          pos.x += (dx * step) / d
          pos.z += (dz * step) / d
          phase += step * 17
          moving = true
        }
        if (step === d) {
          path.shift()
          if (!path.length && mode === 'free') wait = 2 + Math.random() * 3
        }
      }
    }
    const rug =
      (pos.x > 0.6 && pos.x < 3.4 && pos.z > 1.49 && pos.z < 3.69) ||
      (pos.x > 3.58 && pos.z > 1.6 && pos.z < 3.84)
    const edge = Math.hypot((pos.x - home[0]) / 0.35, (pos.z - home[1]) / 0.24)
    pos.y = Math.max(rug ? 0.037 : 0.012, 0.116 * Math.min(1, (1.36 - edge) * 2))
    pose(now / 1000, phase, moving, sleep, joy > 0)
    marker.copy(pos)
    marker.y += 0.23
    marker.project(camera)
    return focused || (Math.abs(marker.x) < 1.35 && Math.abs(marker.y) < 1.35 && Math.abs(marker.z) < 1)
  }
  function hit(o, dir) {
    if (!root.visible) return
    const ray = new Raycaster(o, dir)
    const dogHit = ray
      .intersectObject(root)
      .find(({ object }) => object.material.depthWrite && object.parent !== heart)
    const bedHit = ray.intersectObject(bed).find(({ object }) => object.material.depthWrite)
    const hit = dogHit || bedHit
    if (!hit) return
    // Ignore taps through walls or furniture in first-person view.
    if (o.y < 2.8) {
      ray.far = hit.distance - 0.01
      for (const layer of [layers.walls, layers.doors, layers.main, layers.inside]) {
        if (
          ray
            .intersectObject(layer)
            .some(
              ({ object }) => object.visible && object.parent !== bed && !object.material.transparent,
            )
        )
          return
      }
    }
    return dogHit ? 'pat' : 'home'
  }
  return {
    root,
    heart,
    command,
    hit,
    update,
    status,
    state: () => ({ mode, status: status(), position: pos.toArray(), sleep }),
  }
}
