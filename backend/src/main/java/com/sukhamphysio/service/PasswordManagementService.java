package com.sukhamphysio.service;

import com.sukhamphysio.dto.ChangePasswordRequest;
import com.sukhamphysio.exception.BadRequestException;
import com.sukhamphysio.model.User;
import com.sukhamphysio.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

/**
 * Handles secure password validation and updates for authenticated doctor accounts.
 */
@Service
public class PasswordManagementService {

    private static final Logger log = LoggerFactory.getLogger(PasswordManagementService.class);
    private static final int MIN_PASSWORD_LENGTH = 12;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PasswordManagementService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Verifies the authenticated user's current password, enforces strength rules on the
     * new password, and updates only that user's BCrypt(12) password_hash.
     */
    @Transactional
    public void changePassword(String authenticatedEmail, ChangePasswordRequest request) {
        if (authenticatedEmail == null || authenticatedEmail.isBlank()) {
            throw new BadCredentialsException("Authentication required.");
        }

        User user = userRepository.findByEmailIgnoreCase(authenticatedEmail.trim())
                .orElseThrow(() -> new BadCredentialsException("Authenticated account not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }

        if (!Objects.equals(request.newPassword(), request.confirmNewPassword())) {
            throw new BadRequestException("New password and confirmation do not match.");
        }

        validatePasswordStrength(request.newPassword());

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from your current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        log.info("Password changed successfully for user id={}", user.getId());
    }

    private void validatePasswordStrength(String password) {
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw new BadRequestException("New password must be at least 12 characters long.");
        }
        boolean hasUpper = false;
        boolean hasLower = false;
        boolean hasDigit = false;
        boolean hasSpecial = false;

        for (int i = 0; i < password.length(); i++) {
            char ch = password.charAt(i);
            if (Character.isUpperCase(ch)) {
                hasUpper = true;
            } else if (Character.isLowerCase(ch)) {
                hasLower = true;
            } else if (Character.isDigit(ch)) {
                hasDigit = true;
            } else if (!Character.isWhitespace(ch)) {
                hasSpecial = true;
            }
        }

        if (!hasUpper || !hasLower) {
            throw new BadRequestException("New password must include both uppercase and lowercase letters.");
        }
        if (!hasDigit) {
            throw new BadRequestException("New password must include at least one number.");
        }
        if (!hasSpecial) {
            throw new BadRequestException("New password must include at least one special character.");
        }
    }
}
