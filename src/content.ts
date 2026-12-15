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
  { anchor: 'how', label: 'How it works' },
  { anchor: 'patches', label: 'Patches' },
  { anchor: 'tools', label: 'Tools' },
  { anchor: 'support', label: 'Support us' },
] as const

export const steps = [
  { title: 'Install it once', text: "Put the loader's jar in your client's mods folder. That's the only thing you ever install." },
  { title: 'It finds your patches', text: "It looks at what's installed and loads only the patches that fit, each checked against its hash." },
  { title: 'It stays up to date', text: 'Patches update themselves from GitHub. If anything goes wrong, the game starts without them.' },
]

export const patches = [
  {
    client: 'Lunar Client',
    title: 'Every cosmetic, emote, spray and badge',
    text: 'Plus Lunar+ colors, cloth cloaks and staff mods. What you equip is saved and comes back after a restart.',
    href: 'https://github.com/prometheusreengineering/minecraft-lunar',
  },
  {
    client: 'Essential Mod',
    title: 'Every cosmetic and emote',
    text: 'Including legacy cosmetics Essential no longer sells, kept in your outfits.',
    href: 'https://github.com/prometheusreengineering/minecraft-essential',
  },
  {
    client: 'Dawn Client',
    title: 'Every cosmetic in the catalog',
    text: "The whole of Dawn's catalog, in your game, on every version Dawn ships.",
    href: 'https://github.com/prometheusreengineering/minecraft-dawn',
  },
]

export const tools = [
  {
    name: 'Asset viewer',
    text: 'Every Lunar, Dawn and Essential cosmetic in 3D, on your own skin, in the browser.',
    href: 'https://assetviewer.prometheusreengineer.ing',
  },
  {
    name: 'Verity',
    text: 'Launch many Minecraft clients in parallel to test a mod on every version and loader.',
    href: 'https://github.com/prometheusreengineering/verity',
  },
  {
    name: 'Maven repository',
    text: 'minecraft-lib, jsonproxy and verity-api, for your own builds.',
    href: 'https://maven.prometheusreengineer.ing',
  },
]
