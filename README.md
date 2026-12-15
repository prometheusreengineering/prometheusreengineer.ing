# prometheusreengineer.ing

The website at [prometheusreengineer.ing](https://prometheusreengineer.ing): what Prometheus Reengineering makes and
where to get it, one full-screen section at a time.

[![Discord](https://img.shields.io/discord/1197794960985043034?style=for-the-badge&label=Discord&color=rgb(88%2C%20101%2C%20242)%20)](https://discord.gg/BFDWmPfmXg)
[![Unit tests](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fprometheusreengineering%2Fprometheusreengineer.ing%2Fbadges%2Funit-tests.json&style=for-the-badge)](https://github.com/prometheusreengineering/prometheusreengineer.ing/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fprometheusreengineering%2Fprometheusreengineer.ing%2Fbadges%2Fcoverage.json&style=for-the-badge)](https://github.com/prometheusreengineering/prometheusreengineer.ing/actions/workflows/ci.yml)

## Features

- **The loader, the patches and the tools on one page**: where to download the loader, what each patch unlocks, and
  the asset viewer, Verity and the Maven repository.
- **Full-screen sections**: [fullPage.js](https://alvarotrigo.com/fullPage/) snaps from one section to the next, with
  the navigation dots on the right. Phones scroll normally.
- **Animated in the logo's colors**: each section's contents rise in as it shows. People who ask their system for
  less motion get a still page that scrolls normally.
- **Nothing loaded from elsewhere**: the fonts are bundled and the page sends no requests to other sites.

The other subdomains are their own repositories: [maven](https://github.com/prometheusreengineering/maven) and
[assetviewer](https://github.com/prometheusreengineering/assetviewer).

## Building from source

[CONTRIBUTING.md](CONTRIBUTING.md) has the details: building, tests, CI, the rules and releasing.

## Disclaimer

This project is intended for educational purposes only. We are not responsible for any damage caused by this project.

Prometheus Reengineering is not affiliated with or endorsed by Mojang, Microsoft, Lunar Client, Essential Mod, Dawn
Client or their developers.

## License

AGPL-3.0-or-later © Prometheus Reengineering. [fullPage.js](https://github.com/alvarotrigo/fullPage.js) is used under
the GPLv3, and credited on the page.
