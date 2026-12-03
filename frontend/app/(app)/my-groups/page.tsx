import { MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { MyActivityRow } from "@/features/activities/my-activity-row";
import { requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "My groups" };

/** Every activity has a group: the people going, the meeting point and (soon) the chat. */
export default async function MyGroupsPage() {
  const groups = (await services.activities.mine("upcoming", { cookieHeader: await requestCookieHeader() })).filter((a) => a.myRole !== "PENDING");
  return (
    <Container className="max-w-4xl py-10 md:py-14">
      <h1 className="text-3xl font-extrabold md:text-4xl">My groups</h1>
      <p className="mt-2 text-muted-foreground">Each activity you host or join has a group with the meeting point and everyone who&apos;s going.</p>
      {groups.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No groups yet"
          description="Join an activity and its group will appear here."
          action={<Button asChild><Link href="/discover">Explore activities</Link></Button>}
        />
      ) : (
        <ul className="mt-8 space-y-3">{groups.map((a) => <li key={a.id}><MyActivityRow activity={{ ...a }} /></li>)}</ul>
      )}
    </Container>
  );
}
