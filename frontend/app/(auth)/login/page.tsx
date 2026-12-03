import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/features/auth/auth-card";
import { LoginForm } from "@/features/auth/auth-forms";
import { safeNext } from "@/lib/auth-redirect";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  if (await getSession()) redirect(safeNext(next));
  return (
    <AuthCard title="Welcome back" description="Log in to join activities and chat with your groups.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
