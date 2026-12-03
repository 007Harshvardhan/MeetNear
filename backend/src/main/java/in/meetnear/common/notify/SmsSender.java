package in.meetnear.common.notify;

public interface SmsSender {
    void send(String phoneE164, String message);
}
