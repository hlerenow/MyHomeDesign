import { BufferGeometry, LineBasicMaterial, LineSegments, Vector3, MathUtils } from 'three'
import layout from './layout.json'

export const duration = 13
const smooth = MathUtils.smoothstep
const ranges = new WeakMap()

// The exporter concatenates triangle soups by material. Cut only where no
// vertex crosses a boundary, keeping each physical component intact.
function islands(geometry) {
  if (ranges.has(geometry)) return ranges.get(geometry)
  const a = geometry.attributes.position.array
  const last = new Map()
  function key(i) {
    return (
      (Math.round(a[i] * 4000) * 65536 + Math.round(a[i + 1] * 4000)) * 65536 +
      Math.round(a[i + 2] * 4000)
    )
  }
  for (let i = 0; i < a.length; i += 3) last.set(key(i), i)
  const parts = []
  let end = 0,
    start = 0
  const point = new Vector3()
  let lo = new Vector3(Infinity, Infinity, Infinity),
    hi = lo.clone().negate()
  for (let i = 0; i < a.length; i += 3) {
    end = Math.max(end, last.get(key(i)))
    point.fromArray(a, i)
    lo.min(point)
    hi.max(point)
    if (i < end || (i + 3) % 9) continue
    parts.push({ start, end: i + 3, center: lo.clone().lerp(hi, 0.5), span: hi.clone().sub(lo) })
    start = i + 3
    lo.setScalar(Infinity)
    hi.setScalar(-Infinity)
  }
  ranges.set(geometry, parts)
  return parts
}

function motion(layer, mesh, part) {
  const { center, span } = part
  const { x, y, z } = center.clone().applyMatrix4(mesh.matrixWorld)
  const wave = MathUtils.clamp(0.5 + 0.061 * x + 0.039 * z, 0, 1)
  const base = layer === 'floor' && !mesh.name.includes('羊毛')
  const wall = layer === 'walls' || mesh.name === '米白灰泥'
  const door = layer === 'doors'
  const size = Math.max(span.x, span.y, span.z)
  let at, seconds, drop
  if (base) {
    at = wave * 1.55 + (y > 0 ? 0.38 : 0)
    seconds = 0.93
    drop = -0.65
  } else if (wall) {
    at = 1.94 + wave * 3.05
    seconds = 1.34
    drop = 2.5
  } else if (door) {
    at = 4.65 + wave * 1.32
    seconds = 1.05
    drop = 1.45
  } else {
    // Bring larger pieces in first, followed by fittings and accessories.
    const detail = 1 - smooth(size, 0.1, 1.25)
    at = 5.5 + wave * 3.38 + detail * 1.64 + Math.max(0, y) * 0.33
    seconds = 1.15 - detail * 0.32
    drop = 1.72 - detail * 0.79
  }
  return {
    ...part,
    at,
    seconds,
    drop,
    dx: x * (base ? 0.04 : wall ? 0.12 : 0.06),
    dz: z * (base ? 0.04 : wall ? 0.12 : 0.06),
  }
}

function blueprint() {
  const points = []
  for (const [a, b, c, d] of layout.walls) {
    for (const [x, z] of [
      [a, b],
      [c, b],
      [c, b],
      [c, d],
      [c, d],
      [a, d],
      [a, d],
      [a, b],
    ])
      points.push(new Vector3(x, 0.057, z))
  }
  const lines = new LineSegments(
    new BufferGeometry().setFromPoints(points),
    new LineBasicMaterial({ transparent: true, depthWrite: false }),
  )
  return lines
}

export function startAssembly(scene, layers) {
  const groups = [],
    extras = []
  scene.updateMatrixWorld(true)
  for (const layer of ['floor', 'walls', 'doors', 'inside', 'main']) {
    for (const mesh of layers[layer].children) {
      if (!mesh.visible) continue
      if (!mesh.userData.assembledPart) {
        extras.push(mesh)
        continue
      }
      const positions = mesh.geometry.attributes.position
      const parts = islands(mesh.geometry).map((part) => motion(layer, mesh, part))
      groups.push({
        positions,
        parts,
        original: positions.array.slice(),
        mesh,
        cull: mesh.frustumCulled,
      })
      mesh.frustumCulled = false
    }
  }
  const lines = blueprint()
  scene.add(lines)
  function frame(time, night) {
    lines.material.color.set(night ? 0x82eaff : 0xaf6d31)
    lines.material.opacity = (1 - smooth(time, 2.6, 5.65)) * 0.9
    lines.geometry.setDrawRange(
      0,
      2 * Math.ceil((lines.geometry.attributes.position.count * smooth(time, 0, 1.35)) / 2),
    )
    for (const mesh of extras) mesh.visible = time >= 11.7
    for (const { parts, positions, original } of groups) {
      const a = positions.array
      let changed = false
      for (const part of parts) {
        const { start, end, at, seconds, center, drop, dx, dz } = part
        const t = smooth(time, at, at + seconds)
        if (t === part.previous) continue
        changed = true
        part.previous = t
        if (t === 0) {
          a.fill(0, start, end)
          continue
        }
        if (t === 1) {
          a.set(original.subarray(start, end), start)
          continue
        }
        const scale = 1 - (1 - t) ** 3
        const lift = (1 - t) ** 2
        const offsetX = center.x * (1 - scale) + dx * lift
        const offsetY = center.y * (1 - scale) + drop * lift
        const offsetZ = center.z * (1 - scale) + dz * lift
        for (let i = start; i < end; i += 3) {
          a[i] = original[i] * scale + offsetX
          a[i + 1] = original[i + 1] * scale + offsetY
          a[i + 2] = original[i + 2] * scale + offsetZ
        }
      }
      if (changed) positions.needsUpdate = true
    }
  }
  function dispose() {
    for (const { positions, original, mesh, cull } of groups) {
      positions.array.set(original)
      positions.needsUpdate = true
      mesh.frustumCulled = cull
    }
    for (const mesh of extras) mesh.visible = true
    scene.remove(lines)
    lines.geometry.dispose()
    lines.material.dispose()
  }
  return { time: 0, paused: false, frame, dispose }
}
