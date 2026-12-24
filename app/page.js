"use client";
import { useEffect, useState } from "react";
import { APIProvider, Map, AdvancedMarker, Pin, useMap } from "@vis.gl/react-google-maps";

const KEY = "saved-trips";

function FitBounds({ stops }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !stops.length) return;
    const b = new window.google.maps.LatLngBounds();
    stops.forEach((s) => b.extend({ lat: s.lat, lng: s.lng }));
    map.fitBounds(b, 60);
  }, [map, stops]);
  return null;
}

export default function Home() {
  const [form, setForm] = useState({ destination: "", days: 3, budget: "Mid-range", interests: "" });
  const [trip, setTrip] = useState(null);
  const [day, setDay] = useState(0);
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem(KEY)) || []); } catch {}
  }, []);

  const store = (next) => {
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { setError("Could not save in this browser."); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const open = (t) => { setTrip(t); setDay(0); };

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/plan", { method: "POST", body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      open({ ...data, id: crypto.randomUUID() });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const current = trip?.days[day];
  const isSaved = saved.some((t) => t.id === trip?.id);

  return (
    <main>
      <aside>
        <h1>Where to next?</h1>
        <form onSubmit={submit}>
          <label>Destination<input required maxLength={100} value={form.destination} onChange={set("destination")} placeholder="Udaipur" /></label>
          <label>Days<input type="number" min="1" max="7" value={form.days} onChange={set("days")} /></label>
          <label>Budget
            <select value={form.budget} onChange={set("budget")}>
              <option>Budget</option><option>Mid-range</option><option>Luxury</option>
            </select>
          </label>
          <label>Interests<input value={form.interests} onChange={set("interests")} placeholder="food, temples, lakes" /></label>
          <button disabled={loading}>{loading ? "Planning…" : "Plan trip"}</button>
        </form>
        {error && <p role="alert">{error}</p>}

        {trip && (
          <section>
            <h2>{trip.title}</h2>
            <button onClick={() => store(isSaved ? saved.filter((t) => t.id !== trip.id) : [trip, ...saved])}>
              {isSaved ? "Remove from saved" : "Save trip"}
            </button>
            <nav>
              {trip.days.map((_, i) => (
                <button key={i} aria-pressed={i === day} onClick={() => setDay(i)}>Day {i + 1}</button>
              ))}
            </nav>
            <h3>{current.theme}</h3>
            <ol>
              {current.stops.map((s, i) => (
                <li key={i}><strong>{s.name}</strong> <small>{s.time}</small><p>{s.why}</p></li>
              ))}
            </ol>
          </section>
        )}

        {saved.length > 0 && (
          <section>
            <h2>Saved trips</h2>
            {saved.map((t) => <button key={t.id} onClick={() => open(t)}>{t.title}</button>)}
          </section>
        )}
      </aside>

      <div className="map">
        <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
          <Map mapId="DEMO_MAP_ID" defaultCenter={{ lat: 22, lng: 79 }} defaultZoom={4}>
            {current?.stops.map((s, i) => (
              <AdvancedMarker key={`${day}-${i}`} position={{ lat: s.lat, lng: s.lng }} title={s.name}>
                <Pin glyph={String(i + 1)} glyphColor="#fff" background="#0b6e69" borderColor="#084c49" />
              </AdvancedMarker>
            ))}
            {current && <FitBounds stops={current.stops} />}
          </Map>
        </APIProvider>
      </div>
    </main>
  );
}
