
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.repository.ShopRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/sellers")
public class AdminSellerController {

    private final UserRepository userRepository;
    private final ShopRepository shopRepository;

    public AdminSellerController(
            UserRepository userRepository,
            ShopRepository shopRepository) {

        this.userRepository = userRepository;
        this.shopRepository = shopRepository;
    }

    // GET ALL SELLERS
    @GetMapping
    public ResponseEntity<List<User>> getAllSellers() {
        List<User> sellers = userRepository.findByRole(Role.SELLER);
        return ResponseEntity.ok(sellers);
    }

    // GET ACTIVE SELLERS
    @GetMapping("/active")
    public ResponseEntity<List<User>> getActiveSellers() {
        List<User> sellers =
                userRepository.findByRoleAndActive(Role.SELLER, true);

        return ResponseEntity.ok(sellers);
    }

    // GET SELLER BY ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getSellerById(@PathVariable Long id) {
        return userRepository.findById(id)
                .filter(user -> user.getRole() == Role.SELLER)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity.notFound().build());
    }

    // ACTIVATE OR DEACTIVATE SELLER AND SHOP
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateSellerStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request) {

        return userRepository.findById(id)
                .filter(user -> user.getRole() == Role.SELLER)
                .<ResponseEntity<?>>map(user -> {

                    Boolean active = request.get("active");

                    if (active == null) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message",
                                        "Active status is required"));
                    }

                    // Update seller status
                    user.setActive(active);
                    userRepository.save(user);

                    // Update seller's shop status
                    shopRepository.findBySeller(user)
                            .ifPresent(shop -> {
                                shop.setActive(active);
                                shopRepository.save(shop);
                            });

                    return ResponseEntity.ok(Map.of(
                            "message",
                            "Seller and shop status updated successfully",
                            "active",
                            user.isActive()
                    ));
                })
                .orElseGet(() ->
                        ResponseEntity.notFound().build());
    }
}
