package in.meetnear.common.notify;

import in.meetnear.common.config.AppProperties;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.HtmlUtils;

/**
 * MAIL_MODE=brevo: sends through Brevo's HTTPS API (https://developers.brevo.com/reference/sendtransacemail).
 * Works where outbound SMTP ports are blocked, such as Render's free plan. MAIL_FROM must be a sender
 * verified in the Brevo account. Without BREVO_API_KEY the email is written to the log instead, so a
 * half-configured deployment still lets the owner finish sign-ups.
 */
@Component
@ConditionalOnProperty(name = "meetnear.mail-mode", havingValue = "brevo")
class BrevoEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(BrevoEmailSender.class);
    private static final Pattern NAME_ADDR = Pattern.compile("^\\s*(.*?)\\s*<([^>]+)>\\s*$");

    private final RestClient http;
    private final String apiKey;
    private final String fromName;
    private final String fromEmail;
    /** Preview deployments: also log an email Brevo rejected (e.g. sender not verified yet) so sign-ups aren't blocked. */
    private boolean logOnFailure;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    void setLogOnFailure(@Value("${meetnear.brevo.log-on-failure:false}") boolean logOnFailure) {
        this.logOnFailure = logOnFailure;
    }

    BrevoEmailSender(AppProperties props, @Value("${meetnear.brevo.api-key:}") String apiKey,
                     @Value("${meetnear.brevo.url:https://api.brevo.com}") String baseUrl) {
        this.http = RestClient.builder().baseUrl(baseUrl).build();
        this.apiKey = apiKey;
        Matcher m = NAME_ADDR.matcher(props.mailFrom());
        if (m.matches()) {
            this.fromName = m.group(1).isBlank() ? "MeetNear" : m.group(1);
            this.fromEmail = m.group(2).trim();
        } else {
            this.fromName = "MeetNear";
            this.fromEmail = props.mailFrom().trim();
        }
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("MAIL_MODE=brevo but BREVO_API_KEY is empty — emails will be written to the log until it is set.");
        }
    }

    @Override
    public void send(String to, String subject, String textBody) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("[EMAIL — not sent, BREVO_API_KEY missing] to={} subject=\"{}\"\n{}", to, subject, textBody);
            return;
        }
        Map<String, Object> body = Map.of(
                "sender", Map.of("name", fromName, "email", fromEmail),
                "to", List.of(Map.of("email", to)),
                "subject", subject,
                "textContent", textBody,
                "htmlContent", html(subject, textBody));
        try {
            http.post().uri("/v3/smtp/email")
                    .header("api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            // Never fail the user's request because the provider hiccupped; they can ask for a new code.
            log.error("Brevo rejected email '{}': {}", subject, e.getMessage());
            if (logOnFailure) log.warn("[EMAIL — not sent, Brevo error] to={} subject=\"{}\"\n{}", to, subject, textBody);
        }
    }

    /** A simple branded HTML version; the 6-digit code (if any) is shown large. */
    static String html(String subject, String text) {
        String escaped = HtmlUtils.htmlEscape(text);
        Matcher code = Pattern.compile("\\b(\\d{6})\\b").matcher(escaped);
        if (code.find()) {
            escaped = code.replaceFirst("<span style=\"display:inline-block;margin:12px 0;padding:12px 20px;font-size:28px;"
                    + "letter-spacing:6px;font-weight:700;background:#EEEDFF;color:#635BFF;border-radius:12px\">$1</span>");
        }
        escaped = escaped.replaceAll("(https?://[^\\s<]+)", "<a href=\"$1\" style=\"color:#635BFF\">$1</a>").replace("\n", "<br>");
        return "<!doctype html><html><body style=\"margin:0;background:#F8FAFC;font-family:Inter,Segoe UI,Roboto,Arial,sans-serif;color:#111827\">"
                + "<div style=\"max-width:520px;margin:0 auto;padding:32px 20px\">"
                + "<div style=\"font-size:22px;font-weight:800;margin-bottom:20px\">Meet<span style=\"color:#635BFF\">Near</span></div>"
                + "<div style=\"background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:24px;font-size:15px;line-height:1.6\">"
                + "<h1 style=\"font-size:18px;margin:0 0 12px\">" + HtmlUtils.htmlEscape(subject) + "</h1>" + escaped + "</div>"
                + "<p style=\"font-size:12px;color:#64748B;margin-top:16px\">You're getting this because someone used this address on MeetNear.</p>"
                + "</div></body></html>";
    }
}
