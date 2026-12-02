
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Product;
import com.salebuy.backend.entity.Shop;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByShop(Shop shop);

    List<Product> findByProductNameContainingIgnoreCase(String productName);

    // LOCK PRODUCT WHILE CHECKING AND UPDATING STOCK
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :productId")
    Optional<Product> findByIdForUpdate(
            @Param("productId") Long productId
    );

    // ADMIN: GET ALL PRODUCTS WITH SHOP AND SELLER
    @Query("""
        SELECT p FROM Product p
        LEFT JOIN FETCH p.shop s
        LEFT JOIN FETCH s.seller
        ORDER BY p.id DESC
    """)
    List<Product> findAllProductsForAdmin();

    // ADMIN: SEARCH PRODUCTS
    @Query("""
        SELECT p FROM Product p
        LEFT JOIN FETCH p.shop s
        LEFT JOIN FETCH s.seller
        WHERE LOWER(p.productName) LIKE LOWER(CONCAT('%', :keyword, '%'))
        ORDER BY p.id DESC
    """)
    List<Product> searchProductsForAdmin(
            @Param("keyword") String keyword
    );

    // CUSTOMER PRODUCT FILTER
    @Query("""
        SELECT p FROM Product p
        JOIN p.shop s
        WHERE (:name IS NULL OR LOWER(p.productName) LIKE LOWER(CONCAT('%', :name, '%')))
        AND (:category IS NULL OR LOWER(p.category) = LOWER(:category))
        AND p.price >= :minPrice
        AND p.price <= :maxPrice
        AND (:shopName IS NULL OR LOWER(s.shopName) LIKE LOWER(CONCAT('%', :shopName, '%')))
        AND p.available = true
        AND s.active = true
    """)
    List<Product> filterProducts(
            @Param("name") String name,
            @Param("category") String category,
            @Param("minPrice") double minPrice,
            @Param("maxPrice") double maxPrice,
            @Param("shopName") String shopName
    );

    // PUBLIC HOMEPAGE: FEATURED PRODUCTS
    @Query("""
        SELECT p FROM Product p
        JOIN FETCH p.shop s
        JOIN s.seller seller
        WHERE p.featured = true
        AND p.available = true
        AND s.active = true
        AND seller.active = true
        ORDER BY p.featuredOrder ASC, p.id DESC
    """)
    List<Product> findFeaturedProducts();

    // PUBLIC HOMEPAGE: ALL ACTIVE PRODUCTS
    @Query("""
        SELECT p FROM Product p
        JOIN FETCH p.shop s
        JOIN s.seller seller
        WHERE p.available = true
        AND s.active = true
        AND seller.active = true
        ORDER BY p.id DESC
    """)
    List<Product> findPublicProducts();
}
