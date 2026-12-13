// Local, clockwise course through the middle lanes of the virtual track.
export const course = []
for (let side of [1, -1]) {
  const z = 77 - side * 22
  for (let i = 1; i <= 7; i++) {
    let a = (i * Math.PI) / 7
    course.push({ x: 5 - side * 20.35 * Math.cos(a), z: z - side * 20.35 * Math.sin(a) })
  }
  for (let i = 1; i <= 5; i++) course.push({ x: 5 + side * 20.35, z: z + side * i * 8.8 })
}
export const lapStart = { sx: -15.35, sz: 55, yaw: 0.19 }
