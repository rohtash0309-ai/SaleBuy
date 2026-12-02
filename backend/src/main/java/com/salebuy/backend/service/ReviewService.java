
package com.salebuy.backend.service;

import com.salebuy.backend.entity.*;
import com.salebuy.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            UserRepository userRepository,
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository) {

        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
    }

    // ADD CUSTOMER REVIEW
    @Transactional
    public Review addReview(Long userId, Long productId, int rating, String comment) {

        validateReview(rating, comment);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));

        Optional<OrderItem> purchasedItem =
                orderItemRepository.findFirstByOrderUserAndProduct(user, product);

        if (purchasedItem.isEmpty()) {
            throw new IllegalArgumentException("You can review only completed purchases");
        }

        String orderStatus = purchasedItem.get().getOrder().getStatus();

        if (!"COMPLETED".equalsIgnoreCase(orderStatus)
                && !"DELIVERED".equalsIgnoreCase(orderStatus)) {
            throw new IllegalArgumentException(
                    "You can review only after delivery or pickup completion"
            );
        }

        if (reviewRepository.findByUserAndProduct(user, product).isPresent()) {
            throw new IllegalArgumentException("You have already reviewed this product");
        }

        Review review = new Review();
        review.setUser(user);
        review.setProduct(product);
        review.setRating(rating);
        review.setComment(comment.trim());
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    // EDIT OWN REVIEW
    @Transactional
    public Review updateReview(Long reviewId, Long userId, int rating, String comment) {

        validateReview(rating, comment);

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException("Review not found"));

        if (!review.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("You cannot edit another customer's review");
        }

        review.setRating(rating);
        review.setComment(comment.trim());
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    // DELETE OWN REVIEW
    @Transactional
    public void deleteReview(Long reviewId, Long userId) {

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException("Review not found"));

        if (!review.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("You cannot delete another customer's review");
        }

        reviewRepository.delete(review);
    }

    // SELLER: GET REVIEWS FOR OWN SHOP
    @Transactional(readOnly = true)
    public List<Review> getSellerReviews(Long sellerId) {
        return reviewRepository.findSellerReviews(sellerId);
    }

    // SELLER: REPLY TO A REVIEW
    @Transactional
    public Review replyToReview(Long reviewId, Long sellerId, String reply) {

        if (reply == null || reply.trim().isEmpty()) {
            throw new IllegalArgumentException("Reply cannot be empty");
        }

        if (reply.trim().length() > 1000) {
            throw new IllegalArgumentException("Reply cannot exceed 1000 characters");
        }

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException("Review not found"));

        Shop shop = review.getProduct().getShop();

        if (shop == null || shop.getSeller() == null
                || !shop.getSeller().getId().equals(sellerId)) {
            throw new IllegalArgumentException(
                    "You cannot reply to reviews for another seller's shop"
            );
        }

        review.setSellerReply(reply.trim());
        review.setSellerReplyAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    // VALIDATE CUSTOMER REVIEW
    private void validateReview(int rating, String comment) {

        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }

        if (comment == null || comment.trim().isEmpty()) {
            throw new IllegalArgumentException("Review comment cannot be empty");
        }

        if (comment.trim().length() > 1000) {
            throw new IllegalArgumentException("Review cannot exceed 1000 characters");
        }
    }

    // GET PRODUCT REVIEWS
    public List<Review> getProductReviews(Long productId) {

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));

        return reviewRepository.findByProductOrderByCreatedAtDesc(product);
    }

    // GET AVERAGE RATING
    public double getAverageRating(Long productId) {

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));

        Double average = reviewRepository.findAverageRatingByProduct(product);

        return average == null ? 0.0 : average;
    }
}
