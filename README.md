# Commit Reef

**Turn your GitHub contribution graph into an underwater expedition.** Three tiny submarines chart your last 365 days. The busiest day hides a golden chest.

[**Create your reef ↗**](https://guguviolet89.github.io/commit-reef/) · [简体中文](README.zh-CN.md) · [Daily reef](https://github.com/GuguViolet89/commit-reef/blob/reef-output/reef.svg) · [Action runs](https://github.com/GuguViolet89/commit-reef/actions/workflows/reef.yml)

[![Three yellow submarines revealing a teal reef on a simulated contribution calendar](examples/sample.svg)](https://guguviolet89.github.io/commit-reef/)

*Simulated calendar in Lagoon. [Compare it with the author's public calendar](examples/calendar.svg).*

## Get a reef in 30 seconds

1. [Open the playground](https://guguviolet89.github.io/commit-reef/), enter your GitHub username and select **Dive in**.
2. Pick Lagoon, Abyss or Aurora. Turn off **Motion** for a still image.
3. Download `commit-reef.svg`, put it beside your profile README and paste the Markdown from **Copy Markdown**.

The SVG contains its own art and CSS. It works without JavaScript, fonts, remote images or a running server. With reduced motion enabled, the whole reef stays visible.

## Keep it fresh with GitHub Actions

In your profile repository, save this as `.github/workflows/reef.yml`. It uses the repository's built-in token and publishes only `reef.svg` on a separate `reef-output` branch.

```yaml
name: My reef
on:
  workflow_dispatch:
  schedule:
    - cron: '17 2 * * *'

permissions:
  contents: write

jobs:
  reef:
    runs-on: ubuntu-latest
    steps:
      - uses: GuguViolet89/commit-reef@v1
        with:
          username: ${{ github.repository_owner }}
          theme: lagoon
          animated: 'true'
```

Run **Actions → My reef → Run workflow** once. Replace both instances of `YOUR_USERNAME` below if your profile repository has the same name as your account.

```md
[![My contribution reef](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/reef-output/reef.svg)](https://github.com/GuguViolet89/commit-reef)
```

The scheduled run is at 02:17 UTC. The action skips identical output, refuses to replace an unrelated `reef.svg`, and returns the raw image URL as its `url` output. Available themes are `lagoon`, `abyss` and `aurora`. Use `animated: 'false'` for a static SVG.

## How the dive works

Each cell represents one day, from Sunday at the back to Saturday at the front. Height grows with the logarithm of the daily contribution count so that quiet days stay visible beside busy ones. A week or more of inactivity carves a trench. Tied peaks give the chest to the latest day. An empty year has no chest.

Three virtual boats claim the nearest available week on a shared map. A busy week takes longer to survey. A nearby boat can pick up an unclaimed strip, and no strip is counted twice. The renderer compiles this schedule into one looping SVG. This is a stylized scan inspired by [Pelagia](https://github.com/GuguViolet89/pelagia-explore).

## Run locally

Node.js 22 or later. No packages to install.

```sh
git clone https://github.com/GuguViolet89/commit-reef.git
cd commit-reef
node src/cli.mjs GuguViolet89 --out reef.svg
node src/cli.mjs GuguViolet89 --theme aurora --static --out still.svg
node --test
```

Serve the playground with `python3 -m http.server 8080 --bind 127.0.0.1` and visit [localhost:8080](http://localhost:8080).

### Data and privacy

- The playground opens with a bundled public snapshot. A manual lookup sends only the requested username as a query to the [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api). Its cache may lag behind GitHub. No token is required.
- The CLI reads GitHub's public calendar directly. When `GITHUB_TOKEN` is set it uses GitHub GraphQL, as the action does with its built-in token. Publish only counts you're comfortable sharing. A personal token with wider access may include additional activity.
- The SVG displays the username, contribution totals and activity patterns. It contains no repository names, source code or credentials.
