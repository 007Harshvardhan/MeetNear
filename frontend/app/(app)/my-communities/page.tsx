import { Plus, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CommunityCard } from "@/features/communities/community-card";
import { requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "My communities" };

export default async function MyCommunitiesPage() {
  const list = await services.communities.mine({ cookieHeader: await requestCookieHeader() });
  const running = list.filter((c) => c.myRole !== "MEMBER");
  const joined = list.filter((c) => c.myRole === "MEMBER");

  return (
    <Container className="py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold md:text-4xl">My communities</h1>
          <p className="mt-2 text-muted-foreground">Groups you run and groups you&apos;ve joined.</p>
        </div>
        <Button asChild><Link href="/communities/new"><Plus aria-hidden /> Start a community</Link></Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="You're not in any communities yet"
          description="Join one near you, or start your own for the things you love doing."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild><Link href="/communities/new">Start a community</Link></Button>
              <Button asChild variant="outline"><Link href="/communities">Browse communities</Link></Button>
            </div>
          }
        />
      ) : (
        <div className="mt-8 space-y-10">
          {running.length > 0 && (
            <section aria-labelledby="running">
              <h2 id="running" className="flex items-center gap-2 text-lg font-bold">You organise <Badge>{running.length}</Badge></h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{running.map((c) => <CommunityCard key={c.id} community={c} />)}</div>
            </section>
          )}
          {joined.length > 0 && (
            <section aria-labelledby="joined">
              <h2 id="joined" className="flex items-center gap-2 text-lg font-bold">You&apos;ve joined <Badge variant="secondary">{joined.length}</Badge></h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{joined.map((c) => <CommunityCard key={c.id} community={c} />)}</div>
            </section>
          )}
        </div>
      )}
    </Container>
  );
}
