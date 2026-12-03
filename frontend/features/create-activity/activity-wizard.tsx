"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Globe2, Lock, RotateCcw, ShieldCheck, UserCheck, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ActivityCard } from "@/features/activities/activity-card";
import { applyApiError } from "@/features/auth/errors";
import { formatLongDate, formatTimeRange } from "@/lib/dates";
import { cn, formatFee } from "@/lib/utils";
import { services } from "@/services";
import { ApiError } from "@/services/http/client";
import type { ActivitySummary, Category, City } from "@/types/domain";
import { CoverUpload } from "./cover-upload";
import { LocationPicker } from "./location-picker";
import {
  formFieldFor,
  FREE_POLICY,
  PAID_POLICY,
  STEPS,
  stepForField,
  toInput,
  toUtc,
  wizardSchema,
  type WizardValues,
} from "./schema";

const selectClass = "h-11 w-full rounded-sm border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring aria-[invalid=true]:border-destructive";

interface Draft {
  values: WizardValues;
  step: number;
  idempotencyKey: string;
  savedAt: number;
}

export function ActivityWizard({
  mode,
  activityId,
  initial,
  categories,
  cities,
  draftKey,
  communityName,
  hostName,
  minParticipantsFloor = 1,
}: {
  mode: "create" | "edit";
  activityId?: string;
  initial: WizardValues;
  categories: Category[];
  cities: City[];
  /** localStorage key for autosaved drafts (create mode only). */
  draftKey?: string;
  communityName?: string;
  hostName: string;
  /** Edit mode: can't lower the max below people already in. */
  minParticipantsFloor?: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(mode === "edit" ? STEPS.length - 1 : 0);
  const [formError, setFormError] = useState("");
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef<string>("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const form = useForm<WizardValues>({ resolver: zodResolver(wizardSchema), defaultValues: initial, mode: "onTouched" });
  const { register, control, setValue, getValues, trigger, setError, reset, formState: { errors } } = form;
  const values = useWatch({ control }) as WizardValues;

  // ---------------------------------------------------------------- drafts (create only)
  useEffect(() => {
    if (mode !== "create" || !draftKey) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw) as Draft;
        reset({ ...initial, ...d.values, communityId: initial.communityId ?? d.values.communityId });
        setStep(Math.min(d.step, STEPS.length - 1));
        setMaxReached(Math.min(d.step, STEPS.length - 1));
        idempotencyKey.current = d.idempotencyKey;
        setRestoredAt(d.savedAt);
      }
    } catch {
      /* storage unavailable or corrupt draft: start fresh */
    }
    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore once on mount
  }, []);

  useEffect(() => {
    if (mode !== "create" || !draftKey) return;
    const t = setTimeout(() => {
      try {
        const draft: Draft = { values: getValues(), step: maxReached, idempotencyKey: idempotencyKey.current, savedAt: Date.now() };
        localStorage.setItem(draftKey, JSON.stringify(draft));
      } catch {
        /* quota or private mode: drafts are a convenience */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [values, maxReached, mode, draftKey, getValues]);

  function discardDraft() {
    try {
      if (draftKey) localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
    reset(initial);
    setStep(0);
    setMaxReached(0);
    setRestoredAt(null);
    idempotencyKey.current = crypto.randomUUID();
  }

  // ---------------------------------------------------------------- navigation
  function goTo(i: number) {
    setStep(i);
    setFormError("");
    requestAnimationFrame(() => headingRef.current?.focus());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function next() {
    const ok = await trigger(STEPS[step]!.fields as unknown as FieldPath<WizardValues>[], { shouldFocus: true });
    if (!ok) return;
    const n = step + 1;
    setMaxReached((m) => Math.max(m, n));
    goTo(n);
  }

  // ---------------------------------------------------------------- submit
  async function publish() {
    if (submitting) return; // duplicate-click guard (the idempotency key covers retries and double tabs)
    setFormError("");
    const ok = await trigger();
    if (!ok) {
      const first = STEPS.findIndex((s) => s.fields.some((f) => form.getFieldState(f as FieldPath<WizardValues>).invalid));
      goTo(first === -1 ? 0 : first);
      return;
    }
    setSubmitting(true);
    try {
      const input = toInput(getValues());
      const saved = mode === "create"
        ? await services.activities.create(input, idempotencyKey.current)
        : await services.activities.update(activityId!, input);
      if (mode === "create" && draftKey) {
        try {
          localStorage.removeItem(draftKey);
        } catch {
          /* ignore */
        }
      }
      router.push(`/activities/${saved.id}`);
      router.refresh();
    } catch (e) {
      setSubmitting(false);
      if (e instanceof ApiError && e.fieldErrors.length > 0) {
        for (const fe of e.fieldErrors) setError(formFieldFor(fe.field), { message: fe.message });
        goTo(stepForField(e.fieldErrors[0]!.field));
        return;
      }
      setFormError(applyApiError(e));
    }
  }

  // ---------------------------------------------------------------- derived
  const city = cities.find((c) => c.id === values.cityId);
  const category = categories.find((c) => c.id === values.categoryId);
  const sortedCities = useMemo(() => [...cities].sort((a, b) => a.name.localeCompare(b.name)), [cities]);
  const preview: ActivitySummary | null = useMemo(() => {
    const start = toUtc(values.startDate, values.startTime);
    const end = toUtc(values.endDate, values.endTime);
    if (!category || !city || !start || !end) return null;
    return {
      id: "preview", title: values.title || "Your activity", category,
      coverImageUrl: values.coverPreviewUrl ?? category.imageUrl, city, venueName: values.venueName || "Venue",
      venueLocation: { lat: values.lat ?? 0, lng: values.lng ?? 0 }, startsAt: start.toISOString(), endsAt: end.toISOString(),
      timezone: "Asia/Kolkata", distanceKm: null, participantCount: 1, maxParticipants: values.maxParticipants || 2,
      feePaise: values.isPaid ? (values.feeRupees || 0) * 100 : 0, joinMode: values.joinMode,
      host: { id: "me", name: hostName, avatarUrl: null, verified: false, rating: null }, communityId: values.communityId,
    };
  }, [values, category, city, hostName]);

  const err = (f: keyof WizardValues) => errors[f]?.message as string | undefined;
  const aria = (f: keyof WizardValues) => ({ "aria-invalid": !!errors[f], "aria-describedby": errors[f] ? `${f}-error` : undefined });

  return (
    <div>
      {restoredAt && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-sm" role="status">
          <span>We restored your draft from {new Date(restoredAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.</span>
          <Button type="button" size="sm" variant="ghost" onClick={discardDraft}><RotateCcw aria-hidden /> Start over</Button>
        </div>
      )}

      {/* Stepper */}
      <nav aria-label="Steps" className="-mx-4 mb-8 overflow-x-auto px-4">
        <ol className="flex min-w-max items-center gap-2">
          {STEPS.map((s, i) => {
            const done = i < step || (i <= maxReached && i !== step);
            const reachable = i <= maxReached;
            return (
              <li key={s.id} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => goTo(i)}
                  aria-current={i === step ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                    i === step ? "bg-primary text-primary-foreground" : reachable ? "bg-primary-soft text-primary hover:brightness-95" : "bg-surface-muted text-muted-foreground",
                  )}
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                    {done && i !== step ? <Check className="size-3.5" aria-hidden /> : i + 1}
                  </span>
                  {s.title}
                </button>
                {i < STEPS.length - 1 && <span className="h-px w-4 bg-border" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </nav>

      <form onSubmit={(e) => e.preventDefault()} noValidate className="rounded-xl border border-border bg-surface p-6 shadow-card md:p-8">
        <h2 ref={headingRef} tabIndex={-1} className="text-xl font-bold focus:outline-none">
          Step {step + 1} of {STEPS.length}: {STEPS[step]!.title}
        </h2>
        {formError && <div className="mt-4"><FormAlert>{formError}</FormAlert></div>}

        <div className="mt-6 space-y-5">
          {/* ---------------- Step 1: details ---------------- */}
          {step === 0 && (
            <>
              <div>
                <Label htmlFor="title">Title</Label>
                <Input id="title" placeholder="Evening cricket — need 3 more players" maxLength={120} {...aria("title")} {...register("title")} />
                <FieldError id="title-error" message={err("title")} />
              </div>
              <div>
                <Label htmlFor="categoryId">Category</Label>
                <select id="categoryId" className={selectClass} {...aria("categoryId")} {...register("categoryId")}>
                  <option value="">Choose a category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <FieldError id="categoryId-error" message={err("categoryId")} />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" rows={6} maxLength={5000} placeholder="What will you do, who is it for, what should people bring?" {...aria("description")} {...register("description")} />
                <div className="mt-1.5 flex justify-between gap-4">
                  <FieldError id="description-error" message={err("description")} />
                  <span className="ml-auto text-xs text-muted-foreground">{values.description?.length ?? 0}/5000</span>
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Cover photo</p>
                <CoverUpload
                  previewUrl={values.coverPreviewUrl}
                  onUploaded={(id, url) => { setValue("coverMediaId", id, { shouldDirty: true }); setValue("coverPreviewUrl", url); }}
                  onRemove={() => { setValue("coverMediaId", null, { shouldDirty: true }); setValue("coverPreviewUrl", null); }}
                />
                <FieldError id="coverMediaId-error" message={err("coverMediaId")} />
              </div>
            </>
          )}

          {/* ---------------- Step 2: location ---------------- */}
          {step === 1 && (
            <>
              <div>
                <Label htmlFor="cityId">City</Label>
                <select id="cityId" className={selectClass} {...aria("cityId")} {...register("cityId")}>
                  <option value="">Choose a city</option>
                  {sortedCities.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                </select>
                <FieldError id="cityId-error" message={err("cityId")} />
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Venue on the map</p>
                <LocationPicker
                  value={values.lat != null && values.lng != null ? { lat: values.lat, lng: values.lng } : null}
                  center={city?.centroid ?? null}
                  citySlug={city?.slug}
                  invalid={!!errors.lat}
                  onChange={(p) => { setValue("lng", p.lng, { shouldDirty: true }); setValue("lat", p.lat, { shouldDirty: true, shouldValidate: true }); }}
                  onPlace={(p) => {
                    if (!getValues("venueName")) setValue("venueName", p.name, { shouldDirty: true, shouldValidate: true });
                    setValue("venueAddress", p.address.slice(0, 300), { shouldDirty: true, shouldValidate: true });
                  }}
                />
                <FieldError id="lat-error" message={err("lat")} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="venueName">Venue name</Label>
                  <Input id="venueName" maxLength={160} placeholder="Gandhi Maidan" {...aria("venueName")} {...register("venueName")} />
                  <FieldError id="venueName-error" message={err("venueName")} />
                </div>
                <div>
                  <Label htmlFor="venueAddress">Address</Label>
                  <Input id="venueAddress" maxLength={300} placeholder="Area, city, PIN" {...aria("venueAddress")} {...register("venueAddress")} />
                  <FieldError id="venueAddress-error" message={err("venueAddress")} />
                </div>
              </div>
              <div>
                <Label htmlFor="meetingPoint">Meeting point</Label>
                <Input id="meetingPoint" maxLength={300} placeholder="Main gate, next to the ticket counter" {...aria("meetingPoint")} {...register("meetingPoint")} />
                <FieldError id="meetingPoint-error" message={err("meetingPoint")} />
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-secondary" aria-hidden /> Use a public place. Only people who join see the exact meeting point.
                </p>
              </div>
            </>
          )}

          {/* ---------------- Step 3: schedule ---------------- */}
          {step === 2 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="startDate">Date</Label>
                  <Input id="startDate" type="date" {...aria("startDate")} {...register("startDate", {
                    onChange: (e) => { if (!getValues("endDate") || getValues("endDate") < e.target.value) setValue("endDate", e.target.value); },
                  })} />
                  <FieldError id="startDate-error" message={err("startDate")} />
                </div>
                <div>
                  <Label htmlFor="startTime">Start time</Label>
                  <Input id="startTime" type="time" step={300} {...aria("startTime")} {...register("startTime")} />
                  <FieldError id="startTime-error" message={err("startTime")} />
                </div>
                <div>
                  <Label htmlFor="endDate">End date</Label>
                  <Input id="endDate" type="date" {...aria("endDate")} {...register("endDate")} />
                  <FieldError id="endDate-error" message={err("endDate")} />
                </div>
                <div>
                  <Label htmlFor="endTime">End time</Label>
                  <Input id="endTime" type="time" step={300} {...aria("endTime")} {...register("endTime")} />
                  <FieldError id="endTime-error" message={err("endTime")} />
                </div>
              </div>
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <select id="timezone" className={selectClass} disabled value="Asia/Kolkata" onChange={() => {}}>
                  <option value="Asia/Kolkata">India Standard Time (IST, UTC+05:30)</option>
                </select>
                <p className="mt-1.5 text-xs text-muted-foreground">All of India uses IST. Times are shown to everyone in IST.</p>
              </div>
            </>
          )}

          {/* ---------------- Step 4: participants ---------------- */}
          {step === 3 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="maxParticipants">Maximum people (including you)</Label>
                  <Input id="maxParticipants" type="number" inputMode="numeric" min={Math.max(2, minParticipantsFloor)} max={500} {...aria("maxParticipants")} {...register("maxParticipants", { valueAsNumber: true })} />
                  <FieldError id="maxParticipants-error" message={err("maxParticipants")} />
                  {minParticipantsFloor > 1 && <p className="mt-1.5 text-xs text-muted-foreground">{minParticipantsFloor} people are already in.</p>}
                </div>
                <div>
                  <Label htmlFor="minParticipants">Minimum to go ahead</Label>
                  <Input id="minParticipants" type="number" inputMode="numeric" min={1} max={500} {...aria("minParticipants")} {...register("minParticipants", { valueAsNumber: true })} />
                  <FieldError id="minParticipants-error" message={err("minParticipants")} />
                </div>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Participation fee</legend>
                <Controller control={control} name="isPaid" render={({ field }) => (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[{ v: false, t: "Free", h: "No cost to join" }, { v: true, t: "Paid", h: "Shared costs like turf or tickets" }].map((o) => (
                      <label key={o.t} className={cn("cursor-pointer rounded-md border p-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring", field.value === o.v ? "border-primary bg-primary-soft" : "border-border")}>
                        <input type="radio" className="sr-only" checked={field.value === o.v} onChange={() => {
                          field.onChange(o.v);
                          const policy = getValues("cancellationPolicy");
                          if (o.v && policy === FREE_POLICY) setValue("cancellationPolicy", PAID_POLICY);
                          if (!o.v && policy === PAID_POLICY) setValue("cancellationPolicy", FREE_POLICY);
                        }} />
                        <span className={cn("block font-semibold", field.value === o.v && "text-primary")}>{o.t}</span>
                        <span className="block text-xs text-muted-foreground">{o.h}</span>
                      </label>
                    ))}
                  </div>
                )} />
              </fieldset>
              {values.isPaid && (
                <div className="max-w-xs">
                  <Label htmlFor="feeRupees">Fee per person (₹)</Label>
                  <Input id="feeRupees" type="number" inputMode="numeric" min={1} max={100000} {...aria("feeRupees")} {...register("feeRupees", { valueAsNumber: true })} />
                  <FieldError id="feeRupees-error" message={err("feeRupees")} />
                  <p className="mt-1.5 text-xs text-muted-foreground">Collected by you at the venue for now; online payments come later.</p>
                </div>
              )}
            </>
          )}

          {/* ---------------- Step 5: settings ---------------- */}
          {step === 4 && (
            <>
              {communityName && (
                <p className="rounded-md bg-primary-soft px-4 py-2.5 text-sm">Hosting in <strong className="font-semibold">{communityName}</strong></p>
              )}
              <Choice
                legend="Who can find it"
                value={values.visibility}
                onChange={(v) => setValue("visibility", v as WizardValues["visibility"], { shouldDirty: true })}
                options={[
                  { value: "PUBLIC", label: "Public", hint: "Anyone can discover it", icon: Globe2 },
                  { value: "PRIVATE", label: "Private", hint: "Only people with the link", icon: Lock },
                ]}
              />
              <Choice
                legend="How people join"
                value={values.joinMode}
                onChange={(v) => setValue("joinMode", v as WizardValues["joinMode"], { shouldDirty: true })}
                options={[
                  { value: "AUTO", label: "Instantly", hint: "First come, first served", icon: Zap },
                  { value: "APPROVAL", label: "I approve each person", hint: "Review requests first", icon: UserCheck },
                ]}
              />
              <div>
                <Label htmlFor="rulesText">Group rules <span className="font-normal text-muted-foreground">(one per line, optional)</span></Label>
                <Textarea id="rulesText" rows={4} placeholder={"Bring your own water\nNon-marking shoes only"} {...aria("rulesText")} {...register("rulesText")} />
                <FieldError id="rulesText-error" message={err("rulesText")} />
              </div>
              <div>
                <Label htmlFor="cancellationPolicy">Cancellation policy</Label>
                <Textarea id="cancellationPolicy" rows={3} maxLength={1000} {...aria("cancellationPolicy")} {...register("cancellationPolicy")} />
                <FieldError id="cancellationPolicy-error" message={err("cancellationPolicy")} />
              </div>
            </>
          )}

          {/* ---------------- Step 6: preview ---------------- */}
          {step === 5 && (
            <div className="grid gap-8 md:grid-cols-[320px_1fr]">
              <div>
                <p className="mb-2 text-sm font-semibold text-muted-foreground">How it appears in search</p>
                {preview ? <div className="pointer-events-none"><ActivityCard activity={preview} /></div> : <p className="text-sm text-muted-foreground">Complete the earlier steps to see a preview.</p>}
              </div>
              <dl className="space-y-3 text-sm">
                {[
                  ["Title", values.title],
                  ["Category", category?.name],
                  ["Where", `${values.venueName}, ${city?.name ?? ""}`],
                  ["Meeting point", values.meetingPoint],
                  ["When", (() => { const s = toUtc(values.startDate, values.startTime); const e = toUtc(values.endDate, values.endTime); return s && e ? `${formatLongDate(s.toISOString())}, ${formatTimeRange(s.toISOString(), e.toISOString())} IST` : "—"; })()],
                  ["People", `${values.minParticipants}–${values.maxParticipants} including you`],
                  ["Fee", formatFee(values.isPaid ? (values.feeRupees || 0) * 100 : 0)],
                  ["Visibility", values.visibility === "PUBLIC" ? "Public" : "Private (link only)"],
                  ["Joining", values.joinMode === "AUTO" ? "Instant" : "You approve each request"],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[120px_1fr] gap-3 border-b border-border pb-3">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-6">
          <Button type="button" variant="ghost" onClick={() => goTo(step - 1)} disabled={step === 0 || submitting}>
            <ArrowLeft aria-hidden /> Back
          </Button>
          {mode === "create" && step < STEPS.length - 1 && <span className="hidden text-xs text-muted-foreground sm:block">Your progress is saved on this device.</span>}
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={() => void next()}>Next <ArrowRight aria-hidden /></Button>
          ) : (
            <Button type="button" size="lg" onClick={() => void publish()} disabled={submitting}>
              {submitting ? (mode === "create" ? "Publishing…" : "Saving…") : mode === "create" ? "Publish activity" : "Save changes"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Choice({
  legend,
  value,
  onChange,
  options,
}: {
  legend: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; hint: string; icon: typeof Globe2 }[];
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(({ value: v, label, hint, icon: Icon }) => (
          <label key={v} className={cn("flex cursor-pointer gap-3 rounded-md border p-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring", value === v ? "border-primary bg-primary-soft" : "border-border")}>
            <input type="radio" className="sr-only" checked={value === v} onChange={() => onChange(v)} />
            <Icon className={cn("mt-0.5 size-5 shrink-0", value === v ? "text-primary" : "text-muted-foreground")} aria-hidden />
            <span>
              <span className={cn("block font-semibold", value === v && "text-primary")}>{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
