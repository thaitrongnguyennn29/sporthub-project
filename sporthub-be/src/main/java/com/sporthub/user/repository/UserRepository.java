package com.sporthub.user.repository;

import com.sporthub.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsernameOrPhone(String username, String phone);

    boolean existsByUsername(String username);

    boolean existsByPhone(String phone);

    boolean existsByEmail(String email);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByRole(String role);

    long countByRoleAndStatus(String role, String status);

    List<User> findAllByOrderByCreatedAtDesc();

    List<User> findByRoleAndStatus(String role, String status);
}
