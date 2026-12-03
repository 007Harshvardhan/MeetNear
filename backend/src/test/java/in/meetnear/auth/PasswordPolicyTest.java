package in.meetnear.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PasswordPolicyTest {

    @ParameterizedTest
    @ValueSource(strings = {"walks2026", "Abcdefg1", "पासवर्ड-safe-99"})
    void acceptsReasonablePasswords(String p) {
        assertThat(PasswordPolicy.violation(p)).isNull();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "short1", "lettersonly", "1234567890"})
    void rejectsWeakPasswords(String p) {
        assertThat(PasswordPolicy.violation(p)).isNotNull();
    }

    @org.junit.jupiter.api.Test
    void rejectsOverlongPasswords() {
        assertThat(PasswordPolicy.violation("a1".repeat(65))).isEqualTo("Use at most 128 characters");
    }
}
