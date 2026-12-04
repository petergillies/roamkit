# RoamKit

A lightweight, **zero-signup** web tool that lets anyone punch in their destination, accommodation, dietary restrictions, rough itinerary ideas, and preferred visual theme—and instantly mint a shareable, offline-ready **bespoke travel companion** (`/t/[slug]`).

Born out of a bespoke Neobrutalist Seoul 2026 trip app, re-architected from the ground up to work for **any traveler, any group, and any destination** without Google Sheets or accounts.

## Features

- **4-Step Trip Builder (`/new`)** with live city geocoding (auto-fills timezone, local language, currency, emergency numbers, and destination-smart map links) and a real-time mobile preview.
- **4 Selectable Theme Presets** (switchable anytime, plus Light/Dark mode):
  - **Neobrutalist** — bold borders, hard offset shadows, sticker accents
  - **Clean Glass** — frosted surfaces, slate neutrals, cobalt highlights
  - **Editorial Postcard** — warm paper tones, serif display typography
  - **Midnight** — high-contrast dark canvas with amber & cyan accents
- **Show-to-Local Card Vault**: Full-screen, high-contrast bilingual **Taxi**, **Allergy/Dietary** (with regional hidden-ingredient warnings), **Emergency**, and **Custom** cards with text-zoom and tap-to-speak audio.
- **Rough Itinerary + Rain Plan Toggle**: Dated days + a **Flexible / Ideas** bucket, one-tap Rain Mode to highlight indoor stops, 💡 AI local context (cached per stop), and destination-smart navigation links (Google + Apple everywhere, Naver in South Korea, Amap in China).
- **Built-in Interactive Pin Map**: Auto-plots accommodations and geocoded itinerary stops on Leaflet/Carto tiles (light/dark) with Rain-Safe filtering, plus optional custom embed support.
- **Language Companion & AI Guide**: Auto-tailored survival phrasebook with Web Speech TTS, Quick Translate (with save-to-deck), and trip-aware AI chat.
- **Logistics & Checklist**: Multiple stays (Wi-Fi/door codes, booking links, 1-tap Taxi Card), Flight Tracker cards, and shared pre-trip checklist.
- **Group Spend & Weighted "Who Pays?" Roulette**: In-app multi-currency expense logging, live balance bars, minimum-transfer settlement solver, and the balance-weighted roulette wheel mini-game.
- **Zero Signup, Passcode Lock & Offline PWA**: Server-verified optional group passcodes, dynamic per-trip PWA web manifests (`/t/[slug]/manifest.webmanifest`), QR code sharing, and offline Service Worker caching.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. It ships with two live showcase trips (`/t/seoul-demo` and `/t/kyoto-autumn`) and works immediately using a local JSON store in `.data/trips.json`.

## Deploying to Vercel

1. Import **`petergillies/roamkit`** in Vercel.
2. **Add persistent storage (never pauses, zero SQL setup)**:
   - Open your Vercel project → **Storage** tab → **Create Database** → choose **Upstash Redis** (free tier).
   - Connect it to your RoamKit project. Vercel automatically injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`), and RoamKit detects them automatically.
3. Add optional environment variables under **Settings → Environment Variables** (see `.env.example`):
   - `GEMINI_API_KEY` — unlocks live AI translation, cultural place blurbs, bilingual allergy/taxi card generation, brain-dump note parsing, and AI chat.
   - `TRIP_AUTH_SECRET` — any random 32+ character string for signing group passcode cookies.
4. Redeploy—you're live!
