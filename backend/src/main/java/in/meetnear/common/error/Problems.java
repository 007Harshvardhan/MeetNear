package in.meetnear.common.error;

import java.net.URI;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

public final class Problems {

    private Problems() {}

    public static ProblemDetail of(ErrorCode code, String detail) {
        return of(code.status(), code, detail);
    }

    public static ProblemDetail of(HttpStatusCode status, ErrorCode code, String detail) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setType(URI.create("https://meetnear.in/errors/" + code.name().toLowerCase().replace('_', '-')));
        pd.setTitle(code.defaultMessage());
        pd.setProperty("code", code.name());
        return pd;
    }

    public static ProblemDetail validation(List<Map<String, String>> fieldErrors) {
        ProblemDetail pd = of(ErrorCode.VALIDATION_FAILED, ErrorCode.VALIDATION_FAILED.defaultMessage());
        pd.setProperty("errors", fieldErrors);
        return pd;
    }
}
