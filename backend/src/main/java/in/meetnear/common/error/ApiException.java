package in.meetnear.common.error;

/** Domain exception rendered as RFC 9457 problem details by {@link GlobalExceptionHandler}. */
public class ApiException extends RuntimeException {

    private final ErrorCode code;
    private final String field;

    public ApiException(ErrorCode code) {
        this(code, code.defaultMessage());
    }

    public ApiException(ErrorCode code, String message) {
        this(code, message, null);
    }

    /** A validation problem tied to one request field, so the form can show it next to the input. */
    public ApiException(ErrorCode code, String message, String field) {
        super(message);
        this.code = code;
        this.field = field;
    }

    public static ApiException invalid(String field, String message) {
        return new ApiException(ErrorCode.VALIDATION_FAILED, message, field);
    }

    public ErrorCode code() {
        return code;
    }

    public String field() {
        return field;
    }
}
