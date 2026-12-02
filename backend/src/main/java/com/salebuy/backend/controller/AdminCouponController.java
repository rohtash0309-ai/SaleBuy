
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Coupon;
import com.salebuy.backend.repository.CouponRepository;
import com.salebuy.backend.service.CouponService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/coupons")
public class AdminCouponController {

    private final CouponRepository couponRepository;
    private final CouponService couponService;

    public AdminCouponController(
            CouponRepository couponRepository,
            CouponService couponService) {

        this.couponRepository = couponRepository;
        this.couponService = couponService;
    }

    // GET ALL COUPONS
    @GetMapping
    public ResponseEntity<List<Coupon>> getAllCoupons() {
        return ResponseEntity.ok(couponRepository.findAll());
    }

    // CREATE COUPON
    @PostMapping("/create")
    public ResponseEntity<?> createCoupon(@RequestBody Coupon coupon) {
        try {
            return ResponseEntity.ok(couponService.createCoupon(coupon));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }

    // ACTIVATE OR DEACTIVATE COUPON
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateCouponStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request) {

        try {
            Coupon coupon = couponRepository.findById(id)
                    .orElseThrow(() ->
                            new RuntimeException("Coupon not found.")
                    );

            Boolean active = request.get("active");

            if (active == null) {
                return ResponseEntity.badRequest().body(
                        Map.of("message", "Active status is required.")
                );
            }

            coupon.setActive(active);

            return ResponseEntity.ok(
                    couponRepository.save(coupon)
            );

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }

    // DELETE COUPON
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCoupon(@PathVariable Long id) {

        if (!couponRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        couponRepository.deleteById(id);

        return ResponseEntity.ok(
                Map.of("message", "Coupon deleted successfully.")
        );
    }
}
