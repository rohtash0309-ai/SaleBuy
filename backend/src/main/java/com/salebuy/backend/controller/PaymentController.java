
package com.salebuy.backend.controller;

import com.salebuy.backend.dto.CheckoutRequest;
import com.salebuy.backend.service.PaymentService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@CrossOrigin(origins = "http://localhost:3000")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // CREATE PAYMENT
    @PostMapping("/create/{userId}")
    public ResponseEntity<?> createPayment(
            @PathVariable Long userId,
            @RequestBody CheckoutRequest request,
            Authentication authentication) {

        validateCustomer(userId, authentication);

        if ("CASHFREE".equalsIgnoreCase(request.getPaymentMethod())) {
            return ResponseEntity.ok(
                    paymentService.createCashfreePayment(userId, request));
        }

        if ("COD".equalsIgnoreCase(request.getPaymentMethod())) {
            return ResponseEntity.ok(
                    paymentService.createCodPayment(userId, request));
        }

        return ResponseEntity.badRequest()
                .body(Map.of("message", "Invalid payment method."));
    }

    // VERIFY CASHFREE PAYMENT
    @PostMapping("/verify/{paymentId}/{userId}")
    public ResponseEntity<?> verifyPayment(
            @PathVariable Long paymentId,
            @PathVariable Long userId,
            Authentication authentication) {

        validateCustomer(userId, authentication);

        return ResponseEntity.ok(
                paymentService.verifyCashfreePayment(paymentId, userId));
    }

    // CHECK CUSTOMER AUTHENTICATION
  private void validateCustomer(
        Long userId,
        Authentication authentication) {

    if (authentication == null
            || !authentication.isAuthenticated()
            || !(authentication.getPrincipal() instanceof
            com.salebuy.backend.entity.User)) {

        throw new RuntimeException("Please login first.");
    }

    com.salebuy.backend.entity.User loggedInUser =
            (com.salebuy.backend.entity.User)
                    authentication.getPrincipal();

    if (!loggedInUser.getId().equals(userId)) {
        throw new RuntimeException("You are not authorized.");
    }

    if (!loggedInUser.isActive()
            || loggedInUser.getRole()
            != com.salebuy.backend.entity.Role.CUSTOMER) {

        throw new RuntimeException("Invalid customer account.");
    }
}
}
