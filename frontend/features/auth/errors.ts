import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/services/http/client";
import { errorMessage } from "@/services/errors";

const FRIENDLY: Record<string, string> = {
  INVALID_CREDENTIALS: "That email and password don't match. Check them and try again.",
  EMAIL_TAKEN: "An account with this email already exists. Try logging in instead.",
  RATE_LIMITED: "Too many attempts. Please wait a few minutes and try again.",
  ACCOUNT_SUSPENDED: "This account has been suspended. Contact support if you think this is a mistake.",
  INVALID_CODE: "That code is incorrect or has expired. Request a new one if needed.",
  INVALID_TOKEN: "This reset link is invalid or has expired. Request a new one.",
  PHONE_TAKEN: "This number is already verified on another MeetNear account.",
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
};

/**
 * Shows backend field errors next to their inputs and returns a message for the form-level alert.
 */
export function applyApiError<T extends FieldValues>(e: unknown, setError?: UseFormSetError<T>, fields: string[] = []): string {
  if (e instanceof ApiError) {
    let placed = false;
    if (setError) {
      for (const fe of e.fieldErrors) {
        if (fields.includes(fe.field)) {
          setError(fe.field as Path<T>, { message: fe.message });
          placed = true;
        }
      }
    }
    if (e.code && FRIENDLY[e.code]) return FRIENDLY[e.code]!;
    if (placed) return "";
    return e.message;
  }
  return errorMessage(e);
}
