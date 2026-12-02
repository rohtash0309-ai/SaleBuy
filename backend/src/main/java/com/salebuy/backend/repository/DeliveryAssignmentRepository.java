
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.DeliveryAssignment;
import com.salebuy.backend.entity.DeliveryPartner;
import com.salebuy.backend.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeliveryAssignmentRepository
        extends JpaRepository<DeliveryAssignment, Long> {

    Optional<DeliveryAssignment> findByOrder(Order order);

    Optional<DeliveryAssignment> findByOrderId(Long orderId);

    List<DeliveryAssignment> findByDeliveryPartnerOrderByAssignedAtDesc(
            DeliveryPartner deliveryPartner
    );

    List<DeliveryAssignment> findByDeliveryPartnerAndStatus(
            DeliveryPartner deliveryPartner,
            String status
    );
}
