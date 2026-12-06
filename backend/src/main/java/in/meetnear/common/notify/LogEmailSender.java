package in.meetnear.common.notify;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * MAIL_MODE=log: writes emails to the application log instead of sending them, so a preview deployment works
 * without an email provider. The log then contains verification codes and reset links — only the deployment's
 * owner should be able to read it, and this must never be used for a public launch.
 */
@Component
@ConditionalOnProperty(name = "meetnear.mail-mode", havingValue = "log")
class LogEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger("in.meetnear.mail");

    LogEmailSender() {
        log.warn("MAIL_MODE=log — emails are written to this log, not sent. Previews only.");
    }

    @Override
    public void send(String to, String subject, String textBody) {
        log.warn("[EMAIL — not sent] to={} subject=\"{}\"\n{}", to, subject, textBody);
    }
}
