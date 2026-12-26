import { hydrate, mount } from 'svelte'
import '@fontsource-variable/inter'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import './app.css'
import App from './App.svelte'

const target = document.getElementById('app')!
// A build has the page's HTML in place (scripts/prerender.mjs); the dev server starts with none.
if (target.firstChild) hydrate(App, { target })
else mount(App, { target })
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#000000')
