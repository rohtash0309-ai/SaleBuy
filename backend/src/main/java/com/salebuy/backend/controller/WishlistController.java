
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Wishlist;
import com.salebuy.backend.service.WishlistService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wishlist")
@CrossOrigin(origins = "http://localhost:3000")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    // ADD PRODUCT TO WISHLIST
    @PostMapping("/add")
    public ResponseEntity<?> addToWishlist(
            @RequestParam Long userId,
            @RequestParam Long productId) {

        try {
            Wishlist wishlist =
                    wishlistService.addToWishlist(userId, productId);

            return ResponseEntity.ok(
                    createWishlistResponse(wishlist)
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Unable to add product to wishlist")
            );
        }
    }

    // GET CUSTOMER WISHLIST
    @GetMapping("/{userId}")
    public ResponseEntity<?> getWishlist(
            @PathVariable Long userId) {

        try {
            List<Map<String, Object>> wishlist =
                    wishlistService.getWishlist(userId)
                            .stream()
                            .map(this::createWishlistResponse)
                            .toList();

            return ResponseEntity.ok(wishlist);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }

    // REMOVE PRODUCT FROM WISHLIST
    @DeleteMapping("/remove")
    public ResponseEntity<?> removeFromWishlist(
            @RequestParam Long userId,
            @RequestParam Long productId) {

        try {
            wishlistService.removeFromWishlist(userId, productId);

            return ResponseEntity.ok(
                    Map.of("message", "Product removed from wishlist successfully")
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }

    // SAFE RESPONSE
    private Map<String, Object> createWishlistResponse(Wishlist wishlist) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", wishlist.getId());
        response.put("userId", wishlist.getUser().getId());

        response.put("productId", wishlist.getProduct().getId());
        response.put("productName", wishlist.getProduct().getProductName());
        response.put("price", wishlist.getProduct().getPrice());
        response.put("imageUrl", wishlist.getProduct().getImageUrl());

        return response;
    }
}
