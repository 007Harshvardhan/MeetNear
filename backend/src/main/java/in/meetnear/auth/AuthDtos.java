package in.meetnear.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

final class AuthDtos {
    private AuthDtos() {}

    record RegisterRequest(
            @NotBlank(message = "Enter your full name") @Size(min = 2, max = 80, message = "Name must be 2–80 characters") String fullName,
            @NotBlank(message = "Enter your email") @Email(message = "Enter a valid email address") @Size(max = 254) String email,
            @NotBlank(message = "Choose a password") @Size(max = 128) String password) {}

    record LoginRequest(
            @NotBlank(message = "Enter your email") @Size(max = 254) String email,
            @NotBlank(message = "Enter your password") @Size(max = 128) String password) {}

    record CodeRequest(@NotBlank @Pattern(regexp = "\\d{6}", message = "Enter the 6-digit code") String code) {}

    /** Indian mobile numbers in E.164 form: +91 followed by 10 digits starting 6–9. */
    record PhoneRequest(@NotBlank @Pattern(regexp = "\\+91[6-9]\\d{9}", message = "Enter a valid Indian mobile number") String phone) {}

    record PhoneVerifyRequest(
            @NotBlank @Pattern(regexp = "\\+91[6-9]\\d{9}", message = "Enter a valid Indian mobile number") String phone,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Enter the 6-digit code") String code) {}

    record ForgotRequest(@NotBlank @Email(message = "Enter a valid email address") @Size(max = 254) String email) {}

    record ResetRequest(@NotBlank @Size(max = 100) String token, @NotBlank @Size(max = 128) String newPassword) {}
}
