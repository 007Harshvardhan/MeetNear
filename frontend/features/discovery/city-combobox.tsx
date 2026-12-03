"use client";

import { Check, MapPin } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { City } from "@/types/domain";

interface Props {
  cities: City[];
  /** Selected city slug ("" for none). */
  value: string;
  onChange: (slug: string, city?: City) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  /** Allows submitting free text that doesn't match a known city (hero search). */
  onTextChange?: (text: string) => void;
  inputId?: string;
  ariaLabel?: string;
}

/** Accessible, dependency-free city search (WAI-ARIA combobox with listbox popup). */
export function CityCombobox({
  cities, value, onChange, placeholder = "Any city", className, inputClassName, onTextChange, inputId, ariaLabel,
}: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const selected = cities.find((c) => c.slug === value);
  const [text, setText] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the input in sync when the selection changes from outside (e.g. "Clear filters").
  const [lastValue, setLastValue] = useState(value);
  if (lastValue !== value) {
    setLastValue(value);
    setText(selected?.name ?? "");
  }

  const matches = useMemo(() => {
    const t = text.trim().toLowerCase();
    const list = !t || t === selected?.name.toLowerCase()
      ? [...cities].sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name))
      : cities.filter((c) => c.name.toLowerCase().includes(t) || c.state.toLowerCase().includes(t));
    return list.slice(0, 8);
  }, [cities, text, selected]);

  function choose(city: City | undefined) {
    onChange(city?.slug ?? "", city);
    setText(city?.name ?? "");
    onTextChange?.(city?.name ?? "");
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open && matches[active]) {
      e.preventDefault();
      choose(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className={cn("relative", className)}>
      <input
        ref={inputRef}
        id={inputId}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `${id}-opt-${active}` : undefined}
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          setText(e.target.value);
          onTextChange?.(e.target.value);
          setActive(0);
          setOpen(true);
          if (e.target.value === "") onChange("", undefined);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // Delay so a click on an option registers first.
          setTimeout(() => {
            setOpen(false);
            if (!onTextChange) setText(cities.find((c) => c.slug === value)?.name ?? "");
          }, 120);
        }}
        onKeyDown={onKeyDown}
        className={cn("w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none", inputClassName)}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+10px)] z-30 min-w-56 overflow-hidden rounded-md border border-border bg-surface py-1 shadow-pop"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">No matching city yet</li>
          ) : (
            matches.map((c, i) => (
              <li
                key={c.id}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={c.slug === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(c)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm",
                  i === active && "bg-surface-muted",
                )}
              >
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex-1">
                  <span className="font-medium text-foreground">{c.name}</span>
                  <span className="text-muted-foreground">, {c.state}</span>
                </span>
                {c.slug === value && <Check className="size-4 text-primary" aria-hidden />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
