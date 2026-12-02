
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Review;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Product;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    // Get all reviews of a product
    List<Review> findByProductOrderByCreatedAtDesc(Product product);

    // Check whether customer already reviewed a product
    Optional<Review> findByUserAndProduct(User user, Product product);

    // Get reviews written by a customer
    List<Review> findByUser(User user);

    // Calculate average rating of a product
    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.product = :product")
    Double findAverageRatingByProduct(@Param("product") Product product);

    // Get all reviews for products belonging to a seller's shop
    @Query("""
        SELECT r FROM Review r
        JOIN r.product p
        JOIN p.shop s
        WHERE s.seller.id = :sellerId
        ORDER BY r.createdAt DESC
    """)
    List<Review> findSellerReviews(@Param("sellerId") Long sellerId);
}
