package in.meetnear.common.config;

import in.meetnear.auth.AuthCookies;
import in.meetnear.common.error.ErrorCode;
import in.meetnear.common.error.Problems;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Collection;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.core.convert.converter.Converter;
import tools.jackson.databind.json.JsonMapper;
import java.util.Map;

@Configuration
@EnableMethodSecurity
class SecurityConfig {

    /** Endpoints that work without a session. Everything else under /api requires authentication. */
    private static final String[] PUBLIC_POST = {
        "/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/refresh", "/api/v1/auth/logout",
        "/api/v1/auth/password/forgot", "/api/v1/auth/password/reset",
    };
    private static final String[] PUBLIC_GET = {
        "/api/v1/cities", "/api/v1/categories", "/api/v1/interests", "/api/v1/users/*",
        "/api/v1/activities", "/api/v1/activities/*", "/api/v1/communities", "/api/v1/communities/*", "/api/v1/media/*",
        "/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html",
    };

    @Bean
    SecurityFilterChain api(HttpSecurity http, JsonMapper json, AppProperties props,
                            org.springframework.security.oauth2.jwt.JwtDecoder decoder) throws Exception {
        http
            // Stateless JWT; no server session.
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // CSRF: cookies are SameSite=Lax, the API accepts only JSON bodies, and OriginCheckFilter rejects
            // cookie-authenticated unsafe requests from unknown origins. A synchroniser token adds nothing here.
            .csrf(c -> c.disable())
            .cors(c -> c.disable()) // the web app calls the API same-origin through its proxy
            .httpBasic(b -> b.disable())
            .formLogin(f -> f.disable())
            .addFilterBefore(new OriginCheckFilter(props.allowedOrigins(), json), BasicAuthenticationFilter.class)
            .authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.POST, PUBLIC_POST).permitAll()
                .requestMatchers(HttpMethod.GET, PUBLIC_GET).permitAll()
                .requestMatchers("/api/v1/admin/**").hasAnyRole("ADMIN", "MODERATOR")
                .requestMatchers("/error").permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o
                .bearerTokenResolver(cookieOrHeaderResolver(decoder))
                .jwt(j -> j.jwtAuthenticationConverter(jwtAuthConverter()))
                .authenticationEntryPoint((req, res, e) -> writeProblem(res, json, ErrorCode.UNAUTHENTICATED))
                .accessDeniedHandler((req, res, e) -> writeProblem(res, json, ErrorCode.FORBIDDEN)))
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> writeProblem(res, json, ErrorCode.UNAUTHENTICATED))
                .accessDeniedHandler((req, res, ex) -> writeProblem(res, json, ErrorCode.FORBIDDEN)))
            .headers(h -> h.contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                .referrerPolicy(r -> r.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER)));
        return http.build();
    }

    /** Swagger UI needs scripts/styles, so it gets a looser CSP via its own chain. */
    @Bean
    @org.springframework.core.annotation.Order(0)
    SecurityFilterChain docs(HttpSecurity http) throws Exception {
        http.securityMatcher("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**")
            .authorizeHttpRequests(a -> a.anyRequest().permitAll())
            .csrf(c -> c.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
    }

    /** Web clients send the access token as an httpOnly cookie; mobile clients use the Authorization header. */
    static BearerTokenResolver cookieOrHeaderResolver(org.springframework.security.oauth2.jwt.JwtDecoder decoder) {
        DefaultBearerTokenResolver header = new DefaultBearerTokenResolver();
        java.util.Set<String> publicPost = java.util.Set.of(PUBLIC_POST);
        org.springframework.util.AntPathMatcher paths = new org.springframework.util.AntPathMatcher();
        return request -> {
            // An expired access cookie must not block refresh/login/register: ignore tokens on those endpoints.
            if ("POST".equals(request.getMethod()) && publicPost.contains(request.getRequestURI())) return null;
            String token = resolveRaw(header, request);
            if (token == null) return null;
            // Public pages work for everyone: on public GETs an invalid/expired token means "anonymous", not 401.
            boolean publicGet = "GET".equals(request.getMethod())
                    && java.util.Arrays.stream(PUBLIC_GET).anyMatch(p -> paths.match(p, request.getRequestURI()));
            if (publicGet) {
                try {
                    decoder.decode(token);
                } catch (org.springframework.security.oauth2.jwt.JwtException invalid) {
                    return null;
                }
            }
            return token;
        };
    }

    private static String resolveRaw(DefaultBearerTokenResolver header, HttpServletRequest request) {
        String fromHeader = header.resolve(request);
        if (fromHeader != null) return fromHeader;
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (AuthCookies.ACCESS.equals(c.getName()) && !c.getValue().isBlank()) return c.getValue();
        }
        return null;
    }

    static Converter<Jwt, AbstractAuthenticationToken> jwtAuthConverter() {
        return jwt -> {
            List<String> roles = jwt.getClaimAsStringList("roles");
            Collection<GrantedAuthority> authorities = roles == null ? List.of()
                    : roles.stream().map(r -> (GrantedAuthority) new SimpleGrantedAuthority("ROLE_" + r)).toList();
            return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
        };
    }

    static void writeProblem(HttpServletResponse res, JsonMapper json, ErrorCode code) throws IOException {
        ProblemDetail pd = Problems.of(code, code.defaultMessage());
        res.setStatus(code.status().value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("type", pd.getType().toString());
        body.put("title", pd.getTitle());
        body.put("status", pd.getStatus());
        body.put("detail", pd.getDetail());
        body.putAll(pd.getProperties());
        res.getWriter().write(json.writeValueAsString(body));
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        // Argon2id by default; the {id} prefix lets us migrate algorithms later without breaking stored hashes.
        Map<String, PasswordEncoder> encoders = Map.of("argon2", Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8());
        return new DelegatingPasswordEncoder("argon2", encoders);
    }
}
