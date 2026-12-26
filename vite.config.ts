import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

/** Kept at the top of every script, minified or not. */
const banner = '/*! The Prometheus Reengineering website, Copyright (c) 2026 Prometheus Reengineering. AGPL-3.0-or-later, with additional terms: https://github.com/prometheusreengineering/prometheusreengineer.ing/blob/main/NOTICE.md */'

export default defineConfig({
  plugins: [svelte()],
  // 404.html is a page of its own; the Worker's 404s show it.
  build: { rolldownOptions: { input: ['index.html', '404.html'], output: { postBanner: banner } } },
})
