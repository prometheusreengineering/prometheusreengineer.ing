// One light per game, in an even frame around the words: a grid with a window in its middle.

import { clamp } from './motion.ts'

export type Light = { x: number; y: number }
export type Frame = { lights: Light[]; size: number }

/**
 * Places `count` lights in a frame around `text` (its width and height), inside an area of `width` by `height`. Of all the grids
 * that come out at that many, it takes the one that leaves the text `room` on every side, then the most even one. They
 * go around the text from the top, clockwise.
 */
export function frameOfLights(count: number, width: number, height: number, text: { width: number; height: number }, room: number): Frame {
  let best: { cost: number; cols: number; rows: number; a: number; b: number; gapX: number; gapY: number } | undefined
  for (let cols = 12; cols <= 110; cols++) {
    // `a` columns on each side and `b` rows above and below: 2·a·rows + 2·b·(cols − 2a) lights.
    for (let a = 1; a <= 9; a++) {
      for (let b = 1; b <= 9; b++) {
        const rows = Math.ceil((count / 2 - b * (cols - 2 * a)) / a)
        if (cols <= 2 * a + 2 || rows <= 2 * b + 1) continue
        const spare = 2 * a * rows + 2 * b * (cols - 2 * a) - count
        const gapX = width / (cols - 1)
        const gapY = height / (rows - 1)
        const tight =
          Math.max(0, text.width + 2 * room - (width - 2 * (a - 1) * gapX)) + Math.max(0, text.height + 2 * room - (height - 2 * (b - 1) * gapY))
        const cost = tight * 20 + Math.abs(Math.log(gapX / gapY)) * 260 + spare * 30 - Math.min(gapX, gapY) * 2 + Math.abs(a - b) * 6
        if (!best || cost < best.cost) best = { cost, cols, rows, a, b, gapX, gapY }
      }
    }
  }
  if (!best) return { lights: [], size: 0 }
  const { cols, rows, a, b, gapX, gapY } = best
  const spots: (Light & { turn: number })[] = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (col >= a && col < cols - a && row >= b && row < rows - b) continue
      const angle = Math.atan2(row / rows - 0.5, col / cols - 0.5)
      spots.push({ x: col * gapX, y: row * gapY, turn: (angle + Math.PI * 2.5) % (Math.PI * 2) })
    }
  }
  spots.sort((p, q) => p.turn - q.turn)
  return { lights: spots.slice(0, count), size: Math.max(3, Math.min(11, Math.min(gapX, gapY) * 0.44)) }
}

/** The canvas reaches this far past the frame (app.css), for the halves of the outermost lights. */
const EDGE = 6
/** Draws the lights, `lit` of them on (the next one partly), red for a game that failed. One picture: an element for each was too slow. */
export function drawLights(canvas: HTMLCanvasElement, { lights, size }: Frame, failed: boolean[], lit: number) {
  const context = canvas.getContext('2d')
  if (!context) return
  const scale = window.devicePixelRatio || 1
  const [width, height] = [Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale)]
  // Setting its size clears a canvas and gives it new memory, so only when it changed.
  if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height]
  context.clearRect(0, 0, width, height)
  const side = Math.max(1, Math.round(size * scale))
  const style = getComputedStyle(canvas)
  const [pass, fail] = [style.getPropertyValue('--pass'), style.getPropertyValue('--fail')]
  lights.forEach(({ x, y }, k) => {
    context.globalAlpha = clamp(lit - k, 0.1)
    context.fillStyle = failed[k] ? fail : pass
    context.fillRect(Math.round((x + EDGE) * scale - side / 2), Math.round((y + EDGE) * scale - side / 2), side, side)
  })
}
