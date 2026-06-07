# Maths Rods

A browser-based Cuisenaire rod game for practising addition and subtraction facts (1–20).

## Play locally

```bash
npm install
npm run dev
```

Open the URL shown (landscape works best on tablet).

## Deploy

This repo deploys to **https://mattsinnock.github.io/maths-game/** via GitHub Actions.

Pushes to `main` build and publish automatically (`base: '/maths-game/'` in [vite.config.ts](vite.config.ts)).

On first setup, enable **Settings → Pages → Build and deployment → GitHub Actions** in the `maths-game` repository.

The HIIT app lives at **https://mattsinnock.github.io/hiit/**; the site root links to both apps.

## Profiles

- **Billie** — rods 1–10
- **Keeley** — rods 1–20

Progress (best streak, settings) is stored in `localStorage` per device.

## VR

Use the **VR** button in a WebXR-capable browser (e.g. Quest Browser) after deploying over HTTPS.
