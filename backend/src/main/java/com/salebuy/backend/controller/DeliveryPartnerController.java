
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.DeliveryPartner;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.service.DeliveryPartnerService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/delivery-partners")
public class DeliveryPartnerController {

    private final DeliveryPartnerService deliveryPartnerService;

    public DeliveryPartnerController(
            DeliveryPartnerService deliveryPartnerService) {

        this.deliveryPartnerService = deliveryPartnerService;
    }

    // CREATE DELIVERY PARTNER PROFILE
    @PostMapping("/profile")
    public ResponseEntity<Map<String, Object>> createProfile(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, String> request) {

        String vehicleNumber = request.get("vehicleNumber");
        String vehicleType = request.get("vehicleType");

        DeliveryPartner partner =
                deliveryPartnerService.registerPartner(
                        user.getId(),
                        vehicleNumber,
                        vehicleType
                );

        return ResponseEntity.ok(
                Map.of(
                        "message", "Profile created. Waiting for admin verification.",
                        "partnerId", partner.getId(),
                        "vehicleNumber", partner.getVehicleNumber(),
                        "vehicleType", partner.getVehicleType(),
                        "available", partner.isAvailable(),
                        "verified", partner.isVerified()
                )
        );
    }

    // CHANGE ONLINE / OFFLINE STATUS
    @PutMapping("/availability")
    public ResponseEntity<Map<String, Object>> updateAvailability(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Boolean> request) {

        Boolean available = request.get("available");

        if (available == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Availability is required.")
            );
        }

        DeliveryPartner partner =
                deliveryPartnerService.updateAvailability(
                        user.getId(),
                        available
                );

        return ResponseEntity.ok(
                Map.of(
                        "message", available
                                ? "You are now online."
                                : "You are now offline.",
                        "available", partner.isAvailable(),
                        "verified", partner.isVerified()
                )
        );
    }
}
