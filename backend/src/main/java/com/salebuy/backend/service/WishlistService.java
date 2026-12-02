
package com.salebuy.backend.service;

import com.salebuy.backend.entity.*;
import com.salebuy.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public WishlistService(
            WishlistRepository wishlistRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {

        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    // ADD PRODUCT TO WISHLIST
    @Transactional
    public Wishlist addToWishlist(Long userId, Long productId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        Product product = productRepository.findById(productId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Product not found"));

        // Check duplicate product
        if (wishlistRepository.findByUserIdAndProductId(
                userId, productId).isPresent()) {

            throw new IllegalArgumentException(
                    "Product is already in your wishlist"
            );
        }

        Wishlist wishlist = new Wishlist();
        wishlist.setUser(user);
        wishlist.setProduct(product);

        return wishlistRepository.save(wishlist);
    }

    // GET CUSTOMER WISHLIST
    public List<Wishlist> getWishlist(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        return wishlistRepository.findByUser(user);
    }

    // REMOVE PRODUCT FROM WISHLIST
    @Transactional
    public void removeFromWishlist(Long userId, Long productId) {

        if (!wishlistRepository.findByUserIdAndProductId(
                userId, productId).isPresent()) {

            throw new IllegalArgumentException(
                    "Product not found in wishlist"
            );
        }

        wishlistRepository.deleteByUserIdAndProductId(
                userId, productId
        );
    }
}
