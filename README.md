# Maritime Compliance Companion

An Obsidian plugin for inserting EU ETS, FuelEU Maritime and CII screening callouts into notes.

Version 0.2.0 · MIT · [ingeniat.pro](https://ingeniat.pro)

## What it does

The plugin reads YAML frontmatter or code-block input and inserts calculated screening callouts into notes. It runs locally inside Obsidian.

Commands:

- `Insert EU ETS voyage cost callout`
- `Insert FuelEU screening callout`
- `Insert CII rating callout`
- `Insert compliance note template`
- `Insert primary-source block`

Live code blocks:

- `maritime-ets`
- `maritime-fueleu`
- `maritime-cii`

Calculation results are screening outputs, not verified regulatory reports or legal advice.

## Install

Copy `main.js`, `manifest.json` and `styles.css` into:

`<vault>/.obsidian/plugins/maritime-compliance-companion/`

Then enable the plugin in Obsidian settings.

This repository contains both the TypeScript source and the tested v0.2.0 build artifact (`main.js`).

## Development

```bash
npm install
npm test
npm run build
```

Source files are in `src/`, with tests in `tests/`. The generated `main.js` is committed so Obsidian users can install the plugin directly.

## Data handling

- No network calls.
- No telemetry.
- No credentials.
- No vault content leaves the device.

## Methodology

The formulas follow the public documentation for the [EU ETS Maritime Compliance Calculator](https://github.com/ingeniat-es/euets-calculator). Verify current regulation text before compliance use.

## Citation

See [`CITATION.cff`](CITATION.cff).

## License

MIT — Copyright 2026 Ingeniat Estudios y Proyectos SL.
