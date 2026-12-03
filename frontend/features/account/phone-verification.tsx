"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyApiError } from "@/features/auth/errors";
import { codeSchema, phoneSchema, type CodeInput } from "@/features/auth/schemas";
import { ME_KEY } from "@/features/auth/session";
import { services } from "@/services";
import type { UserMe } from "@/types/account";
import type { z } from "zod";

type PhoneForm = z.input<typeof phoneSchema>;
type PhoneOut = z.output<typeof phoneSchema>;

export function PhoneVerification({ user }: { user: UserMe }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [stage, setStage] = useState<"view" | "enter" | "code">(user.phoneVerified ? "view" : "enter");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const phoneForm = useForm<PhoneForm, unknown, PhoneOut>({ resolver: zodResolver(phoneSchema) });
  const codeForm = useForm<CodeInput>({ resolver: zodResolver(codeSchema) });

  async function sendCode({ phone: p }: PhoneOut) {
    setError("");
    try {
      await services.auth.sendPhoneOtp(p);
      setPhone(p);
      setStage("code");
    } catch (e) {
      setError(applyApiError(e));
    }
  }

  async function verify({ code }: CodeInput) {
    setError("");
    try {
      const me = await services.auth.verifyPhone(phone, code);
      qc.setQueryData(ME_KEY, me);
      setStage("view");
      router.refresh();
    } catch (e) {
      setError(applyApiError(e));
    }
  }

  return (
    <section id="phone" aria-labelledby="phone-title" className="scroll-mt-24 rounded-lg border border-border bg-surface p-6 shadow-card">
      <h2 id="phone-title" className="flex items-center gap-2 text-lg font-bold"><Smartphone className="size-5 text-primary" aria-hidden /> Phone verification</h2>
      <p className="mt-1 text-sm text-muted-foreground">A verified phone earns your profile the badge hosts look for. Your number is never shown to other members.</p>
      <div className="mt-5">
        {error && <div className="mb-4"><FormAlert>{error}</FormAlert></div>}

        {stage === "view" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <BadgeCheck className="size-5 text-success" aria-hidden /> Verified · {user.phoneMasked}
            </p>
            <Button variant="outline" size="sm" onClick={() => setStage("enter")}>Change number</Button>
          </div>
        )}

        {stage === "enter" && (
          <form onSubmit={phoneForm.handleSubmit(sendCode)} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <Label htmlFor="phone-number">Mobile number</Label>
              <div className="flex">
                <span className="inline-flex h-11 items-center rounded-l-sm border border-r-0 border-border bg-surface-muted px-3 text-sm text-muted-foreground">+91</span>
                <Input
                  id="phone-number"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  className="rounded-l-none"
                  aria-invalid={!!phoneForm.formState.errors.phone}
                  aria-describedby={phoneForm.formState.errors.phone ? "phone-error" : undefined}
                  {...phoneForm.register("phone")}
                />
              </div>
              <FieldError id="phone-error" message={phoneForm.formState.errors.phone?.message} />
            </div>
            <Button type="submit" className="sm:mt-[26px]" disabled={phoneForm.formState.isSubmitting}>
              {phoneForm.formState.isSubmitting ? "Sending…" : "Send code"}
            </Button>
          </form>
        )}

        {stage === "code" && (
          <form onSubmit={codeForm.handleSubmit(verify)} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <Label htmlFor="phone-code">Code sent to {phone.slice(0, 3)} {phone.slice(3)}</Label>
              <Input
                id="phone-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit code"
                aria-invalid={!!codeForm.formState.errors.code}
                aria-describedby={codeForm.formState.errors.code ? "phone-code-error" : undefined}
                {...codeForm.register("code")}
              />
              <FieldError id="phone-code-error" message={codeForm.formState.errors.code?.message} />
              <button type="button" onClick={() => setStage("enter")} className="mt-2 text-sm font-medium text-primary hover:underline">Use a different number</button>
            </div>
            <Button type="submit" className="sm:mt-[26px]" disabled={codeForm.formState.isSubmitting}>
              {codeForm.formState.isSubmitting ? "Verifying…" : "Verify"}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
