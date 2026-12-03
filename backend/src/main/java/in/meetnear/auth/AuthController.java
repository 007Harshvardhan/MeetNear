package in.meetnear.auth;

import in.meetnear.auth.AuthDtos.CodeRequest;
import in.meetnear.auth.AuthDtos.ForgotRequest;
import in.meetnear.auth.AuthDtos.LoginRequest;
import in.meetnear.auth.AuthDtos.PhoneRequest;
import in.meetnear.auth.AuthDtos.PhoneVerifyRequest;
import in.meetnear.auth.AuthDtos.RegisterRequest;
import in.meetnear.auth.AuthDtos.ResetRequest;
import in.meetnear.common.error.ApiException;
import in.meetnear.common.error.Problems;
import in.meetnear.common.web.ClientIp;
import in.meetnear.common.web.CurrentUser;
import in.meetnear.users.UserDtos.UserMe;
import in.meetnear.users.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication")
class AuthController {

    private final AuthService auth;
    private final UserService users;
    private final AuthCookies cookies;

    AuthController(AuthService auth, UserService users, AuthCookies cookies) {
        this.auth = auth;
        this.users = users;
        this.cookies = cookies;
    }

    @PostMapping("/register")
    @Operation(summary = "Create an account and sign in. A verification code is emailed.")
    ResponseEntity<UserMe> register(@Valid @RequestBody RegisterRequest body, HttpServletRequest req) {
        AuthService.Session s = auth.register(body.fullName(), body.email(), body.password(), ClientIp.of(req), req.getHeader(HttpHeaders.USER_AGENT));
        return withSession(HttpStatus.CREATED, s);
    }

    @PostMapping("/login")
    @Operation(summary = "Sign in with email and password")
    ResponseEntity<UserMe> login(@Valid @RequestBody LoginRequest body, HttpServletRequest req) {
        AuthService.Session s = auth.login(body.email(), body.password(), ClientIp.of(req), req.getHeader(HttpHeaders.USER_AGENT));
        return withSession(HttpStatus.OK, s);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate the refresh token and issue a new access token")
    ResponseEntity<?> refresh(@CookieValue(name = AuthCookies.REFRESH, required = false) String refreshToken, HttpServletRequest req) {
        HttpHeaders h = new HttpHeaders();
        try {
            AuthService.Session s = auth.refresh(refreshToken, req.getHeader(HttpHeaders.USER_AGENT));
            cookies.write(h, s.accessToken(), s.refreshToken());
            return ResponseEntity.noContent().headers(h).build();
        } catch (ApiException e) {
            // Dead session: clear the cookies so the browser stops presenting them.
            cookies.clear(h);
            return ResponseEntity.status(e.code().status()).headers(h).contentType(MediaType.APPLICATION_PROBLEM_JSON)
                    .body(Problems.of(e.code(), e.getMessage()));
        }
    }

    @PostMapping("/logout")
    @Operation(summary = "Sign out this device (revokes the refresh-token family)")
    ResponseEntity<Void> logout(@CookieValue(name = AuthCookies.REFRESH, required = false) String refreshToken, HttpServletRequest req) {
        auth.logout(refreshToken, ClientIp.of(req));
        HttpHeaders h = new HttpHeaders();
        cookies.clear(h);
        return ResponseEntity.noContent().headers(h).build();
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Confirm the emailed 6-digit code")
    ResponseEntity<UserMe> verifyEmail(@Valid @RequestBody CodeRequest body) {
        var user = auth.verifyEmail(CurrentUser.require(), body.code());
        // Re-issue the access token so its `ev` claim is current; the refresh token is unchanged.
        HttpHeaders h = new HttpHeaders();
        cookies.writeAccess(h, auth.accessTokenFor(user));
        return ResponseEntity.ok().headers(h).body(users.me(user.getId()));
    }

    @PostMapping("/verify-email/resend")
    @Operation(summary = "Email a new verification code")
    ResponseEntity<Void> resendEmail() {
        auth.resendEmailCode(CurrentUser.require());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/phone/send-otp")
    @Operation(summary = "Text a 6-digit code to an Indian mobile number")
    ResponseEntity<Void> sendOtp(@Valid @RequestBody PhoneRequest body) {
        auth.sendPhoneOtp(CurrentUser.require(), body.phone());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/phone/verify")
    @Operation(summary = "Confirm the texted code; the number becomes the account's verified phone")
    ResponseEntity<UserMe> verifyPhone(@Valid @RequestBody PhoneVerifyRequest body) {
        auth.verifyPhone(CurrentUser.require(), body.phone(), body.code());
        return ResponseEntity.ok(users.me(CurrentUser.require()));
    }

    @PostMapping("/password/forgot")
    @Operation(summary = "Email a password-reset link (always 202, so accounts can't be discovered)")
    ResponseEntity<Void> forgot(@Valid @RequestBody ForgotRequest body, HttpServletRequest req) {
        auth.forgotPassword(body.email(), ClientIp.of(req));
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/password/reset")
    @Operation(summary = "Set a new password using the emailed link; signs out all devices")
    ResponseEntity<Void> reset(@Valid @RequestBody ResetRequest body, HttpServletRequest req) {
        auth.resetPassword(body.token(), body.newPassword(), ClientIp.of(req));
        HttpHeaders h = new HttpHeaders();
        cookies.clear(h);
        return ResponseEntity.noContent().headers(h).build();
    }

    private ResponseEntity<UserMe> withSession(HttpStatus status, AuthService.Session s) {
        HttpHeaders h = new HttpHeaders();
        cookies.write(h, s.accessToken(), s.refreshToken());
        return ResponseEntity.status(status).headers(h).body(users.me(s.userId()));
    }
}
