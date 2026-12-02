
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Review;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.service.ReviewService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
@CrossOrigin(origins = "*")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // Add a product review
    @PostMapping
    public ResponseEntity<?> addReview(
            @RequestBody Map<String, Object> request) {

        Long userId = Long.valueOf(request.get("userId").toString());
        Long productId = Long.valueOf(request.get("productId").toString());
        int rating = Integer.parseInt(request.get("rating").toString());
        String comment = request.get("comment").toString();

        Review review = reviewService.addReview(
                userId, productId, rating, comment);

        return ResponseEntity.ok(createReviewResponse(review));
    }

    // Edit customer's own review
    @PutMapping("/{reviewId}")
    public ResponseEntity<?> editReview(
            @PathVariable Long reviewId,
            @RequestParam Long userId,
            @RequestBody Map<String, Object> request) {

        int rating = Integer.parseInt(request.get("rating").toString());
        String comment = request.get("comment").toString();

       Review review = reviewService.updateReview(
        reviewId, userId, rating, comment);

        return ResponseEntity.ok(createReviewResponse(review));
    }

    // Delete customer's own review
    @DeleteMapping("/{reviewId}")
    public ResponseEntity<?> deleteReview(
            @PathVariable Long reviewId,
            @RequestParam Long userId) {

        reviewService.deleteReview(reviewId, userId);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Review deleted successfully");

        return ResponseEntity.ok(response);
    }

    // Get reviews for a product
    @GetMapping("/product/{productId}")
    public ResponseEntity<?> getProductReviews(
            @PathVariable Long productId) {

        List<Review> reviews =
                reviewService.getProductReviews(productId);

        List<Map<String, Object>> response = reviews.stream()
                .map(this::createReviewResponse)
                .toList();

        return ResponseEntity.ok(response);
    }

    // Get average product rating
    @GetMapping("/product/{productId}/average")
    public ResponseEntity<?> getAverageRating(
            @PathVariable Long productId) {

        return ResponseEntity.ok(
                reviewService.getAverageRating(productId));
    }

    // Get all reviews for the logged-in seller
    @GetMapping("/seller")
    public ResponseEntity<?> getSellerReviews(
            Authentication authentication) {

        if (authentication == null
                || !(authentication.getPrincipal() instanceof User)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        User seller = (User) authentication.getPrincipal();

        if (seller.getRole() != Role.SELLER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only sellers can access these reviews");
        }

        List<Review> reviews =
                reviewService.getSellerReviews(seller.getId());

        List<Map<String, Object>> response = reviews.stream()
                .map(this::createReviewResponse)
                .toList();

        return ResponseEntity.ok(response);
    }

    // Seller replies to a customer review
    @PutMapping("/{reviewId}/reply")
    public ResponseEntity<?> replyToReview(
            @PathVariable Long reviewId,
            Authentication authentication,
            @RequestBody Map<String, String> request) {

        if (authentication == null
                || !(authentication.getPrincipal() instanceof User)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        User seller = (User) authentication.getPrincipal();

        if (seller.getRole() != Role.SELLER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only sellers can reply to reviews");
        }

        String reply = request.get("sellerReply");

        Review review = reviewService.replyToReview(
                reviewId, seller.getId(), reply);

        return ResponseEntity.ok(createReviewResponse(review));
    }

    // Common safe response for review details
    private Map<String, Object> createReviewResponse(Review review) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", review.getId());
        response.put("userId", review.getUser().getId());
        response.put("customerName", review.getUser().getName());
        response.put("productId", review.getProduct().getId());
        response.put("rating", review.getRating());
        response.put("comment", review.getComment());
        response.put("createdAt", review.getCreatedAt());

        response.put("sellerReply", review.getSellerReply());
        response.put("sellerReplyAt", review.getSellerReplyAt());

        return response;
    }
}
