# Mintframe — Finance Visual Framework Studio

Mintframe turns short personal-finance scripts into editable, creator-ready framework diagrams. The demo parser and all six templates work locally without an API key.

## Features

- **Script to framework:** Paste a script or choose a preloaded budget, emergency-fund, or compound-growth sample. The local parser classifies the topic and extracts percentage, currency, and time figures into a structured diagram.
- **Six-template vault:** 50/30/20 budget, six-step emergency fund, debt snowball vs. avalanche, compound growth, paycheck allocation, and net-worth milestones.
- **Live customizer:** Edit the title, subtitle, labels, and figures; choose an accent/canvas color, currency symbol, and 16:9 or 9:16 layout.
- **One-click exports:** Download clean SVG or 2× PNG files generated in the browser.
- **Optional AI adapter:** Configure an OpenAI-compatible chat-completions API for script interpretation. The browser never receives the API key.

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verify

```bash
npm run lint
npm run build
```

## Optional AI configuration

Copy `.env.example` to `.env.local` and set `AI_API_KEY`. `AI_BASE_URL` and `AI_MODEL` support OpenAI-compatible providers. Without a key, `/api/parse-script` uses deterministic local parsing and all templates, editing, and exports remain available.

## Notes

Creator edits are stored in browser state and reset on reload. Finance figures and example investment growth are illustrative, not financial advice or a guarantee of future performance. Review claims and numbers before publishing.
