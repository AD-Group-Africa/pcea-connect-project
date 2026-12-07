package ke.pcea.connect.config
import ke.pcea.connect.shared.security.JwtAuthFilter
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter
import org.springframework.web.cors.CorsConfiguration
import org.springframework.web.cors.CorsConfigurationSource
import org.springframework.web.cors.UrlBasedCorsConfigurationSource

@Configuration
@EnableMethodSecurity
class SecurityConfig(
    private val jwtAuthFilter: JwtAuthFilter,
    @Value("\${mpesa.callback-secret}") private val mpesaCallbackSecret: String,
    // Only the local H2 profile enables the console; production (PostgreSQL) leaves it
    // false, so /h2-console/** stays protected and frameOptions stay on.
    @Value("\${spring.h2.console.enabled:false}") private val h2ConsoleEnabled: Boolean
) {

    @Bean
    fun securityFilterChain(
        http: HttpSecurity,
        // Resolved from corsConfigurationSource() below (which reads APP_CORS_ALLOWED_ORIGINS).
        corsConfigurationSource: CorsConfigurationSource,
    ): SecurityFilterChain {
        http
            .cors { it.configurationSource(corsConfigurationSource) }
            .csrf { it.disable() }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests {
                it.requestMatchers("/api/auth/**", "/api/locator/**", "/api/health").permitAll()
                if (h2ConsoleEnabled) it.requestMatchers("/h2-console/**").permitAll()
                // M-Pesa's servers call this webhook with no JWT, so it must stay public — but the
                // secret path segment (validated in MpesaCallbackController) is what stops anyone
                // else from POSTing fake payment confirmations to it.
                it.requestMatchers("/api/giving/mpesa-callback/*").permitAll()
                it.anyRequest().authenticated()
            }
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter::class.java)
            .headers {
                if (h2ConsoleEnabled) it.frameOptions { fo -> fo.disable() }  // H2 console needs frames
                else it.frameOptions { fo -> fo.sameOrigin() }                // hardened default
            }
        return http.build()
    }

    @Bean
    fun corsConfigurationSource(
        // Optional, comma-separated list of extra allowed origins (e.g.
        // APP_CORS_ALLOWED_ORIGINS=https://pcea-connect.com) for cross-origin API
        // use. Same-origin production deployments behind nginx leave it unset.
        @Value("\${app.cors.allowed-origins:}") extraOrigins: String,
    ): CorsConfigurationSource {
        val configuration = CorsConfiguration()
        // Dev + demo: allow the frontend from any localhost port (the Next dev server
        // picks a free port like 3000/3001/53344). Production overrides this with a
        // locked-down explicit list of allowed origins.
        configuration.allowedOriginPatterns = buildList {
            add("http://localhost:*"); add("http://127.0.0.1:*")
            add("http://192.168.1.23:*"); add("http://192.168.1.22:*")
            extraOrigins.split(",").map { it.trim() }.filter { it.isNotEmpty() }.forEach { add(it) }
        }
        configuration.allowedMethods = listOf("*")
        configuration.allowedHeaders = listOf("*")
        configuration.allowCredentials = true
        val source = UrlBasedCorsConfigurationSource()
        source.registerCorsConfiguration("/**", configuration)
        return source
    }

    @Bean fun passwordEncoder(): PasswordEncoder = BCryptPasswordEncoder()
}
