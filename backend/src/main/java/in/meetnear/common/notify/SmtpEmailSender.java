package in.meetnear.common.notify;

import in.meetnear.common.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Sends email over SMTP. In development the SMTP server is Mailpit (docker compose, UI on :8025);
 * in production point MAIL_HOST at Amazon SES SMTP or similar.
 */
@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name = "meetnear.mail-mode", havingValue = "smtp", matchIfMissing = true)
class SmtpEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailSender.class);
    private final JavaMailSender mail;
    private final AppProperties props;

    SmtpEmailSender(JavaMailSender mail, AppProperties props) {
        this.mail = mail;
        this.props = props;
    }

    @Override
    public void send(String to, String subject, String textBody) {
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(props.mailFrom());
        msg.setTo(to);
        msg.setSubject(subject);
        msg.setText(textBody);
        try {
            mail.send(msg);
        } catch (MailException e) {
            // Don't fail the user's request because the mail relay hiccupped; they can request a resend.
            log.error("Failed to send email '{}'", subject, e);
        }
    }
}
