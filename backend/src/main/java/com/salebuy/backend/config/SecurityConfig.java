
package com.salebuy.backend.config;

import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.security.JwtAuthenticationFilter;
import com.salebuy.backend.security.JwtService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {

        return new JwtAuthenticationFilter(jwtService, userRepository);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter)
            throws Exception {

        http
            .cors(cors -> {})
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Admin APIs
                .requestMatchers("/api/admin/**")
                .hasRole("ADMIN")

                // Seller APIs - POST
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/products/shop/**",
                    "/api/products/upload-image",
                    "/api/products/*/upload-image",
                    "/api/shops"
                ).hasRole("SELLER")

                // Seller APIs - PUT
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/products/**",
                    "/api/shops/**"
                ).hasRole("SELLER")

                // Seller APIs - DELETE
                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/products/**"
                ).hasRole("SELLER")

                // Delivery partner profile APIs
                .requestMatchers("/api/delivery-partners/**")
                .hasRole("DELIVERY_PARTNER")

                // Seller can request pickup OTP
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/deliveries/seller/*/pickup-otp"
                ).hasRole("SELLER")

                // Customer can request delivery OTP
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/deliveries/customer/*/delivery-otp"
                ).hasRole("CUSTOMER")

                // Customer and admin delivery tracking
                .requestMatchers(
                    "/api/deliveries/*/tracking"
                ).hasAnyRole("CUSTOMER", "ADMIN")

                // Other delivery APIs belong to delivery partners
                .requestMatchers("/api/deliveries/**")
                .hasRole("DELIVERY_PARTNER")

                // Other APIs remain unchanged for now
                .anyRequest().permitAll()
            )

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

  
@Bean
public CorsConfigurationSource corsConfigurationSource() {

    CorsConfiguration configuration = new CorsConfiguration();

    configuration.setAllowedOrigins(
        List.of(
            "http://localhost:3000",
            "https://salebuy-frontend.onrender.com"
        )
    );

    configuration.setAllowedMethods(
        List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
    );

    configuration.setAllowedHeaders(List.of("*"));

    configuration.setAllowCredentials(true);

    configuration.setMaxAge(3600L);

    UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

    source.registerCorsConfiguration("/**", configuration);

    return source;
}


    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
