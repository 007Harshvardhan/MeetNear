import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout/container";
import { VerifyEmailForm } from "@/features/auth/verify-email-form";
import { safeNext } from "@/lib/auth-redirect";
import { config } from "@/lib/config";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Verify your email" };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function VerifyEmailPage({ searchParams }: Props) {
  const user = (await getSession())!;
  const next = safeNext((await searchParams).next);
  if (user.emailVerified || !config.emailVerification) redirect(next);

  return (
    <Container className="flex justify-center py-14">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <MailCheck className="size-10 text-primary" aria-hidden />
        <h1 className="mt-4 text-2xl font-extrabold">Check your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent a 6-digit code to <strong className="text-foreground">{user.email}</strong>. It expires in 15 minutes.
        </p>
        <div className="mt-6">
          <VerifyEmailForm email={user.email} next={next} />
        </div>
      </div>
    </Container>
  );
}
