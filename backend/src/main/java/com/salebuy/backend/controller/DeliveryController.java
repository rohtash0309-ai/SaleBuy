
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.service.DeliveryOrderService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/deliveries")
@CrossOrigin(origins = "*")
public class DeliveryController {

    private final DeliveryOrderService deliveryOrderService;

    public DeliveryController(DeliveryOrderService deliveryOrderService) {
        this.deliveryOrderService = deliveryOrderService;
    }

    // Get nearby available delivery orders
    @GetMapping("/available")
    public ResponseEntity<List<Map<String, Object>>> getAvailableOrders(
            @AuthenticationPrincipal User user,
            @RequestParam double latitude,
            @RequestParam double longitude) {

        List<Map<String, Object>> orders =
                deliveryOrderService.getNearbyOrders(
                        user.getId(), latitude, longitude);

        return ResponseEntity.ok(orders);
    }

    // Accept a delivery order
    @PostMapping("/{orderId}/accept")
    public ResponseEntity<Map<String, Object>> acceptOrder(
            @AuthenticationPrincipal User user,
            @PathVariable Long orderId) {

        Map<String, Object> response =
                deliveryOrderService.acceptOrder(user.getId(), orderId);

        return ResponseEntity.ok(response);
    }

    // Verify pickup OTP - Delivery Partner
    @PostMapping("/{orderId}/pickup")
    public ResponseEntity<Map<String, Object>> verifyPickupOtp(
            @AuthenticationPrincipal User user,
            @PathVariable Long orderId,
            @RequestBody Map<String, String> request) {

        String otp = request.get("otp");

        Map<String, Object> response =
                deliveryOrderService.verifyPickupOtp(
                        user.getId(), orderId, otp);

        return ResponseEntity.ok(response);
    }

    // Verify delivery OTP - Delivery Partner
    @PostMapping("/{orderId}/complete")
    public ResponseEntity<Map<String, Object>> verifyDeliveryOtp(
            @AuthenticationPrincipal User user,
            @PathVariable Long orderId,
            @RequestBody Map<String, String> request) {

        String otp = request.get("otp");

        Map<String, Object> response =
                deliveryOrderService.verifyDeliveryOtp(
                        user.getId(), orderId, otp);

        return ResponseEntity.ok(response);
    }


@PostMapping("/{orderId}/confirm-cash")
public ResponseEntity<?> confirmCashCollection(
        @PathVariable Long orderId,
        @AuthenticationPrincipal User user) {

    if (user == null) {
        return ResponseEntity.status(401).body(
                Map.of("message", "Please login first.")
        );
    }

    if (user.getRole() != Role.DELIVERY_PARTNER
            || !user.isActive()) {
        return ResponseEntity.status(403).body(
                Map.of("message",
                        "Only active delivery partners can confirm cash collection.")
        );
    }

    try {
        return ResponseEntity.ok(
                deliveryOrderService.confirmCodCashCollected(
                        user.getId(), orderId)
        );
    } catch (RuntimeException e) {
        return ResponseEntity.badRequest().body(
                Map.of("message", e.getMessage())
        );
    }
}


    // Get orders assigned to delivery partner
    @GetMapping("/my-orders")
    public ResponseEntity<List<Map<String, Object>>> getMyDeliveryOrders(
            @AuthenticationPrincipal User user) {

        List<Map<String, Object>> orders =
                deliveryOrderService.getMyDeliveryOrders(user.getId());

        return ResponseEntity.ok(orders);
    }

    // Update delivery partner GPS location
    @PutMapping("/location")
    public ResponseEntity<Map<String, Object>> updateLocation(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Double> request) {

        double latitude = request.get("latitude");
        double longitude = request.get("longitude");

        Map<String, Object> response =
                deliveryOrderService.updatePartnerLocation(
                        user.getId(), latitude, longitude);

        return ResponseEntity.ok(response);
    }

    // Customer tracks delivery partner
    @GetMapping("/{orderId}/tracking")
    public ResponseEntity<Map<String, Object>> getCustomerTracking(
            @AuthenticationPrincipal User user,
            @PathVariable Long orderId) {

        Map<String, Object> response =
                deliveryOrderService.getCustomerTracking(
                        user.getId(), orderId);

        return ResponseEntity.ok(response);
    }

    // Seller retrieves pickup OTP for their own shop order
    @GetMapping("/seller/{orderId}/pickup-otp")
    public ResponseEntity<?> getSellerPickupOtp(
            @AuthenticationPrincipal User user,
            @PathVariable Long orderId) {

        if (user == null || user.getRole() != Role.SELLER
                || !user.isActive()) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active sellers can view pickup OTP.")
            );
        }

        Map<String, Object> response =
                deliveryOrderService.getPickupOtpForSeller(
                        user.getId(), orderId);

        return ResponseEntity.ok(response);
    }

    // Customer retrieves delivery OTP for their own order
    @GetMapping("/customer/{orderId}/delivery-otp")
    public ResponseEntity<?> getCustomerDeliveryOtp(
            @AuthenticationPrincipal User user,
            @PathVariable Long orderId) {

        if (user == null || user.getRole() != Role.CUSTOMER
                || !user.isActive()) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active customers can view delivery OTP.")
            );
        }

        Map<String, Object> response =
                deliveryOrderService.getDeliveryOtpForCustomer(
                        user.getId(), orderId);

        return ResponseEntity.ok(response);
    }
}
