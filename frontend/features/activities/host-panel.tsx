"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CalendarX, Check, Pencil, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormAlert } from "@/components/ui/field";
import { applyApiError } from "@/features/auth/errors";
import { services } from "@/services";
import type { ActivityDetail } from "@/types/domain";

/** Host-only tools on the activity page: join requests, edit, cancel. */
export function HostPanel({ activity: a }: { activity: ActivityDetail }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const open = a.status === "PUBLISHED" && new Date(a.startsAt) > new Date();

  const requests = useQuery({
    queryKey: ["join-requests", a.id],
    queryFn: () => services.activities.joinRequests(a.id),
    enabled: a.joinMode === "APPROVAL" && open,
  });
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => services.activities.decideRequest(a.id, id, approve),
    onSuccess: () => {
      setError("");
      void qc.invalidateQueries({ queryKey: ["join-requests", a.id] });
      router.refresh();
    },
    onError: (e) => setError(applyApiError(e)),
  });
  const cancel = useMutation({
    mutationFn: () => services.activities.cancel(a.id),
    onSuccess: () => {
      setConfirmCancel(false);
      router.refresh();
    },
    onError: (e) => {
      setConfirmCancel(false);
      setError(applyApiError(e));
    },
  });

  return (
    <section aria-labelledby="host-tools" className="rounded-lg border border-primary/30 bg-primary-soft/40 p-5">
      <h2 id="host-tools" className="font-sans text-sm font-semibold uppercase tracking-wide text-primary">Host tools</h2>
      {error && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}

      {a.joinMode === "APPROVAL" && open && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Join requests</p>
          {requests.isPending ? (
            <p className="mt-2 text-sm text-muted-foreground">Loading…</p>
          ) : requests.isError ? (
            <p className="mt-2 text-sm text-destructive">Couldn&apos;t load requests.</p>
          ) : requests.data.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No requests waiting.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {requests.data.map((r) => (
                <li key={r.id} className="rounded-md border border-border bg-surface p-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={r.user.name} size="sm" />
                    <span className="flex-1 text-sm font-medium">
                      {r.user.name}
                      {r.userVerified && <BadgeCheck className="ml-1 inline size-3.5 text-primary" aria-label="Verified" />}
                    </span>
                    <Button size="sm" variant="outline" aria-label={`Decline ${r.user.name}`} disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: r.id, approve: false })}>
                      <X aria-hidden />
                    </Button>
                    <Button size="sm" aria-label={`Approve ${r.user.name}`} disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: r.id, approve: true })}>
                      <Check aria-hidden /> Approve
                    </Button>
                  </div>
                  {r.message && <p className="mt-2 text-sm text-muted-foreground">&ldquo;{r.message}&rdquo;</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {open && (
        <div className="mt-4 flex gap-2">
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link href={`/activities/${a.id}/edit`}><Pencil aria-hidden /> Edit</Link>
          </Button>
          <Button variant="outline" size="sm" className="flex-1 text-destructive" onClick={() => setConfirmCancel(true)}>
            <CalendarX aria-hidden /> Cancel activity
          </Button>
        </div>
      )}
      {!open && <p className="mt-3 text-sm text-muted-foreground">This activity is closed, so it can&apos;t be edited.</p>}

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel this activity?"
        description={`Everyone who joined (${a.participantCount - 1}) will see it as cancelled. This can't be undone.`}
        confirmLabel="Cancel activity"
        tone="danger"
        busy={cancel.isPending}
        onConfirm={() => cancel.mutate()}
      />
    </section>
  );
}
