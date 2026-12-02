
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShopRepository extends JpaRepository<Shop, Long> {

    Optional<Shop> findByShopId(String shopId);

    boolean existsByShopId(String shopId);

    Optional<Shop> findBySeller(User seller);

    List<Shop> findByActive(boolean active);

    List<Shop> findByShopNameContainingIgnoreCase(String shopName);
}
