// A fire of squares, in the logo's colors, along the bottom of its canvas.

const colors: [upTo: number, color: string][] = [
  [0.3, '#f8f8f8'],
  [0.6, '#c8d8e8'],
  [0.88, '#7f90a3'],
  [Infinity, '#383848'],
]

/** Draws the fire as it is at `time` seconds, `risen` (0 to 1) of its full height. Small windows have it lower, in the middle. */
export function burn(canvas: HTMLCanvasElement, risen: number, time: number) {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width, height } = canvas
  const wide = width > 900
  // As many squares on a large screen as on an ordinary one, each larger.
  const gap = wide ? Math.max(20, width / 96) : 13
  const middle = width * (wide ? 0.76 : 0.5)
  const half = width * (wide ? 0.21 : 0.46)
  const tallest = height * (wide ? 0.92 : 0.25) * risen
  context.clearRect(0, 0, width, height)
  for (let x = middle - half; x < middle + half; x += gap) {
    const side = (x - middle) / half
    const lick = 0.5 + 0.28 * Math.sin(side * 9 + time * 1.7) + 0.22 * Math.sin(side * 17 - time * 2.6)
    const tall = tallest * Math.max(0, 1 - side * side) ** 1.3 * (0.62 + 0.38 * lick)
    // Only whole squares: the lowest row too starts in the middle and gets wider as the fire rises.
    for (let y = 0; y + gap <= tall; y += gap) {
      const heat = y / tall + Math.abs(side) * 0.45 + 0.1 * Math.sin(x * 0.11 + y * 0.07 - time * 3)
      context.fillStyle = colors.find(([upTo]) => heat < upTo)![1]
      context.fillRect(x, height - y - gap, gap * 0.56, gap * 0.56)
    }
  }
}
