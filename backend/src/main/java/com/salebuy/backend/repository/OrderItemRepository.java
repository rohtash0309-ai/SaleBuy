
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.OrderItem;
import com.salebuy.backend.entity.Order;
import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.Product;
import com.salebuy.backend.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrder(Order order);

    List<OrderItem> findByProductShop(Shop shop);

    // Check whether a customer purchased a product
    Optional<OrderItem> findFirstByOrderUserAndProduct(
            User user,
            Product product
    );
}
