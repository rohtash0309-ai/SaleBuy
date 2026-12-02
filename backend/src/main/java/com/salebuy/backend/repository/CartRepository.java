package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Cart;
import com.salebuy.backend.entity.Product;
import com.salebuy.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {

    List<Cart> findByUser(User user);

    Optional<Cart> findByUserAndProduct(User user, Product product);
}