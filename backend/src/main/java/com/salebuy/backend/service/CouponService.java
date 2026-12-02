package com.salebuy.backend.service;

import com.salebuy.backend.entity.Coupon;
import com.salebuy.backend.repository.CouponRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class CouponService {

    private final CouponRepository couponRepository;

    public CouponService(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }

    public Coupon createCoupon(Coupon coupon) {

        String code = coupon.getCode().trim().toUpperCase();

        if (couponRepository.existsByCodeIgnoreCase(code)) {
            throw new RuntimeException("Coupon code already exists.");
        }

        if (!"PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())
                && !"FIXED".equalsIgnoreCase(coupon.getDiscountType())) {
            throw new RuntimeException("Discount type must be PERCENTAGE or FIXED.");
        }

        if (coupon.getDiscountValue() <= 0) {
            throw new RuntimeException("Discount value must be greater than zero.");
        }

        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())
                && coupon.getDiscountValue() > 100) {
            throw new RuntimeException("Percentage discount cannot exceed 100.");
        }

        if (coupon.getMinimumOrderAmount() < 0) {
            throw new RuntimeException("Minimum order amount cannot be negative.");
        }

        coupon.setCode(code);
        coupon.setDiscountType(coupon.getDiscountType().toUpperCase());

        return couponRepository.save(coupon);
    }

    public double calculateDiscount(Coupon coupon, double originalAmount) {

        if (originalAmount < coupon.getMinimumOrderAmount()) {
            throw new RuntimeException("Minimum order amount not reached.");
        }

        double discount;

        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = originalAmount * coupon.getDiscountValue() / 100;
        } else {
            discount = coupon.getDiscountValue();
        }

        return Math.min(discount, originalAmount);
    }

    public Coupon validateCoupon(String code, double originalAmount) {

        Coupon coupon = couponRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new RuntimeException("Invalid coupon code."));

        if (!coupon.isActive()) {
            throw new RuntimeException("This coupon is inactive.");
        }

        if (coupon.getExpiryDate() != null
                && coupon.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("This coupon has expired.");
        }

        calculateDiscount(coupon, originalAmount);

        return coupon;
    }
}