
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Payment;
import com.salebuy.backend.entity.PaymentOrder;
import com.salebuy.backend.entity.Order;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentOrderRepository
        extends JpaRepository<PaymentOrder, Long> {

    List<PaymentOrder> findByPayment(Payment payment);

    Optional<PaymentOrder> findByOrder(Order order);
}
