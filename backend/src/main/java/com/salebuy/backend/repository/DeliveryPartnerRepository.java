
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.DeliveryPartner;
import com.salebuy.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeliveryPartnerRepository
        extends JpaRepository<DeliveryPartner, Long> {

    Optional<DeliveryPartner> findByUser(User user);

    Optional<DeliveryPartner> findByUserId(Long userId);

    List<DeliveryPartner> findByAvailableTrueAndVerifiedTrue();
}
