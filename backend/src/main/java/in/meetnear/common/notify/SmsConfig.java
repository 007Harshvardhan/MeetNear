package in.meetnear.common.notify;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Development SMS sender: writes the message to the backend log instead of sending it.
 * A real provider (MSG91, Twilio…) is plugged in by defining another SmsSender bean.
 */
@Configuration
class SmsConfig {

    @Bean
    @ConditionalOnMissingBean(SmsSender.class)
    SmsSender loggingSmsSender() {
        Logger log = LoggerFactory.getLogger("in.meetnear.sms");
        return (phone, message) -> log.warn("[DEV SMS — not actually sent] to {}: {}", mask(phone), message);
    }

    static String mask(String phone) {
        return phone.length() <= 4 ? "****" : "*".repeat(phone.length() - 4) + phone.substring(phone.length() - 4);
    }
}
