
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Wishlist;
import com.salebuy.backend.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WishlistRepository
        extends JpaRepository<Wishlist, Long> {

    // Get all wishlist products of a customer
    List<Wishlist> findByUser(User user);

    // Check whether product already exists in wishlist
    Optional<Wishlist> findByUserIdAndProductId(
            Long userId,
            Long productId
    );

    // Remove a product from customer's wishlist
    void deleteByUserIdAndProductId(
            Long userId,
            Long productId
    );
}
