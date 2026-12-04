package com.example.petfinderbackend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import com.example.petfinderbackend.service.UsuarioDetailsService;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            UsuarioDetailsService usuarioService,
            PasswordEncoder encoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(usuarioService);

        provider.setPasswordEncoder(encoder);

        return new ProviderManager(provider);
    }

    @Bean
    public CsrfTokenRequestAttributeHandler csrfTokenRequestHandler() {

        CsrfTokenRequestAttributeHandler handler =
                new CsrfTokenRequestAttributeHandler();

        handler.setCsrfRequestAttributeName(null);

        return handler;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
                .csrf(csrf -> csrf
                        .csrfTokenRepository(
                                CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(csrfTokenRequestHandler())
                        .ignoringRequestMatchers(request -> {
                            String header = request.getHeader("Authorization");
                            return header != null && header.startsWith("Bearer ");
                        }, request ->
                                "/api/auth/login".equals(request.getRequestURI()))
                )

                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(
                                "/login", "/api/auth/**", "/error",
                                "/css/**", "/js/**", "/img/**",
                                "/images/**", "/favicon.ico"
                        ).permitAll()

                        .requestMatchers(
                                "/admin/**", "/CRUD.html"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.PUT, "/mascotas/**"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.DELETE, "/mascotas/**"
                        ).hasRole("ADMIN")

                        .requestMatchers("/mascotas", "/mascotas/**")
                        .hasAnyRole("ADMIN", "USER")

                        .anyRequest().authenticated()
                )

                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, error) -> {

                            String ruta = request.getRequestURI();

                            if (ruta.startsWith("/api/")
                                    || ruta.startsWith("/mascotas")) {

                                response.setStatus(401);

                            } else {

                                response.sendRedirect("/login");
                            }
                        })
                )

                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .deleteCookies("JWT")
                        .logoutSuccessUrl("/login")
                        .permitAll()
                )

                .addFilterBefore(jwtFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}