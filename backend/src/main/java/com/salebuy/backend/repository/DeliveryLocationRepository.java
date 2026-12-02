
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.DeliveryLocation;
import com.salebuy.backend.entity.DeliveryPartner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DeliveryLocationRepository
        extends JpaRepository<DeliveryLocation, Long> {

    Optional<DeliveryLocation> findByDeliveryPartner(
            DeliveryPartner deliveryPartner
    );

    Optional<DeliveryLocation> findByDeliveryPartnerId(
            Long deliveryPartnerId
    );
}
