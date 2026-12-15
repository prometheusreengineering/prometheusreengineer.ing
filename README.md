# prometheusreengineer.ing

The website at [prometheusreengineer.ing](https://prometheusreengineer.ing): what Prometheus Reengineering makes and
where to get it.

[![Discord](https://img.shields.io/discord/1197794960985043034?style=for-the-badge&label=Discord&color=rgb(88%2C%20101%2C%20242)%20)](https://discord.gg/BFDWmPfmXg)

It's one static page, `index.html`, served by GitHub Pages from `main` as it is (`.nojekyll`: no Jekyll build), with
the logo as `logo.png`. To change it, edit `index.html` and push: Pages publishes it within a minute or two. Open it
through a local server (`python -m http.server`) to preview it, since the page loads `/logo.png` from the site's root.

The other subdomains are their own repositories: [maven](https://github.com/prometheusreengineering/maven) and
[assetviewer](https://github.com/prometheusreengineering/assetviewer).

## License

AGPL-3.0-or-later © Prometheus Reengineering
