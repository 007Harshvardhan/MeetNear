import type { Metadata } from "next";
import Link from "next/link";
import { FormAlert } from "@/components/ui/field";
import { AuthCard } from "@/features/auth/auth-card";
import { ResetPasswordForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false }, referrer: "no-referrer" };

type Props = { searchParams: Promise<{ token?: string }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && /^[A-Za-z0-9_-]{20,100}$/.test(token);
  return (
    <AuthCard title="Set a new password" description="Choose a new password for your MeetNear account.">
      {valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <FormAlert>
          This reset link is incomplete. <Link href="/forgot-password" className="font-semibold underline">Request a new one</Link>.
        </FormAlert>
      )}
    </AuthCard>
  );
}
