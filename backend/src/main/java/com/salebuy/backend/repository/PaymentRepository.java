
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Payment;
import com.salebuy.backend.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // Find all payments of a customer
    List<Payment> findByUserOrderByCreatedAtDesc(User user);

    // Find payment using Cashfree order ID
    Optional<Payment> findByCashfreeOrderId(String cashfreeOrderId);

    // Find payment using SaleBuy payment ID
    Optional<Payment> findByIdAndUser(Long id, User user);
}
