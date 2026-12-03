"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/features/auth/errors";
import { ME_KEY } from "@/features/auth/session";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import type { InterestRef, UserMe, Visibility } from "@/types/account";
import type { City } from "@/types/domain";
import { profileSchema, type ProfileInput } from "./profile-schema";

const selectClass = "h-11 w-full rounded-sm border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";

const VISIBILITY: { value: Visibility; label: string; hint: string }[] = [
  { value: "PUBLIC", label: "Everyone", hint: "Anyone, including people not signed in" },
  { value: "MEMBERS", label: "Members", hint: "Only signed-in MeetNear members" },
  { value: "PRIVATE", label: "Only me", hint: "Others see just your name" },
];

function titleCase(slug: string) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-lg border border-border bg-surface p-6 shadow-card">
      <h2 id={`${id}-title`} className="text-lg font-bold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function RadioCards<T extends string>({ name, value, onChange, options }: { name: string; value: T; onChange: (v: T) => void; options: { value: T; label: string; hint: string }[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            "cursor-pointer rounded-md border p-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
            value === o.value ? "border-primary bg-primary-soft" : "border-border hover:border-muted-foreground/40",
          )}
        >
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          <span className={cn("block font-semibold", value === o.value && "text-primary")}>{o.label}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{o.hint}</span>
        </label>
      ))}
    </div>
  );
}

export function ProfileForm({ user, cities, interests }: { user: UserMe; cities: City[]; interests: InterestRef[] }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);

  const { register, handleSubmit, control, setError, getValues, formState: { errors, isSubmitting, isDirty }, reset } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user.fullName,
      bio: user.bio ?? "",
      cityId: user.city?.id ?? "",
      preferredLanguage: user.preferredLanguage,
      interestIds: user.interests.map((i) => i.id),
      ...user.privacy,
    },
  });
  const bio = useWatch({ control, name: "bio" });
  const locationSharing = useWatch({ control, name: "locationSharing" });

  const grouped = useMemo(() => {
    const m = new Map<string, InterestRef[]>();
    for (const i of interests) {
      const k = i.categorySlug ?? "other";
      m.set(k, [...(m.get(k) ?? []), i]);
    }
    return [...m.entries()];
  }, [interests]);

  const sortedCities = useMemo(() => [...cities].sort((a, b) => a.name.localeCompare(b.name)), [cities]);

  async function onSubmit(v: ProfileInput) {
    setFormError("");
    setSaved(false);
    try {
      const updated = await services.account.update({
        ...v,
        bio: v.bio || null,
        cityId: v.locationSharing === "OFF" || !v.cityId ? null : v.cityId,
      });
      qc.setQueryData(ME_KEY, updated);
      reset({ ...v, cityId: updated.city?.id ?? "" });
      setSaved(true);
      router.refresh();
    } catch (e) {
      setFormError(applyApiError(e, setError, ["fullName", "bio", "cityId", "preferredLanguage", "interestIds"]));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {formError && <FormAlert>{formError}</FormAlert>}

      <Section id="basics" title="Basics" description="This is what people see when you host or join an activity.">
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} {...register("fullName")} />
          <FieldError id="fullName-error" message={errors.fullName?.message} />
        </div>
        <div>
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" rows={4} placeholder="Weekend cricketer, always up for a trek. New to Pune." aria-invalid={!!errors.bio} aria-describedby="bio-count" {...register("bio")} />
          <div className="mt-1.5 flex justify-between gap-4">
            <FieldError id="bio-error" message={errors.bio?.message} />
            <p id="bio-count" className={cn("ml-auto text-xs", (bio?.length ?? 0) > 500 ? "text-destructive" : "text-muted-foreground")}>{bio?.length ?? 0}/500</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="cityId">City</Label>
            <select id="cityId" className={selectClass} disabled={locationSharing === "OFF"} {...register("cityId")}>
              <option value="">Not set</option>
              {sortedCities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}, {c.state}</option>
              ))}
            </select>
            {locationSharing === "OFF" && <p className="mt-1.5 text-xs text-muted-foreground">Location sharing is off, so no city is stored.</p>}
          </div>
          <div>
            <Label htmlFor="preferredLanguage">Language</Label>
            <select id="preferredLanguage" className={selectClass} {...register("preferredLanguage")}>
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
        </div>
      </Section>

      <Section id="interests" title="Interests" description="Pick what you enjoy — we use these to suggest activities and people.">
        <Controller
          control={control}
          name="interestIds"
          render={({ field }) => (
            <div className="space-y-4">
              {grouped.map(([cat, items]) => (
                <fieldset key={cat}>
                  <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titleCase(cat)}</legend>
                  <div className="flex flex-wrap gap-2">
                    {items.map((i) => {
                      const on = field.value.includes(i.id);
                      return (
                        <button
                          key={i.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            // Read the live value: rapid taps must not overwrite each other.
                            const current = getValues("interestIds");
                            field.onChange(current.includes(i.id) ? current.filter((x) => x !== i.id) : [...current, i.id]);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                            on ? "border-primary bg-primary-soft text-primary" : "border-border hover:border-muted-foreground/40",
                          )}
                        >
                          {on && <Check className="size-3.5" aria-hidden />}
                          {i.name}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <p className="text-xs text-muted-foreground">{field.value.length} selected · up to 20</p>
              <FieldError id="interestIds-error" message={errors.interestIds?.message} />
            </div>
          )}
        />
      </Section>

      <Section id="privacy" title="Privacy" description="You're in control of what other members can see. Email and phone are never shown.">
        <div>
          <p className="mb-2 text-sm font-semibold">Who can see your profile</p>
          <Controller control={control} name="profileVisibility" render={({ field }) => <RadioCards name="profileVisibility" value={field.value} onChange={field.onChange} options={VISIBILITY} />} />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Who can see activities you&apos;ve joined</p>
          <Controller control={control} name="activityHistoryVisibility" render={({ field }) => <RadioCards name="activityHistoryVisibility" value={field.value} onChange={field.onChange} options={VISIBILITY} />} />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Location</p>
          <Controller
            control={control}
            name="locationSharing"
            render={({ field }) => (
              <RadioCards
                name="locationSharing"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "CITY", label: "City only", hint: "Your city is shown and used for suggestions" },
                  { value: "OFF", label: "Don't share", hint: "No location is stored on your profile" },
                ]}
              />
            )}
          />
          <p className="mt-2 text-xs text-muted-foreground">We never track your location in the background. &ldquo;Near me&rdquo; searches use your position once and don&apos;t store it.</p>
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t border-border bg-background/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-lg sm:border sm:px-6">
        {saved && !isDirty && (
          <p role="status" className="mr-auto flex items-center gap-1.5 text-sm font-medium text-success">
            <CheckCircle2 className="size-4" aria-hidden /> Saved
          </p>
        )}
        <Button asChild variant="ghost"><Link href="/profile">Cancel</Link></Button>
        <Button type="submit" disabled={isSubmitting || !isDirty}>{isSubmitting ? "Saving…" : "Save changes"}</Button>
      </div>
    </form>
  );
}
