// World-space crossings between the plaza, front steps, gallery and western ramp.
import { heightAt } from './campus.js'
export const deck = 0.018
export const facade = -12
export const top = 1.44
export const stepDepth = 0.36
export const stairEnd = facade + 9 * stepDepth
export const onStairs = (x, z) => Math.abs(x) < 5.3 && z >= facade && z < stairEnd
export function ground(x, z) {
  if (x >= -16 && x < -14 && Math.abs(z - 6) < 2.5)
    return Math.max(0, Math.min(5, Math.ceil((-14 - x) / 0.3))) * 0.14
  if (z < -20.2 || z > 26 || Math.abs(x) > 27) return heightAt(x)
  if (z >= facade && z < stairEnd && Math.abs(x) <= 5.25)
    return deck + Math.min(9, Math.ceil((stairEnd - z) / stepDepth)) * 0.16
  if (Math.abs(x) < 5.25 && z < facade) return deck + top
  if (x >= -18.6 && x <= -5.67 && z >= facade && z <= -7) {
    if (z > -8.82 && x < -8.05) return deck + 0.03 + ((top - 0.03) * (x + 18.6)) / 10.55
    if (x >= -18.195) return deck + top
  }
  if (z >= 5 && z <= 25 && Math.abs(Math.abs(x) - 7.03) < 0.39) return deck + 0.046
  return deck
}
export function rails(k) {
  // Ends stay open at the top of the landing. These rails block feet, not the camera.
  for (const x of [-5.34, 0.52, 5.34]) k.block(x, -10.38, 0.085, 3.14)
  k.block(-13.325, -8.81, 10.58, 0.08)
  k.block(-12.175, -7.04, 12.95, 0.14)
  k.block(-5.73, -7.88, 0.09, 1.73)
  k.block(-18.195, -10.4, 0.09, 3.2)
  k.block(-5.65, -10.4, 0.09, 3.2)
}
