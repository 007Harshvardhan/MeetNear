import { MailWarning } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ActivityWizard } from "@/features/create-activity/activity-wizard";
import { emptyValues } from "@/features/create-activity/schema";
import { config } from "@/lib/config";
import { getSession, requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "Host an activity" };

type Props = { searchParams: Promise<{ community?: string }> };

export default async function CreateActivityPage({ searchParams }: Props) {
  const user = (await getSession())!;
  if (config.emailVerification && !user.emailVerified) {
    return (
      <Container className="py-16">
        <EmptyState
          icon={MailWarning}
          title="Verify your email to host"
          description="Hosts need a verified email so people know who they're meeting. It takes a minute."
          action={<Button asChild><Link href="/verify-email?next=/create-activity">Verify my email</Link></Button>}
        />
      </Container>
    );
  }

  const { community: communityParam } = await searchParams;
  const [categories, cities, community] = await Promise.all([
    services.catalog.categories(),
    services.account.cities(),
    communityParam ? services.communities.get(communityParam, { cookieHeader: await requestCookieHeader() }) : Promise.resolve(null),
  ]);
  // Only pre-select a community the host actually belongs to (the API checks again).
  const hostCommunity = community?.viewer?.isMember ? community : null;
  const initial = { ...emptyValues(hostCommunity?.id ?? null), cityId: hostCommunity?.city.id ?? user.city?.id ?? "" };
  if (hostCommunity) initial.categoryId = hostCommunity.category.id;

  return (
    <Container className="max-w-4xl py-10 md:py-14">
      <h1 className="text-3xl font-extrabold md:text-4xl">Host an activity</h1>
      <p className="mt-2 text-muted-foreground">Six quick steps. People nearby can join as soon as you publish.</p>
      <div className="mt-8">
        <ActivityWizard
          mode="create"
          initial={initial}
          categories={categories}
          cities={cities}
          draftKey={`meetnear:draft:create-activity:${user.id}`}
          communityName={hostCommunity?.name}
          hostName={user.fullName}
        />
      </div>
    </Container>
  );
}
