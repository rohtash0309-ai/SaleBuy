
package com.salebuy.backend.service;

import com.salebuy.backend.entity.DeliveryPartner;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.repository.DeliveryPartnerRepository;
import com.salebuy.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DeliveryPartnerService {

    private final DeliveryPartnerRepository deliveryPartnerRepository;
    private final UserRepository userRepository;

    public DeliveryPartnerService(
            DeliveryPartnerRepository deliveryPartnerRepository,
            UserRepository userRepository) {

        this.deliveryPartnerRepository = deliveryPartnerRepository;
        this.userRepository = userRepository;
    }

    // Register an existing user as a delivery partner
    @Transactional
    public DeliveryPartner registerPartner(
            Long userId,
            String vehicleNumber,
            String vehicleType) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found."));

        if (user.getRole() != Role.DELIVERY_PARTNER) {
            throw new RuntimeException(
                    "User is not registered as a delivery partner.");
        }

        if (!user.isActive()) {
            throw new RuntimeException(
                    "Your account is inactive.");
        }

        if (deliveryPartnerRepository.findByUserId(userId).isPresent()) {
            throw new RuntimeException(
                    "Delivery partner profile already exists.");
        }

        if (vehicleNumber == null || vehicleNumber.isBlank()
                || vehicleType == null || vehicleType.isBlank()) {
            throw new RuntimeException(
                    "Vehicle number and vehicle type are required.");
        }

        DeliveryPartner partner = new DeliveryPartner();

        partner.setUser(user);
        partner.setVehicleNumber(vehicleNumber.trim());
        partner.setVehicleType(vehicleType.trim());
        partner.setAvailable(false);
        partner.setVerified(false);

        return deliveryPartnerRepository.save(partner);
    }

    // Change partner availability
    @Transactional
    public DeliveryPartner updateAvailability(
            Long userId,
            boolean available) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()) {
            throw new RuntimeException(
                    "Your account is inactive.");
        }

        if (available && !partner.isVerified()) {
            throw new RuntimeException(
                    "Your account must be verified before going online.");
        }

        partner.setAvailable(available);

        return deliveryPartnerRepository.save(partner);
    }
}
