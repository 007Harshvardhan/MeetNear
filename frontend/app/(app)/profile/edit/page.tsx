import { ChevronLeft, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PhoneVerification } from "@/features/account/phone-verification";
import { ProfileForm } from "@/features/account/profile-form";
import { config } from "@/lib/config";
import { getSession } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditProfilePage() {
  const user = (await getSession())!;
  const [cities, interests] = await Promise.all([services.account.cities(), services.account.interests()]);

  return (
    <Container className="max-w-3xl py-10 md:py-14">
      <Link href="/profile" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> Back to profile
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold">Edit profile</h1>

      {config.emailVerification && !user.emailVerified && (
        <p className="mt-6 flex flex-wrap items-center gap-2 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <Mail className="size-4 text-amber-600 dark:text-warning" aria-hidden />
          Your email isn&apos;t verified yet.
          <Link href="/verify-email?next=/profile/edit" className="font-semibold text-primary hover:underline">Verify now</Link>
        </p>
      )}

      <div className="mt-8 space-y-6">
        <ProfileForm user={user} cities={cities} interests={interests} />
        {config.phoneVerification && <PhoneVerification user={user} />}
      </div>
    </Container>
  );
}
