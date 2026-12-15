import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// FULLPAGE_LICENSE reaches the bundle through envPrefix (import.meta.env.FULLPAGE_LICENSE): fullPage.js checks it in the
// browser, so it is public once built, like assetviewer's PRIMEUI_LICENSE.
export default defineConfig({
  plugins: [svelte()],
  envPrefix: ['VITE_', 'FULLPAGE_'],
})
