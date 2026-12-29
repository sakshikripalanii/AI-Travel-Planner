"use client";
import { IconArrowRight, IconCheck, IconPin, IconSparkles } from "./Icons";

const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];
const BUDGETS = [
  { value: "Budget", hint: "Smart stays" },
  { value: "Mid-range", hint: "Comfort picks" },
  { value: "Luxury", hint: "Top tier" },
];
const INTEREST_IDEAS = ["Food", "History", "Nature", "Beaches", "Art", "Nightlife", "Shopping", "Adventure"];

export default function PlannerForm({ form, setForm, loading, onSubmit }) {
  const selectedInterests = new Set(
    form.interests
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );

  const toggleInterest = (idea) => {
    setForm((current) => {
      const items = current.interests.split(",").map((item) => item.trim()).filter(Boolean);
      const exists = items.some((item) => item.toLowerCase() === idea.toLowerCase());
      const next = exists ? items.filter((item) => item.toLowerCase() !== idea.toLowerCase()) : [...items, idea];
      return { ...current, interests: next.join(", ").slice(0, 300) };
    });
  };

  return (
    <form className="planner-form" onSubmit={onSubmit}>
      <fieldset disabled={loading}>
        <div className="field">
          <label htmlFor="destination">Destination</label>
          <div className="input-shell">
            <IconPin />
            <input
              id="destination"
              required
              maxLength={100}
              value={form.destination}
              onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
              placeholder="Udaipur, Kyoto, Lisbon…"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="field">
          <span className="field-label" id="days-label">Trip length</span>
          <div className="day-picker" role="group" aria-labelledby="days-label">
            {DAY_OPTIONS.map((count) => (
              <button
                key={count}
                type="button"
                className="day-option"
                aria-pressed={Number(form.days) === count}
                onClick={() => setForm((current) => ({ ...current, days: count }))}
              >
                <span className="day-number">{count}</span>
                <small>{count === 1 ? "day" : "days"}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label" id="budget-label">Budget style</span>
          <div className="budget-picker" role="group" aria-labelledby="budget-label">
            {BUDGETS.map((budget) => (
              <button
                key={budget.value}
                type="button"
                className="budget-option"
                aria-pressed={form.budget === budget.value}
                onClick={() => setForm((current) => ({ ...current, budget: budget.value }))}
              >
                <strong>{budget.value}</strong>
                <small>{budget.hint}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <div className="field-label-row">
            <label className="field-label" htmlFor="interests">Interests</label>
            <span className="field-hint">Pick a few or type your own</span>
          </div>
          <div className="input-shell">
            <IconSparkles />
            <input
              id="interests"
              maxLength={300}
              value={form.interests}
              onChange={(event) => setForm((current) => ({ ...current, interests: event.target.value }))}
              placeholder="food, temples, lakes"
              autoComplete="off"
            />
          </div>
          <div className="interest-chips" role="group" aria-label="Interest suggestions">
            {INTEREST_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                className="chip"
                aria-pressed={selectedInterests.has(idea.toLowerCase())}
                onClick={() => toggleInterest(idea)}
              >
                {selectedInterests.has(idea.toLowerCase()) && <IconCheck />}
                {idea}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="submit-button" disabled={loading}>
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Planning your trip…
            </>
          ) : (
            <>
              <IconSparkles />
              Plan my trip
              <IconArrowRight />
            </>
          )}
        </button>
      </fieldset>
    </form>
  );
}
