package in.meetnear.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Whether new accounts must confirm their email with a 6-digit code before hosting.
 * Turned off (EMAIL_VERIFICATION=false) on previews without an email provider: sign-up then sends no code,
 * accounts stay honestly "not verified", and hosting doesn't require verification.
 */
@Component
public class EmailVerificationPolicy {

    private final boolean required;

    EmailVerificationPolicy(@Value("${meetnear.email-verification:true}") boolean required) {
        this.required = required;
    }

    public boolean required() {
        return required;
    }
}
