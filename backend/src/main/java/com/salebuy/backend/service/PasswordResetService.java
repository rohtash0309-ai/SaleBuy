
package com.salebuy.backend.service;

import com.salebuy.backend.entity.PasswordResetOtp;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.repository.PasswordResetOtpRepository;
import com.salebuy.backend.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom secureRandom = new SecureRandom();

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetOtpRepository otpRepository,
            EmailService emailService,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
    }

    // SEND OTP
    @Transactional
    public void sendOtp(String email) {

        String normalizedEmail = email.trim().toLowerCase();

        Optional<User> userOptional =
                userRepository.findByEmail(normalizedEmail);

        if (userOptional.isEmpty()) {
            // Do not reveal whether an account exists.
            return;
        }

        User user = userOptional.get();

        // Generate a secure 6-digit OTP
        String otp = String.format(
                "%06d",
                secureRandom.nextInt(1000000)
        );

        // Remove previous OTP
        otpRepository.deleteByEmail(normalizedEmail);

        PasswordResetOtp resetOtp = new PasswordResetOtp();

        resetOtp.setEmail(normalizedEmail);
        resetOtp.setOtpHash(passwordEncoder.encode(otp));
        resetOtp.setExpiryTime(LocalDateTime.now().plusMinutes(5));

        otpRepository.save(resetOtp);

        // Send OTP through Gmail
        emailService.sendPasswordResetOtp(
                normalizedEmail,
                user.getName(),
                otp
        );
    }

    // VERIFY OTP AND RESET PASSWORD
    @Transactional
    public boolean resetPassword(
            String email,
            String otp,
            String newPassword) {

        String normalizedEmail = email.trim().toLowerCase();

        if (otp == null || newPassword == null ||
                newPassword.length() < 8) {
            return false;
        }

        Optional<PasswordResetOtp> otpOptional =
                otpRepository.findByEmail(normalizedEmail);

        if (otpOptional.isEmpty()) {
            return false;
        }

        PasswordResetOtp resetOtp = otpOptional.get();

        // Check expiry
        if (resetOtp.getExpiryTime().isBefore(LocalDateTime.now())) {
            otpRepository.delete(resetOtp);
            return false;
        }

        // Verify OTP
        if (!passwordEncoder.matches(otp, resetOtp.getOtpHash())) {
            return false;
        }

        Optional<User> userOptional =
                userRepository.findByEmail(normalizedEmail);

        if (userOptional.isEmpty()) {
            return false;
        }

        User user = userOptional.get();

        // Save new encrypted password
        user.setPassword(passwordEncoder.encode(newPassword));

        userRepository.save(user);

        // OTP can only be used once
        otpRepository.delete(resetOtp);

        return true;
    }
}
