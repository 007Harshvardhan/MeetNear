"use client";

import { useMutation } from "@tanstack/react-query";
import { Check, FlaskConical, Pencil, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { applyApiError } from "@/features/auth/errors";
import { useSession } from "@/features/auth/session";
import { loginHref } from "@/lib/auth-redirect";
import { services } from "@/services";
import type { CommunityDetail } from "@/types/domain";

export function CommunityActions({ community: c }: { community: CommunityDetail }) {
  const router = useRouter();
  const session = useSession();
  const [error, setError] = useState("");
  const [confirmLeave, setConfirmLeave] = useState(false);
  const join = useMutation({
    mutationFn: () => services.communities.join(c.slug),
    onSuccess: () => router.refresh(),
    onError: (e) => setError(applyApiError(e)),
  });
  const leave = useMutation({
    mutationFn: () => services.communities.leave(c.slug),
    onSuccess: () => {
      setConfirmLeave(false);
      router.refresh();
    },
    onError: (e) => {
      setConfirmLeave(false);
      setError(applyApiError(e));
    },
  });

  let button: React.ReactNode;
  if (!c.viewer?.signedIn && session.status !== "signed-in") {
    button = (
      <Button asChild size="lg">
        <Link href={loginHref(`/communities/${c.slug}`)}><UserPlus aria-hidden /> Join community</Link>
      </Button>
    );
  } else if (c.viewer?.isOwner) {
    button = (
      <Button asChild size="lg" variant="soft">
        <Link href={`/communities/${c.slug}/edit`}><Pencil aria-hidden /> Edit community</Link>
      </Button>
    );
  } else if (c.viewer?.isMember) {
    button = (
      <Button size="lg" variant="soft" onClick={() => setConfirmLeave(true)} aria-label="You're a member. Leave community">
        <Check aria-hidden /> Member · Leave
      </Button>
    );
  } else if (c.isDemo) {
    button = <Button size="lg" variant="outline" disabled><FlaskConical aria-hidden /> Demo — can&apos;t be joined</Button>;
  } else {
    button = (
      <Button size="lg" disabled={join.isPending} onClick={() => { setError(""); join.mutate(); }}>
        <UserPlus aria-hidden /> {join.isPending ? "Joining…" : "Join community"}
      </Button>
    );
  }

  return (
    <div>
      {button}
      {error && <p role="alert" className="mt-2 max-w-xs text-sm text-destructive">{error}</p>}
      <ConfirmDialog
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        title={`Leave ${c.name}?`}
        description="You'll stop hearing about its activities. You can rejoin any time."
        confirmLabel="Leave"
        tone="danger"
        busy={leave.isPending}
        onConfirm={() => leave.mutate()}
      />
    </div>
  );
}
