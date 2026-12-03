"use client";

import { cn } from "@/lib/utils";
import type { Category } from "@/types/domain";
import { DATE_OPTIONS, PRICE_OPTIONS, RADIUS_OPTIONS, type DiscoverParams } from "./filters";

type Update = (patch: Partial<DiscoverParams>) => void;

function Pill({
  name,
  value,
  checked,
  disabled,
  onSelect,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "cursor-pointer select-none rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        checked
          ? "border-primary bg-primary-soft text-primary"
          : "border-border bg-surface text-foreground hover:border-muted-foreground/40",
        disabled && "cursor-not-allowed opacity-40 hover:border-border",
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={onSelect} className="sr-only" />
      {children}
    </label>
  );
}

function Group({ legend, hint, children }: { legend: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border pb-5 last:border-0">
      <legend className="mb-3 text-sm font-semibold text-foreground">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  );
}

export function FiltersPanel({
  params,
  update,
  categories,
  hasOrigin,
  idPrefix,
}: {
  params: DiscoverParams;
  update: Update;
  categories: Category[];
  hasOrigin: boolean;
  /** Distinguishes radio groups when the panel is rendered twice (sidebar + mobile sheet). */
  idPrefix: string;
}) {
  return (
    <div className="space-y-5">
      <Group legend="Category">
        <Pill name={`${idPrefix}-cat`} value="" checked={!params.cat} onSelect={() => update({ cat: undefined })}>
          All
        </Pill>
        {categories.map((c) => (
          <Pill key={c.id} name={`${idPrefix}-cat`} value={c.slug} checked={params.cat === c.slug} onSelect={() => update({ cat: c.slug })}>
            {c.name}
          </Pill>
        ))}
      </Group>

      <Group legend="Date">
        {DATE_OPTIONS.map((o) => (
          <Pill
            key={o.value || "any"}
            name={`${idPrefix}-date`}
            value={o.value}
            checked={(params.date ?? "") === o.value}
            onSelect={() => update({ date: o.value || undefined })}
          >
            {o.label}
          </Pill>
        ))}
      </Group>

      <Group legend="Distance" hint={hasOrigin ? undefined : "Choose a city or use your location to filter by distance."}>
        <Pill name={`${idPrefix}-radius`} value="" checked={!params.radius} disabled={!hasOrigin} onSelect={() => update({ radius: undefined })}>
          Any
        </Pill>
        {RADIUS_OPTIONS.map((r) => (
          <Pill
            key={r}
            name={`${idPrefix}-radius`}
            value={String(r)}
            checked={params.radius === r}
            disabled={!hasOrigin}
            onSelect={() => update({ radius: r })}
          >
            Within {r} km
          </Pill>
        ))}
      </Group>

      <Group legend="Price">
        {PRICE_OPTIONS.map((o) => (
          <Pill
            key={o.value || "any"}
            name={`${idPrefix}-price`}
            value={o.value}
            checked={(params.price ?? "") === o.value}
            onSelect={() => update({ price: (o.value || undefined) as DiscoverParams["price"] })}
          >
            {o.label}
          </Pill>
        ))}
      </Group>

      <fieldset>
        <legend className="sr-only">Availability</legend>
        <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">
          Only activities with spots left
          <input
            type="checkbox"
            checked={params.slots === "1"}
            onChange={(e) => update({ slots: e.target.checked ? "1" : undefined })}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-6 w-11 shrink-0 rounded-full bg-border transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
          />
        </label>
      </fieldset>
    </div>
  );
}
