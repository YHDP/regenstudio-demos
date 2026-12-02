# Regen Studio Demos

Interactive demonstration portal for [Regen Studio](https://www.regenstudio.world). Showcases prototypes exploring digital product passports, regulatory compliance, and civic innovation.

## Demos

| Demo | Description |
|------|-------------|
| **CPR DPP Tracker** | Construction Products Regulation — Digital Product Passport readiness tracker |
| **Battery Questionnaire** | EU Battery Regulation compliance self-assessment |
| **DPP System** | Digital Product Passport platform prototype |
| **EDI Wallet** | European Digital Identity Wallet concept |
| **AI Tax → UBI** | Universal Basic Income simulator |
| **Spatial Pipeline** | Dutch 3D buildings (3D BAG) and zoning plans (IMRO) joined in the browser, exported as glTF + JSON-LD. Open source (MIT) |

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (no framework, no build step)
- **Backend:** Supabase Edge Functions (Deno/TypeScript)
- **Hosting:** GitHub Pages

## Local Development

```bash
python3 -m http.server
# or
npx http-server
```

## Deployment

Push to `main` — GitHub Pages auto-deploys.

## License

- **Code:** [PolyForm Noncommercial 1.0.0](LICENSE) — use, study, modify, and share for any noncommercial purpose. This applies to every folder that has no LICENSE file of its own.
- **Exception, open source:** [`spatial-pipeline/`](spatial-pipeline/) is licensed under the [MIT License](spatial-pipeline/LICENSE), commercial use included.
- **Brand assets** (name, logo, visual identity): All rights reserved.

Copyright 2024-2026 Regen Studio B.V.
