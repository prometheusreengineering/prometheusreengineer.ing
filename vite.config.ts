import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [svelte()],
  // 404.html is a page of its own; the Worker's 404s show it.
  build: { rolldownOptions: { input: ['index.html', '404.html'] } },
})
