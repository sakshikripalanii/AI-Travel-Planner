"use client";
import { useEffect } from "react";
import { APIProvider, AdvancedMarker, Map, Polyline, useMap } from "@vis.gl/react-google-maps";
import { IconCollapse, IconExpand, IconRoute } from "./Icons";

const DEFAULT_CENTER = { lat: 22, lng: 79 };

function toCoords(stop) {
  if (stop?.lat === null || stop?.lat === undefined || stop?.lat === "") return null;
  if (stop?.lng === null || stop?.lng === undefined || stop?.lng === "") return null;
  const lat = Number(stop.lat);
  const lng = Number(stop.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function MapController({ stops, activeIndex, fitRequest }) {
  const map = useMap();

  // Frame the whole day whenever the day or trip changes, or when Fit route is pressed.
  useEffect(() => {
    if (!map) return;
    const points = (stops || []).map(toCoords).filter(Boolean);
    if (!points.length) return;
    if (points.length === 1) {
      map.setCenter(points[0]);
      map.setZoom(15);
      return;
    }
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((point) => bounds.extend(point));
    map.fitBounds(bounds, 72);
  }, [map, stops, fitRequest]);

  // Selecting a stop in the list or on the map moves the camera to it.
  useEffect(() => {
    if (!map || activeIndex === null || activeIndex === undefined) return;
    const point = toCoords(stops?.[activeIndex]);
    if (!point) return;
    map.panTo(point);
    if ((map.getZoom() ?? 0) < 15) map.setZoom(15);
  }, [map, stops, activeIndex]);

  return null;
}

export default function MapView({
  trip,
  day,
  current,
  activeStop,
  onSelectStop,
  onFitRoute,
  fitRequest,
  expanded,
  onToggleExpanded,
}) {
  const stops = current?.stops || [];
  const mappedStops = stops.map((stop, index) => ({ stop, index, position: toCoords(stop) })).filter((item) => item.position);
  const path = mappedStops.map((item) => item.position);
  const hasCurrentDay = Boolean(trip && current);
  const stopLabel = `${stops.length} ${stops.length === 1 ? "stop" : "stops"}`;

  return (
    <div className={`map-panel${expanded ? " is-expanded" : ""}`}>
      <div className="map-toolbar">
        <div className="map-summary">
          <span className={`map-dot${hasCurrentDay ? "" : " is-idle"}`} aria-hidden="true" />
          <div>
            <strong>{hasCurrentDay ? `Day ${day + 1} route` : "Map preview"}</strong>
            <small>
              {hasCurrentDay ? `${stopLabel} · ${current.theme || "Itinerary"}` : "Plan a trip to drop pins and draw the route"}
            </small>
          </div>
        </div>
        <div className="map-actions">
          {hasCurrentDay && mappedStops.length > 0 && (
            <button type="button" className="map-button" onClick={onFitRoute}>
              <IconRoute />
              <span>Fit route</span>
            </button>
          )}
          <button type="button" className="map-button" onClick={onToggleExpanded} aria-pressed={expanded}>
            {expanded ? <IconCollapse /> : <IconExpand />}
            <span>{expanded ? "Exit full screen" : "Full screen"}</span>
          </button>
        </div>
      </div>

      <div className="map">
        <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
          <Map
            mapId="DEMO_MAP_ID"
            defaultCenter={DEFAULT_CENTER}
            defaultZoom={4}
            style={{ width: "100%", height: "100%" }}
            mapTypeControl={false}
            fullscreenControl={false}
            streetViewControl={false}
          >
            {path.length > 1 && (
              <Polyline
                path={path}
                strokeColor="#0b6e69"
                strokeOpacity={0.85}
                strokeWeight={4}
                zIndex={0}
              />
            )}

            {mappedStops.map(({ stop, index, position }) => {
              const active = activeStop === index;
              return (
                <AdvancedMarker
                  key={`${trip?.id || "trip"}-${day}-${index}`}
                  position={position}
                  title={stop.name}
                  zIndex={active ? 20 : 1}
                  onClick={() => onSelectStop(index)}
                >
                  <div className={`stop-marker${active ? " is-active" : ""}`}>{index + 1}</div>
                </AdvancedMarker>
              );
            })}

            <MapController stops={stops} activeIndex={activeStop} fitRequest={fitRequest} />
          </Map>
        </APIProvider>
      </div>
    </div>
  );
}
