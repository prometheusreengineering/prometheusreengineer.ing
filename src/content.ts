// Everything the page says that is a fact about the projects, in one place, so the tests can check the links.

export const links = {
  loader: 'https://github.com/prometheusreengineering/prometheus-minecraft/releases/latest',
  github: 'https://github.com/prometheusreengineering',
  discord: 'https://discord.gg/BFDWmPfmXg',
  kofi: 'https://ko-fi.com/prometheusreengineering',
}

/** The page's sections the bar links to, in order, with their #anchors. */
export const sections = [
  { anchor: 'patches', label: 'Patches' },
  { anchor: 'tested', label: 'Tested' },
  { anchor: 'install', label: 'Install' },
  { anchor: 'questions', label: 'Questions' },
  { anchor: 'support', label: 'Support' },
] as const

/** A clip recorded in the client itself, and the frame shown before it plays (or instead of it, without motion). */
export type Clip = { src: string; poster: string }

const clip = (name: string): Clip => ({ src: `/clips/${name}.mp4`, poster: `/clips/${name}.jpg` })

/** Behind the home headline, one after another: a character wearing unlocked cosmetics in each client. */
export const montage: { client: string; clip: Clip }[] = [
  { client: 'Lunar Client', clip: clip('lunar-home') },
  { client: 'Dawn Client', clip: clip('dawn-home') },
  { client: 'Essential Mod', clip: clip('essential-home') },
]

/** The statement before the patches, lit word by word; the words from `accentFrom` on are in the accent. */
export const statement = { words: ['Every', 'cosmetic,', 'in', 'every', 'client', 'you', 'play.', 'For', 'nothing.'], accentFrom: 7 }

export const patches: { client: string; text: string; clip: Clip; href: string }[] = [
  {
    client: 'Lunar Client',
    text: 'Cosmetics, emotes, sprays, badges, Lunar+ colors, cloth cloaks and staff mods.',
    clip: clip('lunar-wardrobe'),
    href: 'https://github.com/prometheusreengineering/minecraft-lunar',
  },
  {
    client: 'Essential Mod',
    text: 'Cosmetics and emotes, including legacy ones Essential no longer sells.',
    clip: clip('essential-wardrobe'),
    href: 'https://github.com/prometheusreengineering/minecraft-essential',
  },
  {
    client: 'Dawn Client',
    text: 'Every cosmetic in its catalog.',
    clip: clip('dawn-wardrobe'),
    href: 'https://github.com/prometheusreengineering/minecraft-dawn',
  },
]

/**
 * The games each repository's CI starts every morning. The page reads them live from the badges (lib/stats.ts); these
 * are the numbers of December 2026, shown until that answers or when it can't.
 */
export type Suite = { name: string; repo: string; passed: number; games: number }
export const suites: Suite[] = [
  { name: 'Lunar Client', repo: 'minecraft-lunar', passed: 64, games: 64 },
  { name: 'Essential Mod', repo: 'minecraft-essential', passed: 70, games: 70 },
  { name: 'Dawn Client', repo: 'minecraft-dawn', passed: 75, games: 75 },
  { name: 'The loader', repo: 'prometheus-minecraft', passed: 146, games: 146 },
]
/** The unit tests of the same four repositories. */
export const unitTests = 349

/** Release downloads of the same four repositories on GitHub. */
export const downloads = 37235

export const steps = [
  { title: 'Put the loader in your mods folder', text: "Download one jar and drop it in your client's mods folder. That's the only thing you ever install." },
  { title: 'It finds your patches', text: 'It sees which clients you play and loads every patch that fits, even several at once, each checked against its hash.' },
  { title: 'It keeps itself up to date', text: 'Every launch fetches the latest patches from GitHub. If anything goes wrong, the game starts without them.' },
]

export const faq = [
  { q: 'Can other players see my cosmetics?', a: 'No. The unlock happens in your game only. To everyone else you look the same as before.' },
  { q: 'Is it safe?', a: 'Everything is open source, and the loader checks every patch against its published hash before it runs, so only the exact releases on GitHub ever load.' },
  { q: 'Will it crash my game?', a: 'No. If a client update moves something a patch needs, only that feature stays locked. If anything fails at startup, the game starts without the patches.' },
  { q: 'Can I get banned?', a: "Using a patch may go against a client's terms of service, and that risk is yours. We won't pretend otherwise." },
  { q: 'Does it cost anything?', a: "No. Not the loader, not the patches, not the tools. There's nothing to buy." },
  { q: 'How does it stay up to date?', a: 'Every launch, the loader asks GitHub for the latest patches. You never update anything by hand.' },
]

/** The tools, listed in the footer. */
export const tools: { name: string; href: string }[] = [
  { name: 'Asset viewer', href: 'https://assetviewer.prometheusreengineer.ing' },
  { name: 'Verity', href: 'https://github.com/prometheusreengineering/verity' },
  { name: 'Maven repository', href: 'https://maven.prometheusreengineer.ing' },
]
