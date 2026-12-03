import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/features/auth/auth-card";
import { RegisterForm } from "@/features/auth/auth-forms";
import { safeNext } from "@/lib/auth-redirect";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function RegisterPage({ searchParams }: Props) {
  const { next } = await searchParams;
  if (await getSession()) redirect(safeNext(next));
  return (
    <AuthCard title="Find your people" description="Create a free account to join and host activities near you.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
