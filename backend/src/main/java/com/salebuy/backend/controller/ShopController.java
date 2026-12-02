
package com.salebuy.backend.controller;

import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;
import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.repository.ShopRepository;
import com.salebuy.backend.service.ShopService;
import com.salebuy.backend.dto.NearbyShopResponse;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import java.util.List;

@RestController
@RequestMapping("/api/shops")
public class ShopController {

    private final ShopService shopService;
    private final ShopRepository shopRepository;

    public ShopController(
            ShopService shopService,
            ShopRepository shopRepository) {

        this.shopService = shopService;
        this.shopRepository = shopRepository;
    }



    // PUBLIC HOMEPAGE: GET ALL ACTIVE SHOPS
@GetMapping("/public")
public ResponseEntity<List<Shop>> getPublicShops() {

    return ResponseEntity.ok(
            shopService.getPublicShops()
    );
}

    // Create a new shop for a seller
    @PostMapping
    public ResponseEntity<?> createShop(
            @RequestParam Long sellerId,
            @RequestBody Shop shop,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        if (loggedInUser.getRole() != Role.SELLER ||
                !loggedInUser.isActive()) {
            return ResponseEntity.status(403).body("Access denied");
        }

        if (!loggedInUser.getId().equals(sellerId)) {
            return ResponseEntity.status(403)
                    .body("You cannot create a shop for another seller");
        }

        if (shopService.shopIdExists(shop.getShopId())) {
            return ResponseEntity.badRequest().build();
        }

        Shop savedShop = shopService.createShop(
                shop, loggedInUser.getId());

        if (savedShop == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(savedShop);
    }

    // Get shop using Shop ID
    @GetMapping("/{shopId}")
    public ResponseEntity<Shop> getShop(
            @PathVariable String shopId) {

        return shopService.getShopByShopId(shopId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Get shop using Seller ID
    @GetMapping("/seller/{sellerId}")
    public ResponseEntity<Shop> getShopBySeller(
            @PathVariable Long sellerId) {

        return shopService.getShopBySellerId(sellerId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Find nearby shops
  
@GetMapping("/nearby")
public ResponseEntity<?> getNearbyShops(
        @RequestParam double latitude,
        @RequestParam double longitude,
        @RequestParam(defaultValue = "10") double radius) {

    try {
        List<NearbyShopResponse> shops =
                shopService.getNearbyShops(
                        latitude,
                        longitude,
                        radius
                );

        return ResponseEntity.ok(shops);

    } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(e.getMessage());
    }
}


    // Update shop
    @PutMapping("/{shopId}")
    public ResponseEntity<?> updateShop(
            @PathVariable String shopId,
            @RequestBody Shop updatedShop,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        if (loggedInUser.getRole() != Role.SELLER ||
                !loggedInUser.isActive()) {
            return ResponseEntity.status(403).body("Access denied");
        }

        Shop existingShop = shopRepository.findByShopId(shopId)
                .orElse(null);

        if (existingShop == null) {
            return ResponseEntity.notFound().build();
        }

        if (existingShop.getSeller() == null ||
                !existingShop.getSeller().getId().equals(loggedInUser.getId()) ||
                !existingShop.isActive()) {
            return ResponseEntity.status(403)
                    .body("You are not allowed to update this shop");
        }

        // Preserve protected fields
        updatedShop.setId(existingShop.getId());
        updatedShop.setShopId(existingShop.getShopId());
        updatedShop.setSeller(existingShop.getSeller());
        updatedShop.setActive(existingShop.isActive());
    

        return shopService.updateShop(shopId, updatedShop)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Upload shop logo or banner
@PostMapping(
    value = "/{shopId}/upload-image",
    consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<?> uploadShopImage(
        @PathVariable String shopId,
        @RequestParam("file") MultipartFile file,
        @RequestParam("type") String type,
        Authentication authentication) {

    if (authentication == null ||
            !(authentication.getPrincipal() instanceof User loggedInUser)) {
        return ResponseEntity.status(401).body("Unauthorized");
    }

    if (loggedInUser.getRole() != Role.SELLER
            || !loggedInUser.isActive()) {
        return ResponseEntity.status(403).body("Access denied");
    }

    Shop shop = shopRepository.findByShopId(shopId).orElse(null);

    if (shop == null) {
        return ResponseEntity.notFound().build();
    }

    if (shop.getSeller() == null
            || !shop.getSeller().getId().equals(loggedInUser.getId())
            || !shop.isActive()) {
        return ResponseEntity.status(403)
                .body("You are not authorized to update this shop.");
    }

    if (!"logo".equals(type) && !"banner".equals(type)) {
        return ResponseEntity.badRequest()
                .body("Image type must be logo or banner.");
    }

    if (file == null || file.isEmpty()) {
        return ResponseEntity.badRequest()
                .body("Please select an image.");
    }

    String contentType = file.getContentType();

    if (contentType == null ||
            !(contentType.equals("image/jpeg")
            || contentType.equals("image/png")
            || contentType.equals("image/webp"))) {
        return ResponseEntity.badRequest()
                .body("Only JPG, PNG and WEBP images are allowed.");
    }

    if (file.getSize() > 5 * 1024 * 1024) {
        return ResponseEntity.badRequest()
                .body("Image size must be 5 MB or less.");
    }

    try {
        Path uploadDir =
                Paths.get("uploads").toAbsolutePath().normalize();

        Files.createDirectories(uploadDir);

        String extension = switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new IllegalArgumentException(
                    "Unsupported image type."
            );
        };

        String fileName = UUID.randomUUID() + extension;
        Path targetPath = uploadDir.resolve(fileName).normalize();

        if (!targetPath.startsWith(uploadDir)) {
            return ResponseEntity.badRequest()
                    .body("Invalid file path.");
        }

        file.transferTo(targetPath);

        String imageUrl = "/uploads/" + fileName;

        if ("logo".equals(type)) {
            shop.setLogoUrl(imageUrl);
        } else {
            shop.setBannerUrl(imageUrl);
        }

        shopRepository.save(shop);

        return ResponseEntity.ok(
                Map.of(
                    "message", "Shop image uploaded successfully.",
                    "imageUrl", imageUrl,
                    "type", type
                )
        );

    } catch (IOException error) {
        return ResponseEntity.internalServerError()
                .body("Shop image upload failed.");
    }
}
}
