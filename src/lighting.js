import { Color } from 'three'

export function readNight() {
  try {
    return localStorage.getItem('qiguang-night') === 'true'
  } catch {
    return false
  }
}

export function lightScene({ renderer, sun, sky, lamps, scene, layers, night, top, projecting }) {
  const cinema = projecting && !top
  const day = !night && !cinema
  // Keep indirect light restrained so white finishes retain their contrast.
  renderer.toneMappingExposure = day ? (top ? 0.86 : 0.91) : cinema ? 0.984 : 1.075
  if (day) sun.position.set(8, top ? 11 : 4, 2)
  else sun.position.set(4, 10, 3)
  sun.color.set(night ? 0xa2baff : 0xffefcf)
  sky.color.set(night ? 0xb2c6f6 : cinema ? 0xfff4e4 : 0xfff4e3)
  sky.groundColor.set(night ? 0xb29a93 : cinema ? 0xffdec4 : 0xffe4c8)
  sun.intensity = cinema ? 0.1 : night ? 0.28 : top ? 2.37 : 1.53
  sky.intensity = cinema ? 0.45 : night ? 1.04 : top ? 1.01 : 1.17
  for (const lamp of lamps) {
    lamp.color.set(night ? 0xffcf99 : 0xffe2b9)
    const factor = cinema ? 0.14 : night ? 1.6 : top ? 0.69 : 0.88
    lamp.intensity = lamp.userData.base * factor
    lamp.userData.level = lamp.intensity
  }
  layers.scape.children[0].material.color.set(night ? 0x223461 : cinema ? 2499891 : 16775924)
  scene.background = top ? null : new Color(night ? 0x111c32 : cinema ? 3683641 : 15725294)
}
