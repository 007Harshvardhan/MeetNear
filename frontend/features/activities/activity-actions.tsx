"use client";

import { useMutation } from "@tanstack/react-query";
import { CalendarX, Check, Clock, FlaskConical, Lock, LogOut, MessagesSquare, Settings2, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormAlert } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/features/auth/errors";
import { useSession } from "@/features/auth/session";
import { loginHref } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import type { ActivityDetail } from "@/types/domain";

/** `inGroup`: rendered on the group page itself, so no "Open group" links. */
type Props = { activity: ActivityDetail; compact?: boolean; className?: string; inGroup?: boolean };

/**
 * The primary action on an activity page, decided by the API's `viewer` block:
 * join / request / pending / going / hosting / closed. Every change re-renders the page from the server,
 * so counts and the meeting point are always the server's truth.
 */
export function ActivityActions({ activity: a, compact, className, inGroup }: Props) {
  const router = useRouter();
  const session = useSession();
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<null | "request" | "leave" | "withdraw">(null);
  const [message, setMessage] = useState("");
  const v = a.viewer;

  const join = useMutation({
    mutationFn: () => services.activities.join(a.id, message.trim() || undefined),
    onSuccess: () => {
      setDialog(null);
      setMessage("");
      router.refresh();
    },
    onError: (e) => setError(applyApiError(e)),
  });
  const leave = useMutation({
    mutationFn: () => services.activities.leave(a.id),
    onSuccess: () => {
      setDialog(null);
      router.refresh();
    },
    onError: (e) => {
      setDialog(null);
      setError(applyApiError(e));
    },
  });

  const size = compact ? "md" : "lg";
  const full = a.participantCount >= a.maxParticipants;
  const label = a.joinMode === "AUTO" ? "Join Now" : "Request to Join";

  // Signed out (or mock mode without a viewer): go log in and come back with the intent.
  if (!v?.signedIn && session.status !== "signed-in") {
    if (a.status === "CANCELLED") return <Closed className={className} size={size} icon={CalendarX} text="Cancelled" />;
    if (full) return <Closed className={className} size={size} icon={Lock} text="Activity is full" />;
    return (
      <Button asChild size={size} className={className}>
        <Link href={loginHref(`/activities/${a.id}?join=1`)}>
          <UserPlus aria-hidden /> {label}
        </Link>
      </Button>
    );
  }

  const reason = v?.reason ?? (a.isDemo ? "DEMO" : null);
  let content: React.ReactNode;
  switch (reason) {
    case "HOST":
      content = (
        <Button asChild size={size} variant="soft" className={className}>
          {inGroup ? (
            <Link href={`/activities/${a.id}`}><Settings2 aria-hidden /> Manage activity</Link>
          ) : (
            <Link href={`/groups/${a.id}`}><MessagesSquare aria-hidden /> You&apos;re hosting · Open group</Link>
          )}
        </Button>
      );
      break;
    case "MEMBER":
      content = inGroup ? (
        <Button size={size} variant="outline" onClick={() => setDialog("leave")} className={className}>
          <LogOut aria-hidden /> Leave this activity
        </Button>
      ) : (
        <div className={cn("flex gap-2", className)}>
          <Button asChild size={size} variant="soft" className="flex-1">
            <Link href={`/groups/${a.id}`}><Check aria-hidden /> You&apos;re going · Open group</Link>
          </Button>
          <Button size={size} variant="outline" onClick={() => setDialog("leave")} aria-label="Leave this activity">
            <LogOut aria-hidden />
            {!compact && "Leave"}
          </Button>
        </div>
      );
      break;
    case "PENDING":
      content = (
        <div className={cn("flex gap-2", className)}>
          <Button size={size} variant="soft" disabled className="flex-1"><Clock aria-hidden /> Request sent</Button>
          <Button size={size} variant="outline" onClick={() => setDialog("withdraw")}>Withdraw</Button>
        </div>
      );
      break;
    case "DEMO":
      content = <Closed className={className} size={size} icon={FlaskConical} text="Demo — can't be joined" />;
      break;
    case "CANCELLED":
      content = <Closed className={className} size={size} icon={CalendarX} text="Cancelled by the host" />;
      break;
    case "CLOSED":
      content = <Closed className={className} size={size} icon={Lock} text="No longer open" />;
      break;
    case "FULL":
      content = <Closed className={className} size={size} icon={Lock} text="Activity is full" />;
      break;
    default:
      content = (
        <Button
          size={size}
          className={className}
          disabled={join.isPending}
          onClick={() => {
            setError("");
            if (a.joinMode === "APPROVAL") setDialog("request");
            else join.mutate();
          }}
        >
          <UserPlus aria-hidden /> {join.isPending ? "Joining…" : label}
        </Button>
      );
  }

  return (
    <>
      {content}
      {error && !compact && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}
      {error && compact && <p role="alert" className="sr-only">{error}</p>}

      <ConfirmDialog
        open={dialog === "request"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Request to join"
        description="The host reviews each request. You'll see the meeting point and group chat once you're approved."
        confirmLabel="Send request"
        busy={join.isPending}
        onConfirm={() => join.mutate()}
      >
        <label htmlFor="join-message" className="mb-1.5 block text-sm font-semibold">Message to the host <span className="font-normal text-muted-foreground">(optional)</span></label>
        <Textarea id="join-message" rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Hi! I play most weekends and can bring a bat." />
        {error && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === "leave"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Leave this activity?"
        description={a.feePaise > 0 ? "Your spot opens up for someone else. Refunds follow the cancellation policy." : "Your spot opens up for someone else."}
        confirmLabel="Leave"
        tone="danger"
        busy={leave.isPending}
        onConfirm={() => leave.mutate()}
      />
      <ConfirmDialog
        open={dialog === "withdraw"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Withdraw your request?"
        confirmLabel="Withdraw"
        tone="danger"
        busy={leave.isPending}
        onConfirm={() => leave.mutate()}
      />
    </>
  );
}

function Closed({ text, icon: Icon, size, className }: { text: string; icon: typeof Lock; size: "md" | "lg"; className?: string }) {
  return (
    <Button size={size} variant="outline" disabled className={className}>
      <Icon aria-hidden /> {text}
    </Button>
  );
}
