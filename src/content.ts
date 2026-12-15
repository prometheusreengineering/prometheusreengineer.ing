import type { IconName } from './lib/icons.ts'

// Everything the page says that is a fact about the projects, in one place, so the tests can check the links.

export const links = {
  loader: 'https://github.com/prometheusreengineering/prometheus-minecraft/releases/latest',
  github: 'https://github.com/prometheusreengineering',
  discord: 'https://discord.gg/BFDWmPfmXg',
  kofi: 'https://ko-fi.com/prometheusreengineering',
}

/** The page's sections, in order: fullPage.js anchors (the URL's #) and the navigation dots' tooltips. */
export const sections = [
  { anchor: 'home', label: 'Home' },
  { anchor: 'patches', label: 'Patches' },
  { anchor: 'tools', label: 'Tools' },
  { anchor: 'support', label: 'Support us' },
] as const

export const steps = [
  { title: 'Install it once', text: "Put the loader's jar in your client's mods folder. That's the only thing you ever install." },
  { title: 'It finds your patches', text: "It looks at what's installed and loads only the patches that fit, each checked against its hash." },
  { title: 'It stays up to date', text: 'Patches update themselves from GitHub. If anything goes wrong, the game starts without them.' },
]

export const patches: { client: string; unlocks: { name: string; icon: IconName }[]; href: string }[] = [
  {
    client: 'Lunar Client',
    unlocks: [{ name: 'Cosmetics', icon: 'shirt' }, { name: 'Emotes', icon: 'smile' }, { name: 'Sprays', icon: 'spray' }, { name: 'Badges', icon: 'award' }, { name: 'Lunar+ colors', icon: 'palette' }, { name: 'Cloth cloaks', icon: 'flag' }, { name: 'Staff mods', icon: 'shield' }],
    href: 'https://github.com/prometheusreengineering/minecraft-lunar',
  },
  {
    client: 'Essential Mod',
    unlocks: [{ name: 'Cosmetics', icon: 'shirt' }, { name: 'Emotes', icon: 'smile' }, { name: 'Legacy cosmetics', icon: 'archive' }],
    href: 'https://github.com/prometheusreengineering/minecraft-essential',
  },
  {
    client: 'Dawn Client',
    unlocks: [{ name: 'Cosmetics', icon: 'shirt' }],
    href: 'https://github.com/prometheusreengineering/minecraft-dawn',
  },
]

export const tools: { name: string; text: string; href: string; icon: IconName; action: string }[] = [
  {
    name: 'Asset viewer',
    text: 'Every Lunar, Dawn and Essential cosmetic in 3D, on your own skin, in the browser.',
    href: 'https://assetviewer.prometheusreengineer.ing',
    icon: 'cube',
    action: 'Open',
  },
  {
    name: 'Verity',
    text: 'Launch many Minecraft clients in parallel to test a mod on every version and loader.',
    href: 'https://github.com/prometheusreengineering/verity',
    icon: 'grid',
    action: 'GitHub',
  },
  {
    name: 'Maven repository',
    text: 'minecraft-lib, jsonproxy and verity-api, for your own builds.',
    href: 'https://maven.prometheusreengineer.ing',
    icon: 'package',
    action: 'Browse',
  },
]

/** What the support section lists as free: everything above. */
export const free = ['The loader', 'Patches for Lunar, Essential and Dawn', 'Asset viewer', 'Verity and the Maven repository']
