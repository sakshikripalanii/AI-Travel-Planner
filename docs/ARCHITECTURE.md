# Architecture

One Next.js app holds both the UI and the backend. There is no database.

```mermaid
sequenceDiagram
  participant U as User
  participant P as Browser (app/page.js)
  participant A as API route (app/api/plan)
  participant G as Gemini API
  participant M as Google Maps
  U->>P: Destination, days, budget, interests
  P->>A: POST /api/plan
  A->>A: Validate input
  A->>G: Prompt + JSON schema
  G-->>A: Itinerary as JSON
  A-->>P: Itinerary
  P->>M: Draw pins for the selected day
```

## How it works

1. The form sends the trip details to `/api/plan`.
2. The server checks the destination (required, up to 100 characters) and days (1 to 7). Interests are cut to 300 characters.
3. It calls Gemini with a system instruction and a JSON schema, so the reply has a fixed shape.
4. The browser shows day tabs and stops, adds a pin per stop and zooms the map to fit.
5. **Save trip** stores the itinerary in `localStorage`.

## API: POST /api/plan

Request:

```json
{ "destination": "Jaipur", "days": 3, "budget": "Mid-range", "interests": "sightseeing" }
```

Response `200`:

```json
{
  "title": "string",
  "days": [
    { "theme": "string", "stops": [{ "time": "string", "name": "string", "why": "string", "lat": 0, "lng": 0 }] }
  ]
}
```

| Status | Meaning |
| --- | --- |
| `400` | Missing or long destination, or days outside 1 to 7 |
| `500` | Any other failure; details are in the server log |

## Keys and security

- `GEMINI_API_KEY` is read only on the server.
- The Maps key is sent to the browser, so it must be restricted by website and API.

## Performance

In local testing, a 3-day plan took a few minutes. The UI shows "Planning…" while it waits, and the response arrives all at once. Possible improvements: a lighter model, streaming the reply and caching repeated searches.

Check your host's function time limit before deploying, since a slow request may be cut off.