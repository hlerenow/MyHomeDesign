// Nearby components follow similar paths. The destination fixes the direction
// and bend, so scrubbing or replaying always reproduces the same flight.
export function flightPath(x, z, reach, height, variation = 0) {
  const bend = Math.sin(1.3 * x - 1.7 * z + variation)
  const angle = Math.atan2(z, x) + bend * 0.84
  const distance = reach * (1 + 0.16 * Math.cos(x + z + variation))
  return { dx: Math.cos(angle) * distance, dz: Math.sin(angle) * distance, height, bend }
}

// Reuse a scratch object per frame, including for the thousands of small parts.
export function sampleFlight(out, path, t) {
  const remaining = 1 - t
  const travel = remaining * remaining
  const arc = 4 * t * travel
  const curve = arc * path.bend * 0.48
  out.x = path.dx * travel - path.dz * curve
  out.z = path.dz * travel + path.dx * curve
  out.y = path.height * (travel + arc * 0.85)
  out.scale = 1 - remaining ** 5
  return out
}
