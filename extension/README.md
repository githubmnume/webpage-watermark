# Extension source

This directory is the unpacked Chrome extension (Manifest V3). Load it via
`chrome://extensions` → Developer mode → **Load unpacked**.

See the [project README](../README.md) for features, configuration defaults and
the domain matching rules, and [CONTRIBUTING.md](../CONTRIBUTING.md) before
changing code.

```
manifest.json
shared/      defaults, domainMatch, storage, i18n
popup/       popup UI
content/     watermark rendering + matching glue
background/  service worker
icons/
tests/       unit tests
```

Run the tests:

```bash
npm test
```
