"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { safeNext } from "@/lib/auth-redirect";
import { config } from "@/lib/config";
import { services } from "@/services";
import { applyApiError } from "./errors";
import { PasswordInput } from "./password-input";
import { ME_KEY } from "./session";
import {
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
  type ForgotInput,
  type LoginInput,
  type RegisterInput,
  type ResetInput,
} from "./schemas";

function useNext() {
  const sp = useSearchParams();
  return safeNext(sp.get("next"));
}

function withNext(path: string, next: string) {
  return next === "/dashboard" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

const describedBy = (id: string, has: boolean) => (has ? `${id}-error` : undefined);

export function LoginForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const next = useNext();
  const [formError, setFormError] = useState("");
  // Stays disabled after success while the router navigates away.
  const [succeeded, setSucceeded] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setFormError("");
    try {
      const user = await services.auth.login(values);
      setSucceeded(true);
      qc.setQueryData(ME_KEY, user);
      router.replace(next);
      router.refresh();
    } catch (e) {
      setFormError(applyApiError(e, setError, ["email", "password"]));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit, () => setFormError(""))} noValidate className="space-y-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email", !!errors.email)} {...register("email")} />
        <FieldError id="email-error" message={errors.email?.message} />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link href="/forgot-password" className="mb-1.5 text-sm font-medium text-primary hover:underline">Forgot password?</Link>
        </div>
        <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} aria-describedby={describedBy("password", !!errors.password)} {...register("password")} />
        <FieldError id="password-error" message={errors.password?.message} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || succeeded}>
        {isSubmitting || succeeded ? "Logging in…" : "Log in"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        New to MeetNear?{" "}
        <Link href={withNext("/register", next)} className="font-semibold text-primary hover:underline">Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const next = useNext();
  const [formError, setFormError] = useState("");
  const [succeeded, setSucceeded] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit({ fullName, email, password }: RegisterInput) {
    setFormError("");
    try {
      const user = await services.auth.register({ fullName, email, password });
      setSucceeded(true);
      qc.setQueryData(ME_KEY, user);
      router.replace(config.emailVerification ? `/verify-email?next=${encodeURIComponent(next)}` : next);
      router.refresh();
    } catch (e) {
      setFormError(applyApiError(e, setError, ["fullName", "email", "password"]));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      <div>
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={describedBy("fullName", !!errors.fullName)} {...register("fullName")} />
        <FieldError id="fullName-error" message={errors.fullName?.message} />
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email", !!errors.email)} {...register("email")} />
        <FieldError id="email-error" message={errors.email?.message} />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : "password-hint"} {...register("password")} />
        <FieldError id="password-error" message={errors.password?.message} />
        {!errors.password && <p id="password-hint" className="mt-1.5 text-xs text-muted-foreground">At least 8 characters, with a letter and a number.</p>}
      </div>
      <div>
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} aria-describedby={describedBy("confirmPassword", !!errors.confirmPassword)} {...register("confirmPassword")} />
        <FieldError id="confirmPassword-error" message={errors.confirmPassword?.message} />
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm text-muted-foreground">
          <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" aria-invalid={!!errors.acceptTerms} aria-describedby={describedBy("acceptTerms", !!errors.acceptTerms)} {...register("acceptTerms")} />
          <span>
            I agree to the <Link href="/terms" className="font-medium text-primary hover:underline">Terms</Link>, the{" "}
            <Link href="/privacy" className="font-medium text-primary hover:underline">Privacy Policy</Link> and the{" "}
            <Link href="/safety#guidelines" className="font-medium text-primary hover:underline">Community Guidelines</Link>.
          </span>
        </label>
        <FieldError id="acceptTerms-error" message={errors.acceptTerms?.message} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || succeeded}>
        {isSubmitting || succeeded ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={withNext("/login", next)} className="font-semibold text-primary hover:underline">Log in</Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema) });

  async function onSubmit({ email }: ForgotInput) {
    setFormError("");
    try {
      await services.auth.forgotPassword(email);
      setSentTo(email);
    } catch (e) {
      setFormError(applyApiError(e));
    }
  }

  if (sentTo) {
    return (
      <div className="text-center" role="status">
        <MailCheck className="mx-auto size-10 text-primary" aria-hidden />
        <p className="mt-4 text-sm text-muted-foreground">
          If an account exists for <strong className="text-foreground">{sentTo}</strong>, you&apos;ll get an email with a reset link shortly.
        </p>
        <Button asChild variant="outline" className="mt-6"><Link href="/login">Back to log in</Link></Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email", !!errors.email)} {...register("email")} />
        <FieldError id="email-error" message={errors.email?.message} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Remembered it? <Link href="/login" className="font-semibold text-primary hover:underline">Log in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ResetInput>({ resolver: zodResolver(resetSchema) });

  async function onSubmit({ password }: ResetInput) {
    setFormError("");
    try {
      await services.auth.resetPassword(token, password);
      setDone(true);
    } catch (e) {
      setFormError(applyApiError(e, setError, ["password"]));
    }
  }

  if (done) {
    return (
      <div className="text-center" role="status">
        <MailCheck className="mx-auto size-10 text-success" aria-hidden />
        <p className="mt-4 text-sm text-muted-foreground">
          Your password has been changed and you&apos;ve been signed out on all devices.
        </p>
        <Button className="mt-6" onClick={() => router.replace("/login")}>Log in</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError && (
        <FormAlert>
          {formError}{" "}
          <Link href="/forgot-password" className="font-semibold underline">Request a new link</Link>
        </FormAlert>
      )}
      <div>
        <Label htmlFor="password">New password</Label>
        <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : "password-hint"} {...register("password")} />
        <FieldError id="password-error" message={errors.password?.message} />
        {!errors.password && <p id="password-hint" className="mt-1.5 text-xs text-muted-foreground">At least 8 characters, with a letter and a number.</p>}
      </div>
      <div>
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} aria-describedby={describedBy("confirmPassword", !!errors.confirmPassword)} {...register("confirmPassword")} />
        <FieldError id="confirmPassword-error" message={errors.confirmPassword?.message} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
