// The wall of cosmetics: columns that never end, every other one going down. Each has its list twice and starts over
// halfway. They move slowly by themselves and faster with the scroll, and wait under the pointer or the keyboard's focus.

import { clamp, dial } from './motion.ts'

const wrap = (x: number, n: number) => ((x % n) + n) % n

export function endlessColumns(wall: HTMLElement) {
  const hovers = window.matchMedia('(hover: hover)').matches
  const columns = ([...wall.children] as HTMLElement[]).map((element, k) => {
    // Hundredths of the window's width a second.
    const speed = (3.2 + (k % 3) * 0.6) * (k % 2 ? -1 : 1)
    return { element, speed, size: 1, at: 0, now: speed, turn: dial(element, '--at') }
  })
  let clock = 0
  let was: number | undefined
  /** How far through its list a column is (--at in app.css). */
  const place = (column: (typeof columns)[number]) => column.turn.set(wrap(column.at, column.size) / column.size)

  return {
    measure() {
      for (const column of columns) column.size = column.element.scrollHeight / 2 || 1
    },
    /** `pos` is the page's place among the scenes: the columns also move as it changes. */
    move(pos: number, time: number) {
      const passed = clamp((time - clock) / 1000, 0, 0.05)
      const push = was === undefined ? 0 : (pos - was) * window.innerWidth * 0.45
      clock = time
      was = pos
      const waiting = wall.querySelector(hovers ? '.item:hover, .item:focus-visible' : '.item:focus-visible')
      for (const column of columns) {
        column.now += ((waiting ? 0 : column.speed) - column.now) * Math.min(1, passed * 5)
        column.at += ((column.now * window.innerWidth) / 100) * passed + Math.sign(column.speed) * push
        place(column)
      }
    },
    /** Out of view: the next move isn't counted from here. */
    rest() {
      was = undefined
    },
    drop() {
      for (const column of columns) column.turn.drop()
    },
    /** Brings a tile that has the focus into the wall. */
    reveal(tile: Element) {
      const item = tile.closest('li')
      const column = columns.find(({ element }) => element === item?.parentElement)
      if (!item || !column) return
      column.now = 0
      const frame = wall.getBoundingClientRect()
      const box = item.getBoundingClientRect()
      // With some room to spare, so the outline around it shows too.
      if (box.top >= frame.top + 8 && box.bottom <= frame.bottom - 8) return
      // Never before the start of the list: that would show the end of its copy, with the tile a whole round away.
      column.at = Math.max(0, item.offsetTop - (wall.clientHeight - item.offsetHeight) / 2)
      place(column)
    },
  }
}
