
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.ShopReview;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.service.ShopReviewService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/shop-reviews")
@CrossOrigin(origins = "*")
public class ShopReviewController {

    private final ShopReviewService reviewService;

    public ShopReviewController(ShopReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // Get all reviews for a shop
    @GetMapping("/shop/{shopId}")
    public ResponseEntity<?> getShopReviews(
            @PathVariable Long shopId) {

        try {
            List<Map<String, Object>> response =
                    reviewService.getShopReviews(shopId)
                            .stream()
                            .map(this::createResponse)
                            .toList();

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get shop's average rating
    @GetMapping("/shop/{shopId}/average")
    public ResponseEntity<?> getAverageRating(
            @PathVariable Long shopId) {

        try {
            Map<String, Object> response = new HashMap<>();
            response.put("averageRating",
                    reviewService.getAverageRating(shopId));
            response.put("totalReviews",
                    reviewService.getShopReviews(shopId).size());

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Customer adds a shop review
    @PostMapping
    public ResponseEntity<?> addReview(
            Authentication authentication,
            @RequestBody Map<String, Object> request) {

        User customer = getAuthenticatedUser(authentication);

        if (customer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        if (customer.getRole() != Role.CUSTOMER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only customers can review shops");
        }

        try {
            Long shopId = Long.valueOf(
                    request.get("shopId").toString());

            int rating = Integer.parseInt(
                    request.get("rating").toString());

            String comment = (String) request.get("comment");

            ShopReview review = reviewService.addReview(
                    customer, shopId, rating, comment);

            return ResponseEntity.ok(createResponse(review));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Customer edits their own review
    @PutMapping("/{reviewId}")
    public ResponseEntity<?> updateReview(
            @PathVariable Long reviewId,
            Authentication authentication,
            @RequestBody Map<String, Object> request) {

        User customer = getAuthenticatedUser(authentication);

        if (customer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        if (customer.getRole() != Role.CUSTOMER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only customers can edit shop reviews");
        }

        try {
            int rating = Integer.parseInt(
                    request.get("rating").toString());

            String comment = (String) request.get("comment");

            ShopReview review = reviewService.updateReview(
                    reviewId, customer, rating, comment);

            return ResponseEntity.ok(createResponse(review));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Customer deletes their own review
    @DeleteMapping("/{reviewId}")
    public ResponseEntity<?> deleteReview(
            @PathVariable Long reviewId,
            Authentication authentication) {

        User customer = getAuthenticatedUser(authentication);

        if (customer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        if (customer.getRole() != Role.CUSTOMER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only customers can delete shop reviews");
        }

        try {
            reviewService.deleteReview(reviewId, customer);

            return ResponseEntity.ok(
                    Map.of("message", "Shop review deleted successfully"));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Seller gets reviews for their shops
    @GetMapping("/seller")
    public ResponseEntity<?> getSellerReviews(
            Authentication authentication) {

        User seller = getAuthenticatedUser(authentication);

        if (seller == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        if (seller.getRole() != Role.SELLER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only sellers can access these reviews");
        }

        try {
            List<Map<String, Object>> response =
                    reviewService.getSellerReviews(seller.getId())
                            .stream()
                            .map(this::createResponse)
                            .toList();

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Seller replies to a shop review
    @PutMapping("/{reviewId}/reply")
    public ResponseEntity<?> replyToReview(
            @PathVariable Long reviewId,
            Authentication authentication,
            @RequestBody Map<String, String> request) {

        User seller = getAuthenticatedUser(authentication);

        if (seller == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        if (seller.getRole() != Role.SELLER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only sellers can reply to shop reviews");
        }

        try {
            ShopReview review = reviewService.replyToReview(
                    reviewId, seller, request.get("sellerReply"));

            return ResponseEntity.ok(createResponse(review));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    private User getAuthenticatedUser(Authentication authentication) {

        if (authentication == null
                || !(authentication.getPrincipal() instanceof User)) {
            return null;
        }

        return (User) authentication.getPrincipal();
    }

    // Safe response: do not return full User or Shop entities
    private Map<String, Object> createResponse(ShopReview review) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", review.getId());
        response.put("shopId", review.getShop().getId());
        response.put("shopName", review.getShop().getShopName());
        response.put("userId", review.getUser().getId());
        response.put("customerName", review.getUser().getName());
        response.put("rating", review.getRating());
        response.put("comment", review.getComment());
        response.put("createdAt", review.getCreatedAt());
        response.put("sellerReply", review.getSellerReply());
        response.put("sellerReplyAt", review.getSellerReplyAt());

        return response;
    }
}
