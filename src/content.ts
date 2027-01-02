// Everything the page says that is a fact about the projects, in one place, so the tests can check the links.

export const links = {
  loader: 'https://github.com/prometheusreengineering/prometheus/releases/latest',
  github: 'https://github.com/prometheusreengineering',
  source: 'https://github.com/prometheusreengineering/prometheusreengineer.ing',
  notices: 'https://github.com/prometheusreengineering/prometheusreengineer.ing/blob/main/NOTICE.md',
  discord: 'https://discord.gg/BFDWmPfmXg',
  kofi: 'https://ko-fi.com/prometheusreengineering',
  viewer: 'https://assetviewer.prometheusreengineer.ing/',
  badlion: 'https://github.com/prometheusreengineering/badlion/releases/latest',
}

/** Where to send a donation in crypto, shown under Support (the organization's GitHub profile links there). */
export const crypto = [
  { coin: 'BTC', address: 'bc1q6vk5dj48l4r5xhf0fmw9rlwxcw8u2xe6vdrgr9' },
  { coin: 'ETH', address: '0xeb74e8848dBB9e59778932D8e38DC52eEaCf9eAb' },
  { coin: 'LTC', address: 'ltc1q86x3jcrwseuhyt2m7z2krk5d88d2ww5ez60w00' },
] as const

/** The page's sections the bar links to, in order, with their #anchors. */
export const sections = [
  { anchor: 'patches', label: 'Patches' },
  { anchor: 'viewer', label: 'Viewer' },
  { anchor: 'tested', label: 'Tested' },
  { anchor: 'install', label: 'Install' },
  { anchor: 'questions', label: 'Questions' },
  { anchor: 'support', label: 'Support' },
] as const

/** A clip recorded in the client itself, and the frame shown before it plays (or instead of it, without motion). */
export type Clip = { src: string; poster: string }

// Imported, so the build names each after its content and browsers can keep it for a year (public/_headers).
const files = import.meta.glob<string>('./clips/*', { eager: true, query: '?url', import: 'default' })
const clip = (name: string): Clip => ({ src: files[`./clips/${name}.mp4`], poster: files[`./clips/${name}.jpg`] })

/** Behind the home headline, one after another: a character wearing unlocked cosmetics in each client. */
export const montage: { client: string; clip: Clip }[] = [
  { client: 'Lunar Client', clip: clip('lunar-home') },
  { client: 'Dawn Client', clip: clip('dawn-home') },
  { client: 'Essential', clip: clip('essential-home') },
  { client: 'PolyPlus', clip: clip('polyplus-home') },
  { client: 'LabyClient', clip: clip('labyclient-home') },
  { client: 'Badlion Client', clip: clip('badlion-home') },
]

/** The headline after home, lit word by word, a line for each sentence; the words from `accentFrom` on are in the accent. */
export const statement = { words: ['Every', 'cosmetic.', 'Every', 'client', 'you', 'play.', 'For', 'free.'], accentFrom: 6 }

/**
 * `menuAt` is where the wardrobe's character and menu are in its clip, from its left, kept in view where the clip is cut.
 * `standalone` is the release of a patch the loader doesn't install: it's downloaded and started on its own.
 */
export type Patch = { client: string; text: string; clip: Clip; menuAt: string; standalone?: string }
export const patches: Patch[] = [
  {
    client: 'Essential',
    text: 'Cosmetics and emotes, including legacy ones rotated out of the shop.',
    clip: clip('essential-wardrobe'),
    menuAt: '100%',
  },
  {
    client: 'Lunar Client',
    text: 'Cosmetics, emotes, sprays, badges, Lunar+ colors, cloth cloaks and staff mods.',
    clip: clip('lunar-wardrobe'),
    menuAt: '100%',
  },
  {
    client: 'Dawn Client',
    text: 'Cosmetics.',
    clip: clip('dawn-wardrobe'),
    menuAt: '82%',
  },
  {
    client: 'PolyPlus',
    text: 'Cosmetics and emotes, in OneClient or any other launcher.',
    clip: clip('polyplus-wardrobe'),
    menuAt: '45%',
  },
  {
    client: 'LabyClient',
    text: 'Cosmetics, emotes, every emote wheel page and the LabyMod+ badge.',
    clip: clip('labyclient-wardrobe'),
    menuAt: '6%',
  },
  {
    client: 'Badlion Client',
    text: 'Cosmetics and Premium+ features, such as the AFK emote. Windows, Minecraft 1.21.10.',
    clip: clip('badlion-wardrobe'),
    menuAt: '100%',
    standalone: links.badlion,
  },
]

/** A cosmetic on the wall: its page in Asset Viewer, and a picture of it taken there. */
export type Cosmetic = { name: string; client: string; href: string; picture: string }
// Never inlined: the script would carry the small ones to everyone, and these load only near the wall.
const pictures = import.meta.glob<string>('./cosmetics/*.webp', { eager: true, query: '?url&no-inline', import: 'default' })
/** `path` is the cosmetic's address in Asset Viewer; its picture has the same name as its last part. */
const cosmetic = (name: string, client: string, path: string): Cosmetic => ({
  name,
  client,
  href: links.viewer + path,
  picture: pictures[`./cosmetics/${path.split('/').at(-1)}.webp`],
})

/** The wall's columns. Only clients whose catalogs are public: Essential's and Badlion Client's are read from your own files. */
export const wall: Cosmetic[][] = [
  [
    cosmetic('Air Wings', 'Lunar Client', 'lunar/wings/air-wings'),
    cosmetic('4th July Hat', 'Dawn Client', 'dawn/hats/4th-july-hat'),
    cosmetic('Autumn Bunny', 'Lunar Client', 'lunar/pets/autumn-bunny'),
    cosmetic('Axolotl Bucket Hat', 'PolyPlus', 'polyplus/hats/axolotl-bucket-hat'),
    cosmetic('Astronaut (Gold)', 'Lunar Client', 'lunar/pets/astronaut-gold'),
    cosmetic('Autumn Leaf Wings', 'Lunar Client', 'lunar/wings/autumn-leaf-wings'),
  ],
  [
    cosmetic('Baby Dragon Wings (Red)', 'Lunar Client', 'lunar/wings/baby-dragon-wings-red'),
    cosmetic('Basic Gauntlet', 'PolyPlus', 'polyplus/gloves/basic-gauntlet'),
    cosmetic('Alligator', 'Lunar Client', 'lunar/pets/alligator'),
    cosmetic('Back Candy Cane', 'PolyPlus', 'polyplus/backpacks/back-candy-cane'),
    cosmetic('Alien', 'Lunar Client', 'lunar/pets/alien'),
    cosmetic('Alien Eyes', 'LabyClient', 'laby/headgear/alien-eyes'),
  ],
  [
    cosmetic('Arctic Fox', 'Lunar Client', 'lunar/pets/arctic-fox'),
    cosmetic('Alien Plushy', 'LabyClient', 'laby/back/alien-plushy'),
    cosmetic('Baby Crown', 'PolyPlus', 'polyplus/hats/baby-crown'),
    cosmetic('Angel Wings (Brown)', 'Lunar Client', 'lunar/wings/angel-wings-brown'),
    cosmetic('Baby Dragon', 'Lunar Client', 'lunar/pets/baby-dragon'),
    cosmetic('Angel Boots', 'Dawn Client', 'dawn/boots/angel-boots'),
  ],
  [
    cosmetic('Autumn Fox', 'Lunar Client', 'lunar/pets/autumn-fox'),
    cosmetic('Angel Wings 2025 (Pink)', 'Lunar Client', 'lunar/wings/angel-wings-2025-pink'),
    cosmetic('Air Tornado', 'Lunar Client', 'lunar/pets/air-tornado'),
    cosmetic('Angel', 'Lunar Client', 'lunar/pets/angel'),
    cosmetic('Acorn', 'Lunar Client', 'lunar/pets/acorn'),
    cosmetic('4th July Pet', 'Dawn Client', 'dawn/pets/4th-july-pet'),
  ],
]

/**
 * The games each repository's CI starts every morning. The page reads them live from the badges (lib/stats.ts); these
 * are the numbers of December 2026, shown until that answers or when it can't.
 */
export type Suite = { name: string; repo: string; passed: number; games: number }
export const suites: Suite[] = [
  { name: 'Lunar Client', repo: 'lunar', passed: 66, games: 66 },
  { name: 'Essential', repo: 'essential', passed: 72, games: 72 },
  { name: 'Dawn Client', repo: 'dawn', passed: 76, games: 76 },
  { name: 'PolyPlus', repo: 'polyplus', passed: 14, games: 14 },
  { name: 'LabyClient', repo: 'labyclient', passed: 88, games: 88 },
  { name: 'The loader', repo: 'prometheus', passed: 260, games: 260 },
]
/** The unit tests of the same repositories and the standalone ones. */
export const unitTests = 542

/** The standalone patches' repositories: CI can't start their game, so no row of games, but their unit tests and downloads count. */
export const standaloneRepos = ['badlion']

/** Release downloads of all these repositories on GitHub. */
export const downloads = 42222

export const steps = [
  { title: 'Put the loader in your mods folder', text: "Download one jar and drop it in your client's mods folder. That's the only thing you ever install." },
  { title: 'It finds your patches', text: 'It sees which clients you play and loads every patch that fits, even several at once, each checked against its hash.' },
  { title: 'It keeps itself up to date', text: 'Every launch fetches the latest patches from GitHub. If anything goes wrong, the game starts without them.' },
]

/** `short` is the answer `a` at a glance, shown large next to the question; `link` follows the answer. */
export const faq: { q: string; short: string; a: string; link?: { text: string; href: string } }[] = [
  { q: 'Can other players see my cosmetics?', short: 'No.', a: 'No. The patches are client-side only. To everyone else you look the same as before.' },
  { q: 'Can I see the cosmetics first?', short: 'Yes.', a: "Yes, in 3D on your own skin, right in your browser. Essential's and Badlion Client's are read from your own game files.", link: { text: 'Open Asset Viewer', href: links.viewer } },
  { q: 'Is it safe?', short: 'Open source.', a: 'Everything is open source, and the loader checks every patch against its published hash before it runs, so only the exact releases on GitHub ever load.' },
  { q: 'Will it crash my game?', short: 'No.', a: 'No. If a client update moves something a patch needs, only that feature stays locked. If anything fails at startup, the game starts without the patches.' },
  { q: 'Does the loader install every patch?', short: 'All but one.', a: "All but Badlion Client, which has no mod loader. Download launch.bat from its own release and run it instead of Lunar's launcher, then start Badlion from there. It updates itself on every launch." },
  { q: 'Can I get banned?', short: 'Your risk.', a: "Using a patch may go against a client's terms of service, and that risk is yours. We won't pretend otherwise." },
  { q: 'Does it cost anything?', short: 'No.', a: "No. Not the loader, not the patches, not the tools. It's all free." },
  { q: 'How does it stay up to date?', short: 'By itself.', a: 'Every launch, the loader asks GitHub for the latest patches. We typically resolve issues within a day or two after breaking changes.' },
]
