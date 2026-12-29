"use client";
import { useEffect, useState } from "react";
import PlannerForm from "./components/PlannerForm";
import MapView from "./components/MapView";
import {
  IconBookmark,
  IconCalendar,
  IconClock,
  IconCompass,
  IconDownload,
  IconPin,
  IconSparkles,
  IconTrash,
  IconWallet,
} from "./components/Icons";

const KEY = "saved-trips";

const EXAMPLES = [
  { destination: "Udaipur", days: 3, budget: "Mid-range", interests: "food, temples, lakes" },
  { destination: "Kyoto", days: 4, budget: "Mid-range", interests: "temples, gardens, food" },
  { destination: "Lisbon", days: 3, budget: "Budget", interests: "food, viewpoints, beaches" },
];

const PLANNING_MESSAGES = [
  "Researching standout places…",
  "Grouping stops by neighborhood…",
  "Balancing each day's pace…",
  "Checking routes and map pins…",
];

function itinerarySummary(t) {
  const days = Array.isArray(t?.days) ? t.days : [];
  const stops = days.reduce((total, day) => total + (Array.isArray(day?.stops) ? day.stops.length : 0), 0);
  const parts = [
    `${days.length} ${days.length === 1 ? "day" : "days"}`,
    `${stops} ${stops === 1 ? "stop" : "stops"}`,
  ];
  if (t?.meta?.budget) parts.push(t.meta.budget);
  return parts.join(" · ");
}

export default function Home() {
  const [form, setForm] = useState({ destination: "", days: 3, budget: "Mid-range", interests: "" });
  const [trip, setTrip] = useState(null);
  const [day, setDay] = useState(0);
  const [activeStop, setActiveStop] = useState(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [planningStep, setPlanningStep] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(stored)) setSaved(stored);
    } catch {}
  }, []);

  useEffect(() => {
    if (!loading) {
      setPlanningStep(0);
      return undefined;
    }
    const id = setInterval(() => {
      setPlanningStep((step) => (step + 1) % PLANNING_MESSAGES.length);
    }, 2600);
    return () => clearInterval(id);
  }, [loading]);

  const store = (next) => {
    setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setError("Could not save in this browser.");
    }
  };

  const open = (nextTrip) => {
    setTrip(nextTrip);
    setDay(0);
    setActiveStop(null);
    setFitRequest((count) => count + 1);
    setError("");
  };

  const selectDay = (index) => {
    setDay(index);
    setActiveStop(null);
    setFitRequest((count) => count + 1);
  };

  const fitRoute = () => {
    setActiveStop(null);
    setFitRequest((count) => count + 1);
  };

  const applyExample = (example) => {
    setForm({ ...example });
    setError("");
    if (window.matchMedia("(max-width: 900px)").matches) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.querySelector("aside")?.scrollTo({ top: 0, behavior: "smooth" });
    }
    window.setTimeout(() => document.getElementById("destination")?.focus({ preventScroll: true }), 250);
  };

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/plan", { method: "POST", body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create the plan.");
      const days = Array.isArray(data.days) ? data.days.filter((item) => item && typeof item === "object") : [];
      if (!days.length) throw new Error("The itinerary came back empty. Please try again.");
      open({
        ...data,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        meta: {
          destination: form.destination.trim(),
          budget: form.budget,
          interests: form.interests.trim(),
        },
        days: days.map((item) => ({
          theme: typeof item.theme === "string" ? item.theme : "",
          stops: Array.isArray(item.stops) ? item.stops.filter((stop) => stop && typeof stop === "object") : [],
        })),
      });
    } catch (err) {
      setError(err.message || "Could not create the plan. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function downloadPdf() {
    if (!trip || downloading) return;
    setDownloading(true);
    setError("");
    try {
      const { downloadItineraryPdf } = await import("./lib/itineraryPdf");
      downloadItineraryPdf(trip);
    } catch (err) {
      console.error(err);
      setError("Could not create the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  const tripDays = Array.isArray(trip?.days) ? trip.days : [];
  const current = tripDays[day] || null;
  const totalStops = tripDays.reduce(
    (total, item) => total + (Array.isArray(item?.stops) ? item.stops.length : 0),
    0,
  );
  const isSaved = saved.some((item) => item.id === trip?.id);
  const visibleTrip = loading ? null : trip;
  const visibleCurrent = loading ? null : current;

  const toggleSave = () => {
    if (!trip) return;
    store(isSaved ? saved.filter((item) => item.id !== trip.id) : [trip, ...saved]);
  };

  const removeSaved = (id) => store(saved.filter((item) => item.id !== id));

  return (
    <main className={mapExpanded ? "map-expanded" : ""}>
      <aside>
        <div className="brand-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><IconCompass /></span>
            <span>AI Travel Planner</span>
          </div>
          <span className="brand-tag">Plan · Map · Go</span>
        </div>

        <section className="hero">
          <p className="hero-kicker"><IconSparkles />Smart itineraries, zero tab-hopping</p>
          <h1>Where to <span>next?</span></h1>
          <p className="hero-copy">Pick a place, set your pace, and let AI map out every day — stops, pins and a polished PDF included.</p>
        </section>

        <PlannerForm form={form} setForm={setForm} loading={loading} onSubmit={submit} />
        {error && <p className="form-error" role="alert">{error}</p>}

        {loading && (
          <section className="planning-card" aria-label="Planning your trip">
            <div className="planning-head">
              <span className="planning-orb" aria-hidden="true"><IconSparkles /></span>
              <div>
                <h2>Building your itinerary…</h2>
                <p className="planning-message" role="status" aria-live="polite">{PLANNING_MESSAGES[planningStep]}</p>
              </div>
            </div>
            <div className="skeleton-list" aria-hidden="true">
              {[0, 1, 2].map((item) => (
                <div className="skeleton-row" key={item}>
                  <span className="skeleton-dot" />
                  <span className="skeleton-lines"><span /><span /></span>
                </div>
              ))}
            </div>
            <p className="planning-note">Good trips take a moment — Gemini is checking places and grouping stops by area.</p>
          </section>
        )}

        {!loading && !trip && (
          <section className="empty-card">
            <div className="empty-art" aria-hidden="true"><IconPin /></div>
            <h2>Your next adventure starts here</h2>
            <p>Tell us where you&apos;re dreaming of. You&apos;ll get a day-by-day plan, mapped stops and a polished PDF to take with you.</p>
            <div className="example-block">
              <span className="example-label">Need inspiration? Try one</span>
              <div className="example-list">
                {EXAMPLES.map((example) => (
                  <button
                    key={example.destination}
                    type="button"
                    className="example-chip"
                    onClick={() => applyExample(example)}
                  >
                    <strong>{example.destination}</strong>
                    <small>{example.days} days · {example.budget}</small>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {!loading && trip && (
          <section className="trip-card">
            <div className="trip-header">
              <p className="eyebrow">{trip.meta?.destination ? `Curated for ${trip.meta.destination}` : "Your itinerary"}</p>
              <h2>{trip.title || "Travel itinerary"}</h2>
              <div className="trip-facts">
                <span><IconCalendar />{tripDays.length} {tripDays.length === 1 ? "day" : "days"}</span>
                <span><IconPin />{totalStops} {totalStops === 1 ? "stop" : "stops"}</span>
                {trip.meta?.budget && <span><IconWallet />{trip.meta.budget}</span>}
              </div>
            </div>

            <div className="trip-actions">
              <button type="button" className="btn btn-ghost" aria-pressed={isSaved} onClick={toggleSave}>
                <IconBookmark filled={isSaved} />
                {isSaved ? "Remove from saved" : "Save trip"}
              </button>
              <button type="button" className="btn btn-primary" onClick={downloadPdf} disabled={downloading}>
                {downloading ? (
                  <>
                    <span className="spinner spinner-light" aria-hidden="true" />
                    Preparing PDF…
                  </>
                ) : (
                  <>
                    <IconDownload />
                    Download PDF
                  </>
                )}
              </button>
            </div>

            {tripDays.length > 0 && (
              <>
                <nav className="day-tabs" aria-label="Itinerary days">
                  {tripDays.map((item, index) => (
                    <button
                      key={index}
                      type="button"
                      className="day-tab"
                      aria-pressed={index === day}
                      onClick={() => selectDay(index)}
                    >
                      <span>Day {index + 1}</span>
                      {item?.theme && <small>{item.theme}</small>}
                    </button>
                  ))}
                </nav>

                {current && (
                  <div className="day-content" key={`${trip.id || "trip"}-${day}`}>
                    <div className="day-heading">
                      <span className="day-label">Day {day + 1}</span>
                      <h3>{current.theme || "Today's plan"}</h3>
                    </div>

                    {Array.isArray(current.stops) && current.stops.length > 0 ? (
                      <ol className="stop-list">
                        {current.stops.map((stop, index) => {
                          const active = activeStop === index;
                          return (
                            <li key={index}>
                              <button
                                type="button"
                                className={`stop-card${active ? " is-active" : ""}`}
                                aria-pressed={active}
                                onClick={() => setActiveStop(index)}
                              >
                                <span className="stop-number">{index + 1}</span>
                                <span className="stop-body">
                                  <span className="stop-meta">
                                    <strong>{stop.name}</strong>
                                    {stop.time && <small className="time-pill"><IconClock />{stop.time}</small>}
                                  </span>
                                  {stop.why && <span className="stop-why">{stop.why}</span>}
                                  <span className="stop-hint">
                                    <IconPin />
                                    {active ? "Showing on map" : "View on map"}
                                  </span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="muted">No stops planned for this day.</p>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {saved.length > 0 && (
          <section className="sidebar-section saved-section">
            <div className="section-heading">
              <h2>Saved trips</h2>
              <span className="count-badge">{saved.length}</span>
            </div>
            <div className="saved-list">
              {saved.map((item) => (
                <div key={item.id} className={`saved-card${trip?.id === item.id ? " is-current" : ""}`}>
                  <button type="button" className="saved-open" onClick={() => open(item)} disabled={loading}>
                    <span className="saved-icon" aria-hidden="true"><IconPin /></span>
                    <span className="saved-info">
                      <strong>{item.title || "Travel itinerary"}</strong>
                      <small>{itinerarySummary(item)}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="saved-remove"
                    aria-label={`Remove ${item.title || "trip"} from saved trips`}
                    title="Remove from saved"
                    onClick={() => removeSaved(item.id)}
                    disabled={loading}
                  >
                    <IconTrash />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </aside>

      <MapView
        trip={visibleTrip}
        day={day}
        current={visibleCurrent}
        activeStop={loading ? null : activeStop}
        onSelectStop={setActiveStop}
        onFitRoute={fitRoute}
        fitRequest={fitRequest}
        expanded={mapExpanded}
        onToggleExpanded={() => setMapExpanded((value) => !value)}
      />
    </main>
  );
}
