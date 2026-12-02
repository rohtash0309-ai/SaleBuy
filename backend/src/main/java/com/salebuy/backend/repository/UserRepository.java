
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
            String name,
            String email
    );

    // FIND ALL SELLERS
    List<User> findByRole(Role role);

    // FIND ACTIVE SELLERS
    List<User> findByRoleAndActive(Role role, boolean active);
}
