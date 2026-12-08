"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { applyApiError } from "@/features/auth/errors";
import { services } from "@/services";
import type { MediaPurpose } from "@/services/types";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 5 * 1024 * 1024;

/** Uploads immediately on pick; the server re-checks type and size from the file's bytes. */
export function CoverUpload({
  previewUrl,
  onUploaded,
  onRemove,
  purpose = "ACTIVITY_COVER",
  emptyHint = "No photo? We'll use a picture for the category.",
}: {
  purpose?: MediaPurpose;
  emptyHint?: string;
  previewUrl: string | null;
  onUploaded: (mediaId: string, previewUrl: string) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!TYPES.includes(file.type)) return setError("Use a JPEG, PNG or WebP image.");
    if (file.size > MAX) return setError("That image is over 5 MB. Try a smaller one.");
    setBusy(true);
    try {
      const media = await services.media.upload(file, purpose);
      onUploaded(media.id, media.url);
    } catch (e) {
      setError(applyApiError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {previewUrl ? (
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- user upload preview, already optimised server-side */}
          <img src={previewUrl} alt="Cover preview" className="size-full object-cover" />
          <Button type="button" size="sm" variant="outline" className="absolute right-3 top-3 bg-surface/90" onClick={onRemove}>
            <Trash2 aria-hidden /> Remove
          </Button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-surface text-center transition-colors hover:border-primary has-[:focus-visible]:border-primary"
        >
          {busy ? <Loader2 className="size-8 animate-spin text-primary" aria-hidden /> : <ImagePlus className="size-8 text-primary" aria-hidden />}
          <span className="text-sm font-semibold">{busy ? "Uploading…" : "Add a cover photo"}</span>
          <span className="text-xs text-muted-foreground">JPEG, PNG or WebP · up to 5 MB · optional</span>
          <input id={id} type="file" accept={TYPES.join(",")} className="sr-only" disabled={busy}
            onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {!previewUrl && <p className="mt-2 text-xs text-muted-foreground">{emptyHint}</p>}
    </div>
  );
}
