# AI Travel Planner

Tell it where you're going, for how long and what you like — get a day-by-day itinerary, see every stop mapped out, save your favourites and download the whole plan as a polished PDF.

**Live demo:** _coming soon_

## Screenshots

| Planner | Itinerary & map |
| --- | --- |
| ![Planner form](screenshots/planner.png) | ![Itinerary with route and numbered pins](screenshots/itinerary.png) |

| Full-screen map | Mobile |
| --- | --- |
| ![Full-screen map with the day's route](screenshots/fullscreen-map.png) | ![Mobile layout](screenshots/mobile.png) |

## Features

### Plan
- AI itineraries for 1 to 7 days, shaped by destination, budget and interests
- Quick-pick interest chips (Food, History, Nature, Beaches, Art, Nightlife, Shopping, Adventure) that stay in sync with the free-text field
- Example trips (Udaipur, Kyoto, Lisbon) to fill the form in one click
- Animated planning card with rotating status messages and skeleton rows while Gemini works

### Explore
- Day-by-day tabs with a theme for each day and numbered stop cards with times and reasons
- Route line and custom numbered pins for the selected day
- Two-way stop ↔ map sync: pick a stop card to pan and zoom to its pin, or click a pin to highlight its card
- **Fit route** button to frame the whole day again
- **Full screen** map mode for a closer look at the route

### Keep
- Saved-trip cards with day, stop and budget summaries, plus open and remove actions (stored in your browser)
- Download the full itinerary as a formatted PDF, including trip details and clickable Google Maps links for every stop

### Design
- Teal and amber palette with Bricolage Grotesque headings and DM Sans body text
- Custom inline SVG icons and subtle motion, with `prefers-reduced-motion` support
- Responsive layout: two-column desktop with an independently scrolling sidebar; stacked mobile layout that keeps the map between the form and the itinerary

## Tech stack

| Layer | Tools |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| AI | Gemini API via `@google/genai` with a structured JSON schema |
| Maps | Google Maps JavaScript API via `@vis.gl/react-google-maps` |
| PDF | jsPDF, loaded on demand in the browser |
| Styling | Hand-written CSS in `app/globals.css` |

## Getting the API keys

### Gemini API key (Google AI Studio)

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and sign in.
2. Click **Create API key**.
3. Copy the key into `GEMINI_API_KEY`.

### Google Maps API key (Google Cloud Console)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project.
2. Under **Billing**, link a billing account.
3. In **APIs & Services → Library**, enable **Maps JavaScript API**.
4. In **Credentials**, choose **Create credentials → API key**.
5. Edit the key. Under website restrictions add `http://localhost:3000/*`. Under API restrictions select **Maps JavaScript API**.
6. Copy the key into `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.

## Setup

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env.local   # then fill in your keys
npm run dev
```

Open http://localhost:3000.

```dotenv
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
```

Never commit `.env.local`.

## How it works

1. You enter a destination, trip length, budget and interests in the planner form.
2. The browser sends them to `POST /api/plan`, which validates the input and asks Gemini for a structured itinerary (title and days, each with themed stops and coordinates).
3. The itinerary and its details (destination, budget, interests) are kept in the browser; **Save trip** stores them in `localStorage`.
4. The selected day's stops are drawn on Google Maps as a route line with numbered pins.
5. **Download PDF** builds the PDF entirely in the browser with jsPDF and saves it as `<trip-title>.pdf`.

There is no database or account system. See [Architecture and API reference](docs/ARCHITECTURE.md) for the full flow.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `ApiTargetBlockedMapError` | Allow Maps JavaScript API in the Maps key's API restrictions |
| `Could not load the default credentials` | `GEMINI_API_KEY` is empty or misnamed; restart after fixing |
| Gemini returns `503 UNAVAILABLE` / "experiencing high demand" | Temporary overload on Google's side, not a key problem. Wait and retry, or set a lighter `GEMINI_MODEL` such as `gemini-3.1-flash-lite` in `.env.local` and restart |
| Plan takes minutes | Try a lighter model in `GEMINI_MODEL`, or fewer days |

## Limitations

- Places, times and coordinates are AI-generated, so verify them before travelling
- Generating a plan can take a few minutes, and the response arrives all at once
- Saved trips live in your browser only and don't sync between devices
- No database, accounts or rate limiting yet

## Documentation

[Architecture and API reference](docs/ARCHITECTURE.md)
