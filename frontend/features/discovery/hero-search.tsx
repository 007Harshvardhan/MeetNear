"use client";

import { MapPin, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { City } from "@/types/domain";
import { CityCombobox } from "./city-combobox";

/** Activity + location search. Submits to /discover with URL params so results are shareable. */
export function HeroSearch({ cities }: { cities: City[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [citySlug, setCitySlug] = useState("");
  const [cityText, setCityText] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    const city = citySlug || cityText.trim();
    if (city) params.set("city", city);
    const qs = params.toString();
    router.push(qs ? `/discover?${qs}` : "/discover");
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      aria-label="Search activities"
      className="flex w-full flex-col gap-2 rounded-xl border border-border bg-surface p-2 shadow-card sm:flex-row sm:items-center sm:gap-0"
    >
      <label className="flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 focus-within:bg-surface-muted">
        <Search className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="sr-only">What do you want to do?</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cricket, trekking, food walks…"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </label>
      <div className="hidden h-8 w-px bg-border sm:block" aria-hidden />
      <div className="flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 focus-within:bg-surface-muted">
        <MapPin className="size-5 shrink-0 text-secondary" aria-hidden />
        <label className="sr-only" htmlFor="hero-city">City or area</label>
        <CityCombobox
          cities={cities}
          value={citySlug}
          onChange={(slug) => setCitySlug(slug)}
          onTextChange={(t) => {
            setCityText(t);
            if (!t) setCitySlug("");
          }}
          placeholder="City, e.g. Patna"
          inputId="hero-city"
          className="flex-1"
        />
      </div>
      <Button type="submit" size="lg" className="sm:ml-1">
        <Search aria-hidden />
        Search
      </Button>
    </form>
  );
}
