package in.meetnear.common.web;

import jakarta.servlet.http.HttpServletRequest;

public final class ClientIp {

    private ClientIp() {}

    /** With server.forward-headers-strategy=framework, getRemoteAddr() already honours X-Forwarded-For from trusted proxies. */
    public static String of(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
