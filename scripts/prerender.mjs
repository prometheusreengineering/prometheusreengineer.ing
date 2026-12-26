// After `vite build`: writes the page's own text into dist/index.html, for search engines and link previews that don't
// run scripts, and so it shows before the script arrives. src/main.ts then takes that HTML over (hydrate).
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const outDir = `${root}node_modules/.prerender`
await build({ root, logLevel: 'warn', build: { ssr: 'src/prerender.ts', outDir, emptyOutDir: true, copyPublicDir: false, rolldownOptions: { input: `${root}src/prerender.ts` } } })
const { page } = await import(pathToFileURL(`${outDir}/prerender.js`).href)

const file = `${root}dist/index.html`
const html = await readFile(file, 'utf8')
const empty = '<div id="app"></div>'
if (!html.includes(empty)) throw new Error(`dist/index.html has no ${empty}`)
// Discord and others keep a picture for its address, so the address changes with the picture.
const version = createHash('sha1').update(await readFile(`${root}public/og.png`)).digest('hex').slice(0, 8)
const done = html.replace(empty, () => `<div id="app">${page()}</div>`).replaceAll('/og.png"', `/og.png?v=${version}"`)
await writeFile(file, done)
console.log(`dist/index.html: ${(done.length / 1024).toFixed(0)} kB with the page's text`)
