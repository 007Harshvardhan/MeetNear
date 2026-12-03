import { Compass } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={Compass}
          title="This page isn't here yet"
          description="It may have moved, or it's still being built. Let's get you back to finding your people."
          action={
            <div className="flex gap-3">
              <Button asChild>
                <Link href="/">Go home</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/discover">Explore activities</Link>
              </Button>
            </div>
          }
        />
      </main>
      <SiteFooter />
    </div>
  );
}
