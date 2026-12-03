"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { services } from "@/services";
import { applyApiError } from "./errors";
import { codeSchema, type CodeInput } from "./schemas";
import { ME_KEY } from "./session";

const RESEND_COOLDOWN = 60;

export function VerifyEmailForm({ email, next }: { email: string; next: string }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CodeInput>({ resolver: zodResolver(codeSchema) });

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function onSubmit({ code }: CodeInput) {
    setError("");
    try {
      const me = await services.auth.verifyEmail(code);
      qc.setQueryData(ME_KEY, me);
      router.replace(next);
      router.refresh();
    } catch (e) {
      setError(applyApiError(e));
    }
  }

  async function resend() {
    setError("");
    setNotice("");
    try {
      await services.auth.resendEmailCode();
      setNotice(`We sent a new code to ${email}.`);
      setCooldown(RESEND_COOLDOWN);
    } catch (e) {
      setError(applyApiError(e));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {error && <FormAlert>{error}</FormAlert>}
      {notice && <FormAlert tone="info">{notice}</FormAlert>}
      <div>
        <Label htmlFor="code">Verification code</Label>
        <Input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="6-digit code"
          className="text-center font-display text-xl tracking-[0.5em]"
          aria-invalid={!!errors.code}
          aria-describedby={errors.code ? "code-error" : undefined}
          {...register("code")}
        />
        <FieldError id="code-error" message={errors.code?.message} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Verifying…" : "Verify email"}
      </Button>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={resend} disabled={cooldown > 0} className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline">
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
        <button type="button" onClick={() => router.replace(next)} className="font-medium text-muted-foreground hover:text-foreground">
          Do this later
        </button>
      </div>
    </form>
  );
}
