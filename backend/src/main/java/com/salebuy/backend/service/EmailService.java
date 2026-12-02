
package com.salebuy.backend.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    // ORDER STATUS EMAIL
    public void sendOrderStatusEmail(
            String toEmail,
            String customerName,
            Long orderId,
            String status) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("SaleBuy - Order Update");

        message.setText(
            "Hello " + customerName + ",\n\n" +
            "Your order #" + orderId +
            " status has been updated to: " + status +
            ".\n\nThank you for shopping with SaleBuy!"
        );

        mailSender.send(message);
    }

    // PASSWORD RESET OTP EMAIL
    public void sendPasswordResetOtp(
            String toEmail,
            String customerName,
            String otp) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("SaleBuy - Password Reset OTP");

        message.setText(
            "Hello " + customerName + ",\n\n" +
            "Your SaleBuy password reset OTP is: " + otp +
            "\n\nThis OTP is valid for 5 minutes." +
            "\n\nIf you did not request this, please ignore this email." +
            "\n\nThank you,\nSaleBuy Team"
        );

        mailSender.send(message);
    }
}
