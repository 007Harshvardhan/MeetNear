"use client";

import "leaflet/dist/leaflet.css";
import type { LeafletMouseEvent, Map as LeafletMap, Marker } from "leaflet";
import { Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyApiError } from "@/features/auth/errors";
import { services } from "@/services";
import type { GeoPoint, Place } from "@/types/domain";

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * Venue picker: search a place (geocoded via our backend) or tap/drag the pin.
 * Leaflet is imported on demand so it only loads on this step.
 */
export function LocationPicker({
  value,
  center,
  citySlug,
  onChange,
  onPlace,
  invalid,
}: {
  value: GeoPoint | null;
  center: GeoPoint | null;
  citySlug?: string;
  onChange: (p: GeoPoint) => void;
  onPlace: (p: Place) => void;
  invalid?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Latest props for the async map setup (the city can be chosen before Leaflet finishes loading).
  const centerRef = useRef(center);
  centerRef.current = center;
  const valueRef = useRef(value);
  valueRef.current = value;
  const [ready, setReady] = useState(false);

  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  function placeMarker(p: GeoPoint) {
    const L = leaflet.current;
    if (!L || !map.current) return;
    if (!marker.current) {
      marker.current = L.marker([p.lat, p.lng], {
        draggable: true,
        keyboard: true,
        title: "Meeting place",
        icon: L.divIcon({
          className: "",
          html: '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:var(--primary);transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>',
          iconSize: [28, 28],
          iconAnchor: [14, 28],
        }),
      }).addTo(map.current);
      marker.current.on("dragend", () => {
        const ll = marker.current!.getLatLng();
        onChangeRef.current({ lat: round(ll.lat), lng: round(ll.lng) });
      });
    } else {
      marker.current.setLatLng([p.lat, p.lng]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !el.current || map.current) return;
      leaflet.current = L;
      const v = valueRef.current;
      const c = centerRef.current;
      const start = v ?? c ?? { lat: 22.5, lng: 79 };
      map.current = L.map(el.current, { scrollWheelZoom: false }).setView([start.lat, start.lng], v ? 16 : c ? 12 : 4);
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map.current);
      map.current.on("click", (e: LeafletMouseEvent) => {
        const p = { lat: round(e.latlng.lat), lng: round(e.latlng.lng) };
        placeMarker(p);
        onChangeRef.current(p);
      });
      if (v) placeMarker(v);
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  // Recentre when the city changes (or the map becomes ready) and no pin has been placed yet.
  const centerKey = center ? `${center.lat},${center.lng}` : "";
  useEffect(() => {
    const c = centerRef.current;
    if (ready && c && !valueRef.current && map.current) map.current.setView([c.lat, c.lng], 12);
  }, [centerKey, ready]);

  async function search() {
    if (q.trim().length < 3) {
      setSearchError("Type at least 3 characters");
      return;
    }
    setSearching(true);
    setSearchError("");
    try {
      setResults(await services.geo.search(q.trim(), citySlug));
    } catch (e) {
      setSearchError(applyApiError(e));
      setResults(null);
    } finally {
      setSearching(false);
    }
  }

  function choose(p: Place) {
    const point = { lat: round(p.lat), lng: round(p.lng) };
    placeMarker(point);
    map.current?.setView([point.lat, point.lng], 16);
    onChange(point);
    onPlace(p);
    setResults(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Search for the venue</span>
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void search();
              }
            }}
            placeholder="Search a venue, e.g. Gandhi Maidan"
          />
        </label>
        <Button type="button" variant="outline" onClick={() => void search()} disabled={searching}>
          {searching ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />}
          <span className="sr-only sm:not-sr-only">Search</span>
        </Button>
      </div>
      {searchError && <p role="alert" className="text-sm text-destructive">{searchError}</p>}
      {results && (
        <ul className="max-h-56 overflow-y-auto rounded-md border border-border bg-surface" aria-label="Search results">
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">No places found — tap the map to drop a pin instead.</li>
          ) : (
            results.map((p, i) => (
              <li key={`${p.lat},${p.lng},${i}`}>
                <button type="button" onClick={() => choose(p)} className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-sm hover:bg-surface-muted">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>
                    <span className="block font-medium">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">{p.address}</span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
      <div className="relative">
        <div
          ref={el}
          className={`relative z-0 h-72 overflow-hidden rounded-lg border ${invalid ? "border-destructive" : "border-border"}`}
          role="application"
          aria-label="Map. Tap to place the meeting pin; drag the pin to adjust."
          aria-busy={!ready}
        />
        {!ready && (
          <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-lg bg-surface-muted text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Loading map…
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {value ? `Pin set at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}. Drag it to adjust.` : "Tap the map to drop a pin at the public venue."}
      </p>
    </div>
  );
}

function round(n: number) {
  return Math.round(n * 1e6) / 1e6;
}
