package in.meetnear.auth;

import java.util.regex.Pattern;

/** Same rules as the web form (features/auth/schemas.ts): 8–128 chars, at least one letter and one digit. */
final class PasswordPolicy {
    private static final Pattern LETTER = Pattern.compile("[A-Za-z]");
    private static final Pattern DIGIT = Pattern.compile("\\d");

    private PasswordPolicy() {}

    static String violation(String password) {
        if (password == null || password.length() < 8) return "Use at least 8 characters";
        if (password.length() > 128) return "Use at most 128 characters";
        if (!LETTER.matcher(password).find()) return "Include at least one letter";
        if (!DIGIT.matcher(password).find()) return "Include at least one number";
        return null;
    }
}
