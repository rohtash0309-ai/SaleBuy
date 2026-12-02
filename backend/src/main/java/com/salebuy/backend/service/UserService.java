
package com.salebuy.backend.service;

import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.entity.DeliveryPartner;

import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.repository.DeliveryPartnerRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DeliveryPartnerRepository deliveryPartnerRepository;

    // Constructor - inject all required repositories
    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            DeliveryPartnerRepository deliveryPartnerRepository) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.deliveryPartnerRepository = deliveryPartnerRepository;
    }

   
// REGISTER CUSTOMER / SELLER
// REGISTER CUSTOMER / SELLER
public User createUser(User user) {

    // Default to CUSTOMER if no role is provided
    Role role = user.getRole() == null
            ? Role.CUSTOMER
            : user.getRole();

    // Public registration allows only CUSTOMER and SELLER
    if (role != Role.CUSTOMER && role != Role.SELLER) {
        throw new IllegalArgumentException("Invalid registration role.");
    }

    user.setRole(role);

    user.setPassword(
            passwordEncoder.encode(user.getPassword())
    );

    return userRepository.save(user);
}


    // REGISTER DELIVERY PARTNER
    @Transactional
    public User createDeliveryPartnerUser(User user) {

        // Assign delivery partner role
        user.setRole(Role.DELIVERY_PARTNER);

        // Activate account, but keep partner unverified
        user.setActive(true);

        // Encrypt password
        user.setPassword(
                passwordEncoder.encode(user.getPassword())
        );

        // Save user account
        User savedUser = userRepository.save(user);

        // Automatically create delivery partner profile
        DeliveryPartner partner = new DeliveryPartner();

        partner.setUser(savedUser);

        // New partner starts offline and unverified
        partner.setAvailable(false);
        partner.setVerified(false);

        deliveryPartnerRepository.save(partner);

        return savedUser;
    }

    // GET USER BY ID
    public Optional<User> getUserById(Long id) {

        return userRepository.findById(id);
    }

    // CHECK EMAIL
    public boolean emailExists(String email) {

        return userRepository.existsByEmail(email);
    }

    // LOGIN
    public Optional<User> login(String email, String password) {

        Optional<User> userOptional =
                userRepository.findByEmail(email);

        if (userOptional.isPresent()) {

            User user = userOptional.get();

            // Block inactive accounts
            if (!user.isActive()) {
                return Optional.empty();
            }

            // Verify password
            if (passwordEncoder.matches(
                    password,
                    user.getPassword())) {

                return Optional.of(user);
            }
        }

        return Optional.empty();
    }
}
