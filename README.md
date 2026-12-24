# AI Travel Planner

Tell it where you're going, for how long and what you like. It returns a day-wise itinerary, pins each stop on Google Maps and lets you save the trip.

**Live demo:** _coming soon_

## Screenshots

![Planner form](screenshots/form.png)

![Itinerary and map](screenshots/itinerary.png)

![Itinerary and map](screenshots/itinerary_2.png)

![Itinerary and map](screenshots/itinerary_3.png)

![Itinerary and map](screenshots/itinerary_4.png)

![Itinerary and map](screenshots/itinerary_5.png)

## Features

- AI itineraries for 1 to 7 days, based on budget and interests
- Numbered map pins for each day
- Save and remove trips (stored in your browser)

## Tech stack

Next.js 15 (App Router), React 19, Gemini API (`@google/genai`), Google Maps JavaScript API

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

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `ApiTargetBlockedMapError` | Allow Maps JavaScript API in the Maps key's API restrictions |
| `Could not load the default credentials` | `GEMINI_API_KEY` is empty or misnamed; restart after fixing |
| Plan takes minutes | Try a lighter model in `GEMINI_MODEL`, or fewer days |

## Documentation

[Architecture and API reference](docs/ARCHITECTURE.md)

## Limitations

- Places and coordinates are AI-generated, so verify them before travelling
- Generating a plan can take a few minutes
- Saved trips don't sync between devices
- No rate limiting yet