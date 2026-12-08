"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarClock, Image as ImageIcon, Info, MapPin, Plus, ScrollText, Sparkles, Tag, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/features/auth/errors";
import { CoverUpload } from "@/features/create-activity/cover-upload";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import { ApiError } from "@/services/http/client";
import type { Category, City, CommunitySummary } from "@/types/domain";
import { CommunityCard } from "./community-card";
import { communitySchema, formFieldForCommunity, toCommunityInput, type CommunityFormValues } from "./community-schema";

const selectClass = "h-11 w-full rounded-sm border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring aria-[invalid=true]:border-destructive";

function Section({ icon: Icon, title, hint, children }: { icon: typeof Info; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Icon className="size-4.5" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function CommunityForm({
  mode,
  slug,
  initial,
  categories,
  cities,
}: {
  mode: "create" | "edit";
  slug?: string;
  initial: CommunityFormValues;
  categories: Category[];
  cities: City[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [interestDraft, setInterestDraft] = useState("");

  const { register, control, handleSubmit, setValue, getValues, setError, formState: { errors } } = useForm<CommunityFormValues>({
    resolver: zodResolver(communitySchema),
    defaultValues: initial,
    mode: "onTouched",
  });
  const recurring = useFieldArray({ control, name: "recurring" });
  const v = useWatch({ control }) as CommunityFormValues;

  const sortedCities = useMemo(() => [...cities].sort((a, b) => a.name.localeCompare(b.name)), [cities]);
  const category = categories.find((c) => c.id === v.categoryId);
  const city = cities.find((c) => c.id === v.cityId);
  const preview: CommunitySummary | null = category && city ? {
    id: "preview", slug: "preview", name: v.name || "Your community", tagline: v.tagline || "Your tagline appears here",
    coverImageUrl: v.coverPreviewUrl ?? category.imageUrl, city, category, memberCount: 1, interests: v.interests ?? [],
  } : null;

  function addInterest() {
    const t = interestDraft.trim().replace(/,$/, "");
    const current = getValues("interests");
    if (!t || current.some((x) => x.toLowerCase() === t.toLowerCase()) || current.length >= 8) {
      setInterestDraft("");
      return;
    }
    setValue("interests", [...current, t.slice(0, 40)], { shouldDirty: true, shouldValidate: true });
    setInterestDraft("");
  }

  async function onSubmit(values: CommunityFormValues) {
    if (submitting) return;
    setSubmitting(true);
    setFormError("");
    try {
      const input = toCommunityInput(values);
      const saved = mode === "create" ? await services.communities.create(input) : await services.communities.update(slug!, input);
      router.push(`/communities/${saved.slug}`);
      router.refresh();
    } catch (e) {
      setSubmitting(false);
      if (e instanceof ApiError && e.fieldErrors.length > 0) {
        for (const fe of e.fieldErrors) setError(formFieldForCommunity(fe.field), { message: fe.message });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setFormError(applyApiError(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const err = (f: keyof CommunityFormValues) => errors[f]?.message as string | undefined;
  const aria = (f: keyof CommunityFormValues) => ({ "aria-invalid": !!errors[f], "aria-describedby": errors[f] ? `${f}-error` : undefined });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        {formError && <FormAlert>{formError}</FormAlert>}

        <Section icon={Sparkles} title="The basics" hint="A clear name and tagline help the right people find you.">
          <div>
            <Label htmlFor="name">Community name</Label>
            <Input id="name" maxLength={80} placeholder="Weekend Trekkers – Patna" {...aria("name")} {...register("name")} />
            <FieldError id="name-error" message={err("name")} />
          </div>
          <div>
            <Label htmlFor="tagline">Tagline</Label>
            <Input id="tagline" maxLength={160} placeholder="Sunrise treks and day hikes near the city, every weekend" {...aria("tagline")} {...register("tagline")} />
            <div className="mt-1.5 flex justify-between gap-4">
              <FieldError id="tagline-error" message={err("tagline")} />
              <span className="ml-auto text-xs text-muted-foreground">{v.tagline?.length ?? 0}/160</span>
            </div>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">What will you do together?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {categories.map((c) => {
                const on = v.categoryId === c.id;
                return (
                  <label key={c.id} className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                    on ? "border-primary bg-primary-soft text-primary" : "border-border hover:border-muted-foreground/40",
                  )}>
                    <input type="radio" className="sr-only" value={c.id} checked={on} onChange={() => setValue("categoryId", c.id, { shouldDirty: true, shouldValidate: true })} />
                    <span className="truncate">{c.name}</span>
                  </label>
                );
              })}
            </div>
            <FieldError id="categoryId-error" message={err("categoryId")} />
          </fieldset>
        </Section>

        <Section icon={MapPin} title="Where" hint="Your community's home city. Activities can still happen anywhere nearby.">
          <div>
            <Label htmlFor="cityId">City</Label>
            <select id="cityId" className={selectClass} {...aria("cityId")} {...register("cityId")}>
              <option value="">Choose a city</option>
              {sortedCities.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
            </select>
            <FieldError id="cityId-error" message={err("cityId")} />
          </div>
        </Section>

        <Section icon={ImageIcon} title="Cover photo" hint="A photo of your group in action works best.">
          <CoverUpload
            purpose="COMMUNITY_COVER"
            previewUrl={v.coverPreviewUrl}
            emptyHint="No photo? We'll use a picture for your activity type."
            onUploaded={(id, url) => { setValue("coverMediaId", id, { shouldDirty: true }); setValue("coverPreviewUrl", url); }}
            onRemove={() => { setValue("coverMediaId", null, { shouldDirty: true }); setValue("coverPreviewUrl", null); }}
          />
          <FieldError id="coverMediaId-error" message={err("coverMediaId")} />
        </Section>

        <Section icon={Info} title="About" hint="Who is it for, what's the vibe, how often do you meet?">
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={6} maxLength={3000} placeholder="We're a friendly group of weekend trekkers. Beginners are welcome — we go at an easy pace and carpool from the city." {...aria("description")} {...register("description")} />
            <div className="mt-1.5 flex justify-between gap-4">
              <FieldError id="description-error" message={err("description")} />
              <span className="ml-auto text-xs text-muted-foreground">{v.description?.length ?? 0}/3000</span>
            </div>
          </div>
          <div>
            <Label htmlFor="interest-input">Interests <span className="font-normal text-muted-foreground">(up to 8)</span></Label>
            <div className="flex flex-wrap items-center gap-2 rounded-sm border border-border bg-surface p-2 focus-within:border-primary">
              {(v.interests ?? []).map((i) => (
                <span key={i} className="inline-flex items-center gap-1 rounded-full bg-primary-soft py-1 pl-3 pr-1.5 text-sm font-medium text-primary">
                  {i}
                  <button type="button" aria-label={`Remove ${i}`} className="rounded-full p-0.5 hover:bg-primary/10"
                    onClick={() => setValue("interests", getValues("interests").filter((x) => x !== i), { shouldDirty: true })}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                </span>
              ))}
              <input
                id="interest-input"
                value={interestDraft}
                onChange={(e) => setInterestDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addInterest();
                  }
                }}
                onBlur={addInterest}
                placeholder={(v.interests?.length ?? 0) === 0 ? "Type and press Enter, e.g. Night treks" : "Add another"}
                className="min-w-40 flex-1 bg-transparent px-1 py-1 text-sm focus:outline-none"
                disabled={(v.interests?.length ?? 0) >= 8}
              />
            </div>
            <FieldError id="interests-error" message={err("interests")} />
          </div>
        </Section>

        <Section icon={CalendarClock} title="Regular meetups" hint="Optional. Let people know what happens every week or month.">
          {recurring.fields.length === 0 && <p className="text-sm text-muted-foreground">No regular meetups yet.</p>}
          <ul className="space-y-3">
            {recurring.fields.map((f, i) => (
              <li key={f.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
                <div>
                  <label className="sr-only" htmlFor={`r-title-${i}`}>Meetup name</label>
                  <Input id={`r-title-${i}`} placeholder="Sunday morning trek" {...register(`recurring.${i}.title`)} aria-invalid={!!errors.recurring?.[i]?.title} />
                  <FieldError id={`r-title-${i}-error`} message={errors.recurring?.[i]?.title?.message} />
                </div>
                <div>
                  <label className="sr-only" htmlFor={`r-when-${i}`}>When</label>
                  <Input id={`r-when-${i}`} placeholder="Sundays · 5:00 AM" {...register(`recurring.${i}.schedule`)} aria-invalid={!!errors.recurring?.[i]?.schedule} />
                  <FieldError id={`r-when-${i}-error`} message={errors.recurring?.[i]?.schedule?.message} />
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove meetup ${i + 1}`} onClick={() => recurring.remove(i)}>
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          {recurring.fields.length < 5 && (
            <Button type="button" variant="outline" size="sm" onClick={() => recurring.append({ title: "", schedule: "" })}>
              <Plus aria-hidden /> Add a regular meetup
            </Button>
          )}
        </Section>

        <Section icon={ScrollText} title="Community guidelines" hint="One per line. Members see these before joining.">
          <Textarea id="guidelinesText" rows={4} aria-label="Community guidelines" {...aria("guidelinesText")} {...register("guidelinesText")} />
          <FieldError id="guidelinesText-error" message={err("guidelinesText")} />
          <p className="text-xs text-muted-foreground">MeetNear&apos;s own safety guidelines always apply too.</p>
        </Section>

        <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t border-border bg-background/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={submitting}>Cancel</Button>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? (mode === "create" ? "Creating…" : "Saving…") : mode === "create" ? "Create community" : "Save changes"}
          </Button>
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Tag className="size-4" aria-hidden /> Live preview</p>
          {preview ? (
            <div className="pointer-events-none"><CommunityCard community={preview} /></div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Pick an activity type and a city to see how your community will look.
            </div>
          )}
          <p className="text-xs text-muted-foreground">You&apos;ll be the organiser. You can edit everything later.</p>
        </div>
      </aside>
    </form>
  );
}
