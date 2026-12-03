package in.meetnear.common.notify;

public interface EmailSender {
    void send(String to, String subject, String textBody);
}
