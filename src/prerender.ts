import { render } from 'svelte/server'
import App from './App.svelte'

/** The page's HTML as it is before its script runs: what scripts/prerender.mjs puts into index.html. */
export const page = () => render(App).body
