# GreenLoop — Smart Waste Routing & Microgrid Planner

**GreenLoop** helps a barangay coordinator ("Ate Maria") optimize electric waste-collection truck routes (**UN SDG 11 — Sustainable Cities & Communities**) and feed the fleet's charging energy demand (kWh) into an off-grid solar-battery-diesel microgrid dispatch planner (**USC SDG 19 — Off-Grid Renewable Microgrids**), paired with a streaming plain-language AI explainer.

## Features

- **Dashboard:** Overview of SDG 11 x SDG 19 alignment, 4 operational KPI cards, daily workflow guide, and one-click **Reload Sample Data** for the Cebu Barangay dataset.
- **Collection Points & EV Fleet:** Editable central depot coordinates, live stop search, validated CRUD forms, fill-level urgency badges (`>80%` red, `60–80%` amber, `<60%` green), and delete confirmation dialogs.
- **Module A — EV Route Planner (SDG 11):**
  - Pre-flight capacity feasibility gate before calling Gemini.
  - Precomputed Haversine distance matrix (km).
  - Server-side Gemini structured JSON route planning prioritizing `>80%` full stops.
  - Post-response code verification recomputing loads, Haversine distances, and energy (kWh), rejecting overloaded or over-range routes.
  - Interactive OpenStreetMap Leaflet route map and one-click kWh sync into Module B.
- **Module B — Microgrid Dispatch Planner (SDG 19):**
  - Editable 5-slot hourly solar forecast & past-load table alongside battery SoC, capacity, diesel backup generator, and synced EV charging demand.
  - Prioritizes solar, protects the 20% minimum battery SoC floor, schedules EV charging during surplus solar hours, and reports blackout risk.
- **Streaming AI Explainer:** Live Server-Sent Events (SSE) plain-language briefings grounded in the active route and dispatch plans.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Leaflet, Lucide Icons
- **Backend:** Node.js, Express, `@google/genai` (server-side API routes)

## Running Locally (Full Stack)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` (never commit `.env`).
3. Start the full-stack dev server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.
5. Run unit tests:
   ```bash
   npm test
   ```

## GitHub Pages Deployment

This repository includes `.github/workflows/deploy.yml` so GitHub Pages automatically builds and publishes the Vite bundle (`dist/`) whenever you push to `main`:

1. In your GitHub repository, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
2. Push to `main` (or run the workflow manually from the **Actions** tab).
3. Your frontend will be live at `https://<username>.github.io/GreenLoop/`.

> **Connecting AI Backend to GitHub Pages (Optional):** GitHub Pages hosts static frontend files only. To enable the Gemini-powered `/api/*` routes directly from your `github.io` URL, deploy `server.ts` to a Node.js host (such as Render, Railway, or Google Cloud Run with `npm install && npm run build` and `NODE_ENV=production npm start`), set `GEMINI_API_KEY` on that server, and set `VITE_API_BASE_URL` in GitHub **Settings → Secrets and variables → Actions → Variables** to that backend's URL.
