package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Coupon;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.repository.CartRepository;
import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.service.CouponService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponService couponService;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public CouponController(
            CouponService couponService,
            CartRepository cartRepository,
            UserRepository userRepository) {

        this.couponService = couponService;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    @PostMapping("/create")
    public ResponseEntity<?> createCoupon(@RequestBody Coupon coupon) {
        try {
            return ResponseEntity.ok(couponService.createCoupon(coupon));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/validate")
    public ResponseEntity<?> validateCoupon(
            @RequestParam Long userId,
            @RequestParam String code) {

        try {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found."));

            double originalAmount = cartRepository.findByUser(user)
                    .stream()
                    .mapToDouble(item ->
                            item.getProduct().getPrice() * item.getQuantity())
                    .sum();

            Coupon coupon = couponService.validateCoupon(code, originalAmount);

            double discount = couponService.calculateDiscount(
                    coupon, originalAmount);

            return ResponseEntity.ok(Map.of(
                    "couponCode", coupon.getCode(),
                    "originalAmount", originalAmount,
                    "discountAmount", discount,
                    "finalAmount", originalAmount - discount,
                    "message", "Coupon applied successfully."
            ));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}