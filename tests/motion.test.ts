// The parts that move, away from the page: the lights' frame and the endless columns.
import { describe, expect, it, vi } from 'vitest'
import { endlessColumns } from '../src/lib/columns.ts'
import { burn } from '../src/lib/fire.ts'
import { drawLights, frameOfLights } from '../src/lib/lights.ts'
import { dial } from '../src/lib/motion.ts'
import { done, sceneAt, starts } from '../src/lib/stage.ts'

describe('the lights', () => {
  it('are as many as the games, each in its own place, and leave the words alone', () => {
    const text = { width: 660, height: 300 }
    const [width, height] = [1368, 768]
    for (const count of [420, 575, 576, 577, 640, 901]) {
      const { lights, size } = frameOfLights(count, width, height, text, 56)
      expect(lights).toHaveLength(count)
      expect(new Set(lights.map(({ x, y }) => `${x} ${y}`)).size).toBe(count)
      expect(size).toBeGreaterThanOrEqual(3)
      for (const { x, y } of lights) {
        expect(x >= 0 && x <= width + 0.01 && y >= 0 && y <= height + 0.01).toBe(true)
        const clear = Math.max(Math.abs(x - width / 2) - text.width / 2, Math.abs(y - height / 2) - text.height / 2) - size / 2
        expect(clear, `${count} lights`).toBeGreaterThan(40)
      }
    }
  })

  it('trace the rectangle clockwise from its top left corner, straight across at every point', () => {
    const { lights } = frameOfLights(576, 1368, 768, { width: 660, height: 300 }, 56)
    const quarter = (k: number) => lights[Math.floor(lights.length * k)]
    expect(lights[0]).toMatchObject({ x: 0, y: 0, from: 0 })
    expect(quarter(0.25).x).toBeGreaterThan(900)
    expect(quarter(0.5).y).toBeGreaterThan(500)
    expect(quarter(0.75).x).toBeLessThan(400)
    for (const { from, line } of lights) {
      const across = lights.slice(from, from + line)
      expect(across.every((light) => light.from === from && light.line === line)).toBe(true)
      expect(Math.min(new Set(across.map(({ x }) => x)).size, new Set(across.map(({ y }) => y)).size)).toBe(1)
    }
  })
})

describe('the lights\' picture', () => {
  it('has each light once, lit up to where the scroll is, red where a game failed', () => {
    const canvas = document.createElement('canvas')
    canvas.style.cssText = '--pass: green; --fail: red'
    document.body.replaceChildren(canvas)
    const drawn: { color: string; alpha: number; at: string }[] = []
    const context = { globalAlpha: 1, fillStyle: '', clearRect: () => {}, fillRect: (x: number, y: number) => drawn.push({ color: context.fillStyle, alpha: context.globalAlpha, at: `${x} ${y}` }) }
    const getContext = vi.spyOn(canvas, 'getContext').mockReturnValue(context as unknown as GPUCanvasContext)
    const frame = frameOfLights(576, 1368, 768, { width: 660, height: 300 }, 56)
    drawLights(canvas, frame, frame.lights.map((_, k) => k === 3), frame.lights[100].from + frame.lights[100].line / 2)
    expect(getContext).toHaveBeenCalled()
    expect(new Set(drawn.map(({ at }) => at)).size).toBe(576)
    expect(drawn.flatMap(({ color }, k) => (color === 'red' ? [k] : []))).toEqual([3])
    const { from, line } = frame.lights[100]
    expect(drawn.map(({ alpha }) => alpha)).toEqual(frame.lights.map((_, k) => (k < from ? 1 : k < from + line ? 0.5 : 0.1)))
  })
})

describe('the fire', () => {
  it('starts in the middle, and every row gets wider as it rises, the lowest too', () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 900
    let rows = new Map<number, number>()
    const context = { fillStyle: '', clearRect: () => {}, fillRect: (_: number, y: number) => rows.set(y, (rows.get(y) ?? 0) + 1) }
    vi.spyOn(canvas, 'getContext').mockReturnValue(context as unknown as GPUCanvasContext)
    const lowest = [0, 0.03, 0.06, 0.15, 1].map((risen) => {
      rows = new Map()
      burn(canvas, risen, 2)
      return rows.get(Math.max(...rows.keys())) ?? 0
    })
    expect(lowest[0]).toBe(0)
    for (let k = 1; k < lowest.length; k++) expect(lowest[k]).toBeGreaterThan(lowest[k - 1])
  })
})

describe('the columns', () => {
  const make = () => {
    const wall = document.createElement('div')
    wall.innerHTML = '<ul><li><a class="item" href="#a">a</a></li></ul><ul><li></li></ul>'
    for (const ul of wall.children) Object.defineProperty(ul, 'scrollHeight', { value: 2000 })
    document.body.replaceChildren(wall)
    const columns = endlessColumns(wall)
    columns.measure()
    columns.move(2, 0)
    columns.rest()
    const at = () => [...wall.children].map((ul) => 0 - 1000 * Number((ul as HTMLElement).style.getPropertyValue('--at')))
    return { wall, columns, at }
  }

  it('move by themselves, one up and the next down, and start over without a jump', () => {
    const { columns, at } = make()
    columns.move(2, 0)
    columns.move(2, 50)
    const [up, down] = at()
    expect(up).toBeLessThan(0)
    // The other way, from the end of its first list.
    expect(down).toBeGreaterThan(-1000)
    expect(down).toBeLessThan(-900)
    for (let time = 100; time < 200_000; time += 50) {
      columns.move(2, time)
      for (const y of at()) expect(y <= 0 && y >= -1000).toBe(true)
    }
  })

  it('move faster with the scroll, and wait for the keyboard', () => {
    const { wall, columns, at } = make()
    columns.move(2, 0)
    columns.move(2, 50)
    const slow = -at()[0]
    columns.move(2.1, 100)
    expect(-at()[0] - slow).toBeGreaterThan(5 * slow)
    wall.querySelector('a')!.focus()
    for (let time = 150; time < 5000; time += 50) columns.move(2.1, time)
    const held = at()[0]
    columns.move(2.1, 5050)
    expect(at()[0]).toBeCloseTo(held, 0)
  })

  it('bring a focused tile into the wall, the first of a list too', () => {
    const { wall, columns, at } = make()
    const item = wall.querySelector('li')!
    const rect = (top: number, height: number) => () => ({ top, bottom: top + height, height }) as DOMRect
    wall.getBoundingClientRect = rect(100, 700)
    Object.defineProperty(wall, 'clientHeight', { value: 700 })
    Object.defineProperties(item, { offsetTop: { value: 800, configurable: true }, offsetHeight: { value: 200 } })
    item.getBoundingClientRect = rect(-500, 200)
    columns.reveal(wall.querySelector('a')!)
    expect(at()[0]).toBe(-550)
    Object.defineProperty(item, 'offsetTop', { value: 0 })
    columns.reveal(wall.querySelector('a')!)
    expect(at()[0]).toBe(0)
  })
})

describe('a dial', () => {
  it('moves a paused animation, and leaves the style attribute alone', () => {
    const element = document.createElement('p')
    const animation = { currentTime: 0, pause: vi.fn(), cancel: vi.fn() }
    element.animate = vi.fn(() => animation as unknown as Animation)
    vi.stubGlobal('CSS', { registerProperty: () => {} })
    const turned = dial(element, '--in')
    expect(element.animate).toHaveBeenCalledWith({ '--in': ['0', '1'] }, { duration: 1000, fill: 'both' })
    expect(animation.pause).toHaveBeenCalled()
    turned.set(0.25)
    expect(animation.currentTime).toBe(250)
    expect(element.hasAttribute('style')).toBe(false)
    turned.drop()
    expect(animation.cancel).toHaveBeenCalled()
  })

  it('sets the style where variables cannot be animated', () => {
    const element = document.createElement('p')
    const [number, word] = [dial(element, '--in'), dial(element, 'visibility', 'hidden', 'visible')]
    number.set(0.25)
    word.set(0)
    expect([element.style.getPropertyValue('--in'), element.style.visibility]).toEqual(['0.2500', 'hidden'])
    word.set(1)
    expect(element.style.visibility).toBe('visible')
    number.drop()
    expect(element.style.getPropertyValue('--in')).toBe('')
  })
})

describe('the stage', () => {
  it('rests on every scene, and is between two only while one changes into the other', () => {
    for (let k = 1; k <= 6; k++) {
      expect(sceneAt(starts(k), 7)).toBe(k - 1)
      expect(sceneAt((starts(k) + done(k)) / 2, 7)).toBeCloseTo(k - 0.5)
      expect(sceneAt(done(k) + 0.001, 7)).toBe(k)
    }
    expect(sceneAt(-1, 7)).toBe(0)
    expect(sceneAt(100, 7)).toBe(6)
  })
})
