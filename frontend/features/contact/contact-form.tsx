"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { services } from "@/services";
import { errorMessage } from "@/services/errors";
import { CONTACT_TOPICS, contactSchema, type ContactInput } from "./schema";

export function ContactForm({ defaultTopic }: { defaultTopic?: ContactInput["topic"] }) {
  const [status, setStatus] = useState<{ kind: "idle" } | { kind: "sent" } | { kind: "error"; message: string }>({ kind: "idle" });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { topic: defaultTopic ?? "general" },
  });

  async function onSubmit(values: ContactInput) {
    setStatus({ kind: "idle" });
    try {
      await services.contact.send(values);
      setStatus({ kind: "sent" });
      reset({ topic: values.topic, name: "", email: "", message: "" });
    } catch (e) {
      setStatus({ kind: "error", message: errorMessage(e) });
    }
  }

  if (status.kind === "sent") {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
        <h2 className="mt-4 text-xl font-bold">Message received</h2>
        <p className="mt-2 text-sm text-muted-foreground">We usually reply within two working days.</p>
        <Button variant="outline" className="mt-6" onClick={() => setStatus({ kind: "idle" })}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 rounded-lg border border-border bg-surface p-6 shadow-card md:p-8">
      {status.kind === "error" && <FormAlert>{status.message}</FormAlert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input id="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} {...register("name")} />
          <FieldError id="name-error" message={errors.name?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
          <FieldError id="email-error" message={errors.email?.message} />
        </div>
      </div>
      <div>
        <Label htmlFor="topic">Topic</Label>
        <select id="topic" {...register("topic")} className="h-11 w-full rounded-sm border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring">
          {CONTACT_TOPICS.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" rows={6} aria-invalid={!!errors.message} aria-describedby={errors.message ? "message-error" : "message-hint"} {...register("message")} />
        <FieldError id="message-error" message={errors.message?.message} />
        {!errors.message && (
          <p id="message-hint" className="mt-1.5 text-xs text-muted-foreground">
            For urgent safety issues during an activity, contact local emergency services (112) first.
          </p>
        )}
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
        <Send aria-hidden />
        {isSubmitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
