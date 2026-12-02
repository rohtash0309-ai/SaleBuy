
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.ShopReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShopReviewRepository
        extends JpaRepository<ShopReview, Long> {

    List<ShopReview> findByShop_IdOrderByCreatedAtDesc(Long shopId);

    List<ShopReview> findByShop_Seller_IdOrderByCreatedAtDesc(
            Long sellerId
    );

    Optional<ShopReview> findByUser_IdAndShop_Id(
            Long userId,
            Long shopId
    );
}
