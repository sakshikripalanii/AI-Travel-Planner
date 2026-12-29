# Architecture

AI Travel Planner is a single Next.js 15 (App Router) app that holds both the UI and the backend. There is no database and no account system: itineraries are generated on demand, saved trips live in the browser's `localStorage`, and PDFs are built on the client.

## System overview

```mermaid
sequenceDiagram
  participant U as User
  participant F as PlannerForm
  participant P as page.js (browser state)
  participant A as API route (/api/plan)
  participant G as Gemini API
  participant M as MapView + Google Maps
  participant S as localStorage
  participant D as jsPDF (lazy-loaded)

  U->>F: Destination, days, budget, interests
  F->>P: submit(form)
  P->>A: POST /api/plan
  A->>A: Validate input
  A->>G: generateContent (system instruction + JSON schema)
  G-->>A: Itinerary JSON
  A-->>P: 200 itinerary (or 400 / 500 error)
  P->>P: Normalize days, attach id, createdAt, meta
  P->>M: Selected day's stops
  M->>M: Fit bounds, draw route line and numbered pins
  P->>S: Save / remove trips ("saved-trips")
  P->>D: Download PDF (dynamic import)
  D-->>U: <trip-title>.pdf
```

## Request flow

1. `app/components/PlannerForm.js` collects destination, trip length (1–7 days), budget and interests, and calls `onSubmit` in `app/page.js`.
2. `app/page.js` sets `loading`, shows the animated planning card, and sends the form to `POST /api/plan`.
3. `app/api/plan/route.js` validates the request and calls Gemini with a system instruction and a JSON schema, so the reply always has the same shape.
4. On success, the page normalizes the response (drops non-object days/stops, coerces `theme` to a string) and adds `id`, `createdAt` and `meta` (destination, budget, interests) before showing it.
5. The selected day's stops are passed to `app/components/MapView.js`, which fits the map to the day's coordinates and draws the route and pins.
6. **Save trip** writes the trip to `localStorage`; **Download PDF** lazy-loads `app/lib/itineraryPdf.js` and builds the PDF in the browser.

If the request fails, the page clears the loading state and shows the returned message (or a fallback) in an alert under the form.

## Data model

### API response (`200`)

```json
{
  "title": "string",
  "days": [
    {
      "theme": "string",
      "stops": [
        { "time": "string", "name": "string", "why": "string", "lat": 0, "lng": 0 }
      ]
    }
  ]
}
```

- `days` length is driven by the requested trip length.
- `lat` / `lng` are AI-generated numbers; `MapView` ignores stops with missing, non-numeric or out-of-range coordinates.

### Stored trip (browser)

Trips kept in `localStorage` under the key `saved-trips` (an array, newest first) have the API response's fields plus:

```json
{
  "id": "uuid",
  "createdAt": "ISO-8601 timestamp",
  "meta": { "destination": "Udaipur", "budget": "Mid-range", "interests": "food, temples, lakes" }
}
```

Trips saved before `meta` existed still load: the trip header, saved-trip summaries and PDF fall back gracefully when metadata is missing.

## Frontend

| File | Responsibility |
| --- | --- |
| `app/page.js` | Client component holding all app state: form, current trip, selected day/stop, map expanded state, saved trips, loading/downloading flags, planning step and errors. Composes the sidebar and map. |
| `app/components/PlannerForm.js` | Destination input, 1–7 day picker, 3-option budget picker, interest chips synced with the free-text field, submit button with loading state. |
| `app/components/MapView.js` | Google Maps wrapper: `APIProvider`, `Map`, `Polyline`, `AdvancedMarker` pins and the `MapController` helper that fits bounds or pans/zooms to the active stop. |
| `app/components/Icons.js` | Inline SVG icon set used across the UI. |
| `app/lib/itineraryPdf.js` | Builds and downloads the itinerary PDF with jsPDF. Only imported dynamically when the user clicks **Download PDF**. |
| `app/globals.css` | Design tokens, layout, component styles, animations and responsive rules. |
| `app/layout.js` | Root layout, page metadata and footer. |

### State in `app/page.js`

- `form` — `{ destination, days, budget, interests }`
- `trip` — the current trip (API result plus `id`, `createdAt`, `meta`)
- `day` / `activeStop` — selected day tab and selected stop index
- `fitRequest` — counter bumped to ask the map to re-frame the day
- `mapExpanded` — toggles full-screen map mode (`main.map-expanded`)
- `saved` — trips loaded from and written to `localStorage`
- `loading` / `downloading` / `planningStep` / `error` — request and UI status

While `loading` is true, the trip and map show their idle/planning state instead of stale results.

### Map behavior

- `MapView` filters stops to those with valid coordinates, builds a `Polyline` path from them and renders one custom numbered `.stop-marker` per stop via `AdvancedMarker`.
- `MapController` runs two effects:
  - Fit/refit the camera to all valid stops whenever the trip, selected day or `fitRequest` changes; a single stop centers at zoom 15.
  - Pan to the selected stop and zoom in to at least 15 when `activeStop` changes.
- Clicking a stop card selects it; clicking a marker calls `onSelectStop(index)`. Both share the same state, so whichever side you use highlights the other.
- **Fit route** clears the selected stop and bumps `fitRequest`. **Full screen** toggles `mapExpanded`, which collapses the grid to one column and hides the sidebar.
- The embedded Google map controls are disabled; the app provides its own toolbar.

### PDF export

- `downloadItineraryPdf(trip)` is called after `await import("./lib/itineraryPdf")`, keeping jsPDF out of the initial page bundle.
- Layout is A4 in points with built-in Helvetica, so no font files are shipped.
- Text is sanitized to WinAnsi (characters it cannot encode are transliterated or replaced), and the PDF title is slugified into the filename (`itinerary.pdf` fallback).
- The header shows the trip title, day/stop counts and a details line (`destination · budget · interests`) when metadata exists.
- Content paginates adaptively: long stop descriptions move to a new page instead of splitting, and continuation pages repeat a compact "day continues" header.
- Every stop includes a clickable "Open in Google Maps" link built from its coordinates (or a search link when coordinates are unavailable).

### Styling and responsiveness

- `app/globals.css` defines the teal/amber palette, fonts (Bricolage Grotesque for display, DM Sans for body) and shadows as CSS variables.
- Motion: rise/fade entrance animations, shimmer skeleton rows, a spinning planning orb and route/button transitions. `prefers-reduced-motion` disables them.
- Desktop (above 900px): two-column grid — a scrollable sidebar (max 450px) and the map filling the rest of the viewport.
- Mobile (900px and below): `aside { display: contents; }` lets sidebar sections and the map become direct flex children of `main`. `order` places the map after the form and before the trip card, the page scrolls normally, and full-screen mode expands the map to near viewport height. No horizontal overflow at 390px.

## API: `POST /api/plan`

Request:

```json
{ "destination": "Jaipur", "days": 3, "budget": "Mid-range", "interests": "sightseeing" }
```

Response `200`: see [Data model](#data-model).

| Status | Meaning |
| --- | --- |
| `200` | Itinerary JSON |
| `400` | Missing/blank destination, destination over 100 characters, or `days` not an integer from 1 to 7 |
| `500` | Any other failure (including upstream Gemini errors); details are logged on the server |

Current validation and truncation:

- `destination` — required after trimming, maximum 100 characters (also enforced by `maxLength` on the input).
- `days` — integer from 1 to 7.
- `interests` — optional; truncated to 300 characters.
- `budget` — passed through to the prompt; the UI only sends Budget, Mid-range or Luxury.

The route holds no state between requests and writes nothing to disk or a database.

## Error handling

- Gemini failures (for example `503 UNAVAILABLE` during high demand) are logged server-side and currently surfaced to the client as a generic `500` message. Retrying with backoff or falling back to a lighter model would be sensible next improvements.
- Invalid or empty itineraries are rejected by the page with an error message instead of showing an empty trip.
- A failed `localStorage` write shows "Could not save in this browser."; malformed stored data is ignored on load.
- A failed PDF import/generation shows "Could not create the PDF. Please try again."

## Keys and security

- `GEMINI_API_KEY` is read only on the server and is never sent to the browser.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is public by design, so restrict the key by website (`http://localhost:3000/*` locally, your domain in production) and by API (Maps JavaScript API).
- `.env.local` is git-ignored; `.env.example` documents the variable names.
- Inputs are length-limited and validated, and API output is filtered before rendering. There is no auth, rate limiting or server-side persistence.

## Performance

- The production build ships a roughly 21 kB page with about 124 kB first-load JS; jsPDF is loaded only when a PDF is requested.
- Planning latency is dominated by Gemini. In testing, a single call to `gemini-3.8-flash` took anywhere from under a second to over a minute depending on load; lighter models responded faster. The UI shows the planning card while waiting, and the itinerary arrives all at once.
- Possible improvements: request timeouts with retry/backoff and a model fallback chain, streaming the response, and caching repeated searches.

Check your host's function time limit before deploying, since a slow AI request may be cut off.

## Limitations and possible next steps

- AI-generated places and coordinates should be double-checked before travel.
- Saved trips are per-browser; a database plus auth would enable sync and sharing.
- No trip editing (reordering stops, adding notes), weather, calendar export or shareable links yet.
- No rate limiting on `/api/plan`.
