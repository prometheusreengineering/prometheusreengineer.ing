import { mount } from 'svelte'
import '@fontsource-variable/inter'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import 'fullpage.js/dist/fullpage.min.css'
import './app.css'
import App from './App.svelte'

mount(App, { target: document.getElementById('app')! })
