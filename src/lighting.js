import { Color } from 'three'

export function readNight() {
  try {
    return localStorage.getItem('qiguang-night') === 'true'
  } catch {
    return false
  }
}

export function lightScene({ sun, sky, lamps, scene, layers, night, top, projecting }) {
  const cinema = projecting && !top
  sun.color.set(night ? 0xa2baff : 16773071)
  sky.color.set(night ? 0x9cbafa : 16774372)
  sky.groundColor.set(night ? 0xb29a93 : 16768708)
  sun.intensity = cinema ? 0.1 : night ? 0.28 : top ? 2.46 : 1.143
  sky.intensity = cinema ? 0.45 : night ? 0.69 : top ? 1.23 : 1.498
  for (const lamp of lamps) {
    lamp.color.set(night ? 0xffbe82 : 16769718)
    lamp.intensity = lamp.userData.base * (cinema ? 0.183 : night ? 1.25 : top ? 0.822 : 1)
  }
  layers.scape.children[0].material.color.set(night ? 0x223461 : cinema ? 2499891 : 16775924)
  scene.background = top ? null : new Color(night ? 0x111c32 : cinema ? 3683641 : 15725294)
}
