package in.meetnear.common.error;

import org.springframework.http.HttpStatus;

/** Stable, machine-readable error codes returned in problem+json `code`. The frontend switches on these. */
public enum ErrorCode {
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Some fields need attention"),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email or password is incorrect"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Please log in to continue"),
    SESSION_EXPIRED(HttpStatus.UNAUTHORIZED, "Your session has expired. Please log in again."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "You don't have permission to do that"),
    ACCOUNT_SUSPENDED(HttpStatus.FORBIDDEN, "This account has been suspended"),
    EMAIL_TAKEN(HttpStatus.CONFLICT, "An account with this email already exists"),
    PHONE_TAKEN(HttpStatus.CONFLICT, "This phone number is already verified on another account"),
    ALREADY_VERIFIED(HttpStatus.CONFLICT, "Already verified"),
    INVALID_CODE(HttpStatus.BAD_REQUEST, "That code is incorrect or has expired"),
    INVALID_TOKEN(HttpStatus.BAD_REQUEST, "This link is invalid or has expired"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Not found"),
    EMAIL_NOT_VERIFIED(HttpStatus.FORBIDDEN, "Verify your email before hosting"),
    ACTIVITY_FULL(HttpStatus.CONFLICT, "This activity is full"),
    ALREADY_MEMBER(HttpStatus.CONFLICT, "You're already in this group"),
    REQUEST_PENDING(HttpStatus.CONFLICT, "Your request is waiting for the host"),
    NOT_MEMBER(HttpStatus.CONFLICT, "You're not part of this activity"),
    ACTIVITY_CLOSED(HttpStatus.CONFLICT, "This activity is no longer open"),
    INVALID_STATE(HttpStatus.CONFLICT, "That can't be done right now"),
    MEDIA_INVALID(HttpStatus.BAD_REQUEST, "Upload a JPEG, PNG or WebP image under 5 MB"),
    UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "This service is temporarily unavailable"),
    RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Please wait a moment and try again."),
    BAD_ORIGIN(HttpStatus.FORBIDDEN, "Request origin not allowed");

    private final HttpStatus status;
    private final String defaultMessage;

    ErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus status() {
        return status;
    }

    public String defaultMessage() {
        return defaultMessage;
    }
}
