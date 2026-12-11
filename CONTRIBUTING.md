# Contributing

## Development

No build step and no runtime dependencies. Edit files under `extension/` and
reload the extension in `chrome://extensions`.

```bash
npm test        # domain matching unit tests
```

## Adding an environment preset

1. Add the preset to `W.ENV_PRESETS` in `extension/shared/defaults.js`.
2. Add the matching button in `extension/popup/popup.html` (`data-preset="<id>"`).
3. Add its label to both `zh` and `en` dictionaries in `extension/shared/i18n.js`.
4. Register the button id in `els` and the click binder inside `extension/popup/popup.js`.
5. Keep `demo/*.html` colors in sync.

## Changing domain matching

`extension/shared/domainMatch.js` is the single source of truth. Update it,
then add a case to `extension/tests/domainMatch.test.js`. All tests must pass.

## Code style

- Plain ES2019-compatible JavaScript, no framework, no bundler.
- Files under `shared/` attach to the `Watermark` global.
- Keep default values in `shared/defaults.js`; do not hardcode colors or sizes
  elsewhere.

## Pull requests

Describe the behavior change and include the test output. Keep unrelated
refactors out of the same PR.
