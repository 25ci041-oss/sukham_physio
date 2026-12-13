package com.sukhamphysio.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for authenticated doctor password changes.
 */
public record ChangePasswordRequest(
        @NotBlank(message = "Current password is required.")
        @Size(max = 128, message = "Password length is invalid.")
        String currentPassword,

        @NotBlank(message = "New password is required.")
        @Size(min = 12, max = 128, message = "New password must be between 12 and 128 characters.")
        String newPassword,

        @NotBlank(message = "Confirm new password is required.")
        @Size(max = 128, message = "Password length is invalid.")
        String confirmNewPassword
) {
    @Override
    public String toString() {
        return "ChangePasswordRequest[***REDACTED***]";
    }
}
