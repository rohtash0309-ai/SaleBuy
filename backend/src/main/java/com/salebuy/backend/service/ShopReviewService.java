
package com.salebuy.backend.service;

import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.ShopReview;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.repository.ShopRepository;
import com.salebuy.backend.repository.ShopReviewRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ShopReviewService {

    private final ShopReviewRepository reviewRepository;
    private final ShopRepository shopRepository;

    public ShopReviewService(
            ShopReviewRepository reviewRepository,
            ShopRepository shopRepository) {
        this.reviewRepository = reviewRepository;
        this.shopRepository = shopRepository;
    }

    public ShopReview addReview(
            User customer,
            Long shopId,
            int rating,
            String comment) {

        validateReview(rating, comment);

        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() ->
                        new RuntimeException("Shop not found"));

        if (!shop.isActive()) {
            throw new RuntimeException("This shop is not active");
        }

        if (reviewRepository.findByUser_IdAndShop_Id(
                customer.getId(), shopId).isPresent()) {
            throw new RuntimeException(
                    "You have already reviewed this shop");
        }

        ShopReview review = new ShopReview();
        review.setUser(customer);
        review.setShop(shop);
        review.setRating(rating);
        review.setComment(comment.trim());
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    public ShopReview updateReview(
            Long reviewId,
            User customer,
            int rating,
            String comment) {

        validateReview(rating, comment);

        ShopReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() ->
                        new RuntimeException("Review not found"));

        if (!review.getUser().getId().equals(customer.getId())) {
            throw new RuntimeException(
                    "You can only edit your own review");
        }

        review.setRating(rating);
        review.setComment(comment.trim());

        return reviewRepository.save(review);
    }

    public void deleteReview(Long reviewId, User customer) {

        ShopReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() ->
                        new RuntimeException("Review not found"));

        if (!review.getUser().getId().equals(customer.getId())) {
            throw new RuntimeException(
                    "You can only delete your own review");
        }

        reviewRepository.delete(review);
    }

    public List<ShopReview> getShopReviews(Long shopId) {

        if (!shopRepository.existsById(shopId)) {
            throw new RuntimeException("Shop not found");
        }

        return reviewRepository
                .findByShop_IdOrderByCreatedAtDesc(shopId);
    }

    public List<ShopReview> getSellerReviews(Long sellerId) {

        return reviewRepository
                .findByShop_Seller_IdOrderByCreatedAtDesc(sellerId);
    }

    public ShopReview replyToReview(
            Long reviewId,
            User seller,
            String reply) {

        if (reply == null || reply.trim().isEmpty()
                || reply.trim().length() > 1000) {
            throw new RuntimeException(
                    "Reply must contain 1 to 1000 characters");
        }

        ShopReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() ->
                        new RuntimeException("Review not found"));

        Shop shop = review.getShop();

        if (shop.getSeller() == null
                || !shop.getSeller().getId().equals(seller.getId())) {
            throw new RuntimeException(
                    "You can only reply to reviews of your own shop");
        }

        review.setSellerReply(reply.trim());
        review.setSellerReplyAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    public double getAverageRating(Long shopId) {

        List<ShopReview> reviews = getShopReviews(shopId);

        if (reviews.isEmpty()) {
            return 0.0;
        }

        return Math.round(
                reviews.stream()
                        .mapToInt(ShopReview::getRating)
                        .average()
                        .orElse(0.0) * 10.0
        ) / 10.0;
    }

    private void validateReview(int rating, String comment) {

        if (rating < 1 || rating > 5) {
            throw new RuntimeException(
                    "Rating must be between 1 and 5");
        }

        if (comment == null || comment.trim().isEmpty()
                || comment.trim().length() > 1000) {
            throw new RuntimeException(
                    "Review must contain 1 to 1000 characters");
        }
    }
}
