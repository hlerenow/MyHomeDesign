import { flightPath, sampleFlight } from './flight'
import { Box3, BoxGeometry, InstancedMesh, Matrix4, MathUtils, Vector3 } from 'three'

// Each original plaster prism contributes twelve triangles. Adjacent prisms
// share vertices, so the material-island splitter would join entire rooms.
export function wallBlocks(scene, sources) {
  const blocks = []
  const v = new Vector3()
  for (const mesh of sources) {
    const attr = mesh.geometry.attributes.position
    for (let i = 0; i < attr.count; i += 36) {
      const bounds = new Box3()
      for (let j = i; j < i + 36; j++) bounds.expandByPoint(v.fromBufferAttribute(attr, j))
      bounds.applyMatrix4(mesh.matrixWorld)
      const size = bounds.getSize(new Vector3())
      const nx = Math.ceil(size.x / 1.12),
        ny = Math.ceil(size.y / 1.4),
        nz = Math.ceil(size.z / 1.12)
      size.divide(new Vector3(nx, ny, nz))
      for (let row = 0; row < ny; row++)
        for (let col = 0; col < nx; col++)
          for (let depth = 0; depth < nz; depth++) {
            const center = new Vector3(col + 0.5, row + 0.5, depth + 0.5).multiply(size).add(bounds.min)
            blocks.push({
              size,
              center,
              path: flightPath(center.x, center.z, 4.6, 1.9, blocks.length * 2.4),
              order: center.x * 1.2 + center.z * 0.9 + center.y * 2.9,
            })
          }
    }
  }
  blocks.sort((a, b) => a.order - b.order)
  const pieces = new InstancedMesh(new BoxGeometry(), sources[0].material, blocks.length)
  pieces.castShadow = pieces.receiveShadow = true
  pieces.frustumCulled = false
  scene.add(pieces)
  const matrix = new Matrix4()
  function frame(time) {
    pieces.visible = time < 4.6
    for (const mesh of sources) mesh.visible = !pieces.visible
    if (!pieces.visible) return
    pieces.count = 0
    const offset = {}
    for (let i = 0; i < blocks.length; i++) {
      const { size, center, path } = blocks[i]
      const start = 0.55 + (2.87 * i) / blocks.length
      if (time <= start) break
      const p = MathUtils.smoothstep(time, start, start + 1.16)
      const { scale, x, y, z } = sampleFlight(offset, path, p)
      matrix.makeScale(size.x * scale, size.y * scale, size.z * scale)
      matrix.setPosition(center.x + x, center.y + y, center.z + z)
      pieces.setMatrixAt(pieces.count++, matrix)
    }
    pieces.instanceMatrix.needsUpdate = true
  }
  function dispose() {
    for (const mesh of sources) mesh.visible = true
    scene.remove(pieces)
    pieces.geometry.dispose()
    pieces.dispose()
  }
  return { frame, dispose, count: blocks.length }
}
