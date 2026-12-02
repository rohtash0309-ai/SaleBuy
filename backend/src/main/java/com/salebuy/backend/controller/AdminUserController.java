
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.entity.DeliveryPartner;
import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.repository.DeliveryPartnerRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;
    private final DeliveryPartnerRepository deliveryPartnerRepository;

    public AdminUserController(
            UserRepository userRepository,
            DeliveryPartnerRepository deliveryPartnerRepository) {

        this.userRepository = userRepository;
        this.deliveryPartnerRepository = deliveryPartnerRepository;
    }

    // CONVERT USER TO SAFE RESPONSE
    private UserResponse convertToResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().name()
        );
    }

    // GET ALL USERS OR SEARCH USERS
    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers(
            @RequestParam(required = false) String q) {

        List<User> users;

        if (q == null || q.isBlank()) {
            users = userRepository.findAll();
        } else {
            users = userRepository
                    .findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                            q.trim(), q.trim()
                    );
        }

        List<UserResponse> response = users.stream()
                .map(this::convertToResponse)
                .toList();

        return ResponseEntity.ok(response);
    }

    // GET USER BY ID
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable Long id) {

        return userRepository.findById(id)
                .map(user -> ResponseEntity.ok(
                        convertToResponse(user)
                ))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // DELETE USER
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteUser(
            @PathVariable Long id,
            Authentication authentication) {

        User loggedInUser = (User) authentication.getPrincipal();

        if (loggedInUser.getId().equals(id)) {
            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "You cannot delete your own admin account")
            );
        }

        if (!userRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        userRepository.deleteById(id);

        return ResponseEntity.ok(
                Map.of("message", "User deleted successfully")
        );
    }

    // CHANGE USER ROLE
    @PutMapping("/{id}/role")
    public ResponseEntity<?> updateUserRole(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        User loggedInUser = (User) authentication.getPrincipal();

        if (loggedInUser.getId().equals(id)) {
            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "You cannot change your own admin role")
            );
        }

        String roleName = request.get("role");

        if (roleName == null || roleName.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Role is required")
            );
        }

        Role role;

        try {
            role = Role.valueOf(roleName.trim().toUpperCase());
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Invalid role")
            );
        }

        return userRepository.findById(id)
                .map(user -> {
                    user.setRole(role);

                    User updatedUser = userRepository.save(user);

                    return ResponseEntity.ok(
                            convertToResponse(updatedUser)
                    );
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // GET DELIVERY PARTNERS WAITING FOR VERIFICATION
    @GetMapping("/delivery-partners/pending")
    public ResponseEntity<List<Map<String, Object>>> getPendingPartners() {

        List<Map<String, Object>> partners =
                deliveryPartnerRepository.findAll()
                        .stream()
                        .filter(partner ->
                                !partner.isVerified()
                                && partner.getUser() != null
                                && partner.getUser().getRole()
                                        == Role.DELIVERY_PARTNER
                                && partner.getUser().isActive()
                        )
                        .map(partner -> Map.<String, Object>of(
                                "partnerId", partner.getId(),
                                "userId", partner.getUser().getId(),
                                "name", partner.getUser().getName(),
                                "email", partner.getUser().getEmail(),
                                "phone", partner.getUser().getPhone() == null
                                        ? "" : partner.getUser().getPhone(),
                                "vehicleNumber",
                                        partner.getVehicleNumber() == null
                                                ? "" : partner.getVehicleNumber(),
                                "vehicleType",
                                        partner.getVehicleType() == null
                                                ? "" : partner.getVehicleType(),
                                "verified", partner.isVerified()
                        ))
                        .toList();

        return ResponseEntity.ok(partners);
    }

    // APPROVE DELIVERY PARTNER
    @PutMapping("/delivery-partners/{partnerId}/approve")
    public ResponseEntity<Map<String, String>> approvePartner(
            @PathVariable Long partnerId) {

        return deliveryPartnerRepository.findById(partnerId)
                .map(partner -> {

                    if (partner.getUser() == null
                            || partner.getUser().getRole()
                                    != Role.DELIVERY_PARTNER
                            || !partner.getUser().isActive()) {

                        return ResponseEntity.badRequest().body(
                                Map.of("message",
                                        "Invalid or inactive delivery partner account.")
                        );
                    }

                    partner.setVerified(true);
                    partner.setAvailable(false);

                    deliveryPartnerRepository.save(partner);

                    return ResponseEntity.ok(
                            Map.of("message",
                                    "Delivery partner approved successfully.")
                    );
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // REJECT DELIVERY PARTNER
    @PutMapping("/delivery-partners/{partnerId}/reject")
    public ResponseEntity<Map<String, String>> rejectPartner(
            @PathVariable Long partnerId) {

        return deliveryPartnerRepository.findById(partnerId)
                .map(partner -> {

                    if (partner.getUser() == null
                            || partner.getUser().getRole()
                                    != Role.DELIVERY_PARTNER) {

                        return ResponseEntity.badRequest().body(
                                Map.of("message",
                                        "Invalid delivery partner account.")
                        );
                    }

                    partner.setVerified(false);
                    partner.setAvailable(false);

                    deliveryPartnerRepository.save(partner);

                    return ResponseEntity.ok(
                            Map.of("message",
                                    "Delivery partner application rejected.")
                    );
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
