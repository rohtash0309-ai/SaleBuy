
package com.salebuy.backend.controller.admin;

import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.repository.ShopRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/shops")
@CrossOrigin(origins = "http://localhost:3000")
public class AdminShopController {

    private final ShopRepository shopRepository;

    public AdminShopController(ShopRepository shopRepository) {
        this.shopRepository = shopRepository;
    }

    // Get all shops
    @GetMapping
    public List<Shop> getAllShops() {
        return shopRepository.findAll();
    }

    // Get active shops
    @GetMapping("/active")
    public List<Shop> getActiveShops() {
        return shopRepository.findByActive(true);
    }

    // Get inactive shops
    @GetMapping("/inactive")
    public List<Shop> getInactiveShops() {
        return shopRepository.findByActive(false);
    }

    // Search shops by name
    @GetMapping("/search")
    public List<Shop> searchShops(@RequestParam String name) {
        return shopRepository.findByShopNameContainingIgnoreCase(name);
    }

    // Activate or deactivate a shop
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateShopStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request) {

        Shop shop = shopRepository.findById(id).orElse(null);

        if (shop == null) {
            return ResponseEntity.notFound().build();
        }

        Boolean active = request.get("active");

        if (active == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Active status is required"));
        }

        shop.setActive(active);
        shopRepository.save(shop);

        return ResponseEntity.ok(Map.of(
                "active", active,
                "message", "Shop status updated successfully"
        ));
    }
}
