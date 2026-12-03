package in.meetnear.common.config;

import in.meetnear.common.error.ErrorCode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Set;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/**
 * CSRF defence in depth: rejects state-changing browser requests whose Origin header is present and
 * not one of ours. Requests without Origin (server-to-server, mobile apps) are unaffected.
 */
class OriginCheckFilter extends OncePerRequestFilter {

    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS", "TRACE");
    private final Set<String> allowed;
    private final JsonMapper json;

    OriginCheckFilter(List<String> allowedOrigins, JsonMapper json) {
        this.allowed = Set.copyOf(allowedOrigins == null ? List.of() : allowedOrigins);
        this.json = json;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        String origin = req.getHeader("Origin");
        if (!SAFE.contains(req.getMethod()) && origin != null && !allowed.contains(origin)) {
            SecurityConfig.writeProblem(res, json, ErrorCode.BAD_ORIGIN);
            return;
        }
        chain.doFilter(req, res);
    }
}
