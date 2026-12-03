import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Container } from "@/components/layout/container";
import { ActivityWizard } from "@/features/create-activity/activity-wizard";
import { fromInput } from "@/features/create-activity/schema";
import { getSession, requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "Edit activity" };

type Props = { params: Promise<{ id: string }> };

export default async function EditActivityPage({ params }: Props) {
  const { id } = await params;
  const user = (await getSession())!;
  const cookieHeader = await requestCookieHeader();
  const [input, detail, categories, cities] = await Promise.all([
    services.activities.editable(id, { cookieHeader }),
    services.activities.get(id, { cookieHeader }),
    services.catalog.categories(),
    services.account.cities(),
  ]);
  // editable() is host-only; anyone else gets a 404 rather than a hint that the activity exists.
  if (!input || !detail) notFound();

  return (
    <Container className="max-w-4xl py-10 md:py-14">
      <Link href={`/activities/${id}`} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> Back to activity
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold">Edit activity</h1>
      <p className="mt-2 text-muted-foreground">{detail.participantCount - 1} {detail.participantCount === 2 ? "person has" : "people have"} joined. Changes are visible to them right away.</p>
      <div className="mt-8">
        <ActivityWizard
          mode="edit"
          activityId={id}
          initial={fromInput(input, detail.coverImageUrl.startsWith("/api/") ? detail.coverImageUrl : null)}
          categories={categories}
          cities={cities}
          communityName={detail.community?.name}
          hostName={user.fullName}
          minParticipantsFloor={detail.participantCount}
        />
      </div>
    </Container>
  );
}
