# prometheusreengineer.ing

The website at [prometheusreengineer.ing](https://prometheusreengineer.ing): what Prometheus unlocks,
how it's tested and where to get it, on one page that moves with the scroll.

[![Discord](https://img.shields.io/discord/1197794960985043034?style=for-the-badge&label=Discord&color=rgb(88%2C%20101%2C%20242)%20)](https://discord.gg/BFDWmPfmXg)
[![Unit tests](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fprometheusreengineering%2Fprometheusreengineer.ing%2Fbadges%2Funit-tests.json&style=for-the-badge)](https://github.com/prometheusreengineering/prometheusreengineer.ing/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fprometheusreengineering%2Fprometheusreengineer.ing%2Fbadges%2Fcoverage.json&style=for-the-badge)](https://github.com/prometheusreengineering/prometheusreengineer.ing/actions/workflows/ci.yml)

## Features

- **Gameplay, recorded in each client**: the home screen plays a world from each of the six clients, and
  each patch shows its client's wardrobe with every cosmetic unlocked.
- **A scroll experience**: everything moves with the scroll, both ways. The statement lights up word by word while it
  stays on screen, then the clients come out over it one by one; each section is complete as its bottom edge
  reaches the bottom of the window.
- **A wall of cosmetics**: two rows drift past each other as you scroll, and each cosmetic opens in 3D in
  [Asset Viewer](https://assetviewer.prometheusreengineer.ing).
- **Live numbers**: the games and unit tests come from each repository's CI badges, and the downloads from GitHub's
  releases, read when the page opens. Passing games show as green squares, failing ones red.
- **A bar that follows you**: a floating bar with a pill that slides to the section you're in, and a Download button
  that shows how installing works before the jar downloads.
- **A still page for those who want one**: people who ask their system for less motion get every section as it ends,
  with no clip playing by itself.

The other subdomains are their own repositories: [maven](https://github.com/prometheusreengineering/maven) and
[assetviewer](https://github.com/prometheusreengineering/assetviewer).

## Building from source

[CONTRIBUTING.md](CONTRIBUTING.md) has the details: building, tests, CI, the rules and releasing.

## Disclaimer

This project is intended for educational purposes only. We are not responsible for any damage caused by this project.

Prometheus Reengineering is not affiliated with or endorsed by Mojang, Microsoft, Lunar Client, Essential, Dawn
Client, PolyPlus, OneClient, LabyMod, Badlion Client or their developers.

## License

AGPL-3.0-or-later © Prometheus Reengineering, with additional terms in [NOTICE.md](NOTICE.md).
