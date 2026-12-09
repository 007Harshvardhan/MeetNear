import { MailWarning, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { CommunityForm } from "@/features/communities/community-form";
import { DEFAULT_GUIDELINES } from "@/features/communities/community-schema";
import { config } from "@/lib/config";
import { getSession } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "Start a community" };

export default async function NewCommunityPage() {
  const user = (await getSession())!;
  if (config.emailVerification && !user.emailVerified) {
    return (
      <Container className="py-16">
        <EmptyState
          icon={MailWarning}
          title="Verify your email to start a community"
          description="Organisers need a verified email so members know who's running the group."
          action={<Button asChild><Link href="/verify-email?next=/communities/new">Verify my email</Link></Button>}
        />
      </Container>
    );
  }
  const [categories, cities] = await Promise.all([services.catalog.categories(), services.account.cities()]);

  return (
    <Container className="py-10 md:py-14">
      <div className="mb-8 flex items-start gap-4">
        <span className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary sm:flex">
          <UsersRound className="size-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold md:text-4xl">Start a community</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Bring together people who love the same thing — weekend cricket, treks, food walks, gaming nights. Members hear about every activity you host.
          </p>
        </div>
      </div>
      <CommunityForm
        mode="create"
        categories={categories}
        cities={cities}
        initial={{
          name: "", tagline: "", description: "", cityId: user.city?.id ?? "", categoryId: "", coverMediaId: null, coverPreviewUrl: null,
          interests: [], guidelinesText: DEFAULT_GUIDELINES, recurring: [],
        }}
      />
    </Container>
  );
}
