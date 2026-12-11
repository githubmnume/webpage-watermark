# Webpage Watermark

A Chrome extension (Manifest V3) that overlays a configurable **text watermark**
on domains you choose. Useful for telling environments apart and for making
screenshots traceable.

- Matches by domain, with wildcard support and most-specific-wins resolution
- One config can cover several domains
- Live style controls: color, opacity, font size, density
- Environment color presets so the current environment is obvious at a glance
- English / Chinese UI
- Configuration stays in `chrome.storage.local` — no account, no cloud sync

## Environment color presets

The preset colors are a product convention, not automatic environment
detection. You pick the preset (or any custom color) per config.

| Preset | Color | Suggested text |
| --- | --- | --- |
| CN (Aliyun) | gray `#64748B` | `Aliyun · {username}` |
| Global Test (AWS) | blue `#3B82F6` | `AWS Test · {username}` |
| Global QA (AWS) | yellow `#EAB308` | `AWS QA · {username}` |
| Global Prod (AWS) | red `#EF4444` | `AWS Prod · {username}` |

Keep regions or environments in **separate configs** so the color difference is
visible and a mixed-up domain is easy to spot.

## Install (unpacked)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `extension/` directory from this repo
5. Click the toolbar icon, add a config, then visit a matching domain

## How it works

```mermaid
flowchart LR
  Popup[Popup UI] --> Storage[chrome.storage.local]
  Content[Content script] --> Storage
  Storage -->|onChanged| Content
  Content --> Canvas[Canvas watermark overlay]
  Popup -->|refresh message| Content
```

- The popup writes configs to local storage.
- A content script matches the current hostname, then paints a fixed,
  `pointer-events: none` canvas over the page.
- Watermark text is drawn with a cached tile-free loop over the viewport, so it
  follows window resizes and SPA navigation.

## Domain matching

Implemented in [`extension/shared/domainMatch.js`](extension/shared/domainMatch.js).

| Rule | Behavior |
| --- | --- |
| Root covers subdomains | `example.com` matches `example.com` and `a.example.com` |
| `www` normalization | `www.example.com` is treated as `example.com` |
| Single-label wildcard | `*.example.com` matches `a.example.com` only |
| Most specific wins | Between matching configs, the higher domain depth wins |
| Enabled only | Disabled configs never participate |
| Multiple domains | One config may list several rules, separated by newline or comma |

## Configuration defaults

All defaults live in [`extension/shared/defaults.js`](extension/shared/defaults.js):

| Field | Default |
| --- | --- |
| Color | `#999999` until a preset is applied |
| Opacity | `0.28` |
| Font size | `16` |
| Density (spacing px) | `140` |
| Username | empty → `未登录` / `Guest` |
| `{username}` | replaced with the locally stored username; never scraped from the page |
| Enabled | `true` |

## Development

No build step, no runtime dependencies.

```bash
npm test                                   # domain matching unit tests
node extension/tests/domainMatch.test.js   # same, without npm
```

After editing anything under `extension/`, reload the extension in
`chrome://extensions`.

## Project layout

```
extension/
  manifest.json
  shared/      defaults, domainMatch, storage, i18n
  popup/       popup UI
  content/     watermark rendering + matching glue
  background/  service worker
  icons/
  tests/       unit tests
demo/
  watermark-demo.html            interactive style playground
  cn-vs-global-watermark.html    region / environment color comparison
PRD.md                           product requirements
```

## Demo pages

Both demos are plain HTML files with no dependencies — open them directly in
your browser (`open` on macOS, `xdg-open` on Linux, or double-click):

```bash
open demo/watermark-demo.html
open demo/cn-vs-global-watermark.html
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
