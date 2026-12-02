
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.User;
import com.salebuy.backend.service.UserService;
import com.salebuy.backend.service.PasswordResetService;
import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.security.JwtService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final PasswordResetService passwordResetService;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public UserController(
            UserService userService,
            PasswordResetService passwordResetService,
            UserRepository userRepository,
            JwtService jwtService) {

        this.userService = userService;
        this.passwordResetService = passwordResetService;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    // REGISTER
    @PostMapping
    public ResponseEntity<UserResponse> createUser(
            @RequestBody User user) {

        if (user.getEmail() == null ||
                user.getEmail().isBlank() ||
                user.getPassword() == null ||
                user.getPassword().isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        if (userService.emailExists(user.getEmail())) {
            return ResponseEntity.badRequest().build();
        }

        User savedUser = userService.createUser(user);

        UserResponse response = new UserResponse(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getPhone(),
                savedUser.getRole().name()
        );

        return ResponseEntity.ok(response);
    }



    // REGISTER DELIVERY PARTNER
    @PostMapping("/delivery-register")
    public ResponseEntity<Map<String, Object>> registerDeliveryPartner(
            @RequestBody User user) {

        if (user.getName() == null || user.getName().isBlank()
                || user.getEmail() == null || user.getEmail().isBlank()
                || user.getPassword() == null || user.getPassword().length() < 8
                || user.getPhone() == null || user.getPhone().isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Please provide valid name, email, password and phone.")
            );
        }

        if (userService.emailExists(user.getEmail().trim())) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Email already registered.")
            );
        }

        User savedUser = userService.createDeliveryPartnerUser(user);

        return ResponseEntity.ok(
                Map.of(
                        "message", "Delivery partner account created. Admin verification is pending.",
                        "userId", savedUser.getId(),
                        "name", savedUser.getName(),
                        "email", savedUser.getEmail(),
                        "role", savedUser.getRole().name()
                )
        );
    }

    
    // LOGIN WITH JWT
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest request) {

        if (request.getEmail() == null ||
                request.getEmail().isBlank() ||
                request.getPassword() == null ||
                request.getPassword().isBlank()) {

            return ResponseEntity.status(401).build();
        }

        return userService.login(
                request.getEmail().trim(),
                request.getPassword()
        ).map(user -> {

            String token = jwtService.generateToken(
                    user.getEmail(),
                    user.getRole().name()
            );

            LoginResponse response = new LoginResponse(
                    token,
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPhone(),
                    user.getRole().name()
            );

            return ResponseEntity.ok(response);

        }).orElseGet(() ->
                ResponseEntity.status(401).build()
        );
    }

    // GET USER BY ID
    @GetMapping("/{userId}")
    public ResponseEntity<UserResponse> getUser(
            @PathVariable Long userId) {

        return userService.getUserById(userId)
                .map(user -> {

                    UserResponse response = new UserResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail(),
                            user.getPhone(),
                            user.getRole().name()
                    );

                    return ResponseEntity.ok(response);

                })
                .orElseGet(() ->
                        ResponseEntity.notFound().build()
                );
    }

    // GET TOTAL USERS COUNT
    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> getTotalUsers() {

        long totalUsers = userRepository.count();

        return ResponseEntity.ok(
                Map.of("totalUsers", totalUsers)
        );
    }

    // FORGOT PASSWORD
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @RequestBody Map<String, String> request) {

        String email = request.get("email");

        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Email is required")
            );
        }

        passwordResetService.sendOtp(email);

        return ResponseEntity.ok(
                Map.of("message",
                        "If this email is registered, an OTP has been sent.")
        );
    }

    // RESET PASSWORD
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @RequestBody Map<String, String> request) {

        String email = request.get("email");
        String otp = request.get("otp");
        String newPassword = request.get("newPassword");

        if (email == null || email.isBlank() ||
                otp == null || otp.isBlank() ||
                newPassword == null || newPassword.length() < 8) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Valid email, OTP and password of at least 8 characters are required")
            );
        }

        boolean success = passwordResetService.resetPassword(
                email, otp, newPassword
        );

        if (!success) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Invalid or expired OTP")
            );
        }

        return ResponseEntity.ok(
                Map.of("message", "Password reset successfully")
        );
    }
}
