package com.sukhamphysio;

import com.fasterxml.jackson.databind.json.JsonMapper;
import com.sukhamphysio.model.User;
import com.sukhamphysio.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class ChangePasswordIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String loginAndGetToken(String email, String password) throws Exception {
        String body = "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
        String resp = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonMapper.builder().build().readTree(resp).get("token").asText();
    }

    @Test
    void changePasswordRequiresAuthentication() throws Exception {
        String payload = """
                {
                  "currentPassword": "TestPassword123!",
                  "newPassword": "NewStrongPass#2026",
                  "confirmNewPassword": "NewStrongPass#2026"
                }
                """;
        mockMvc.perform(post("/api/doctor/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changePasswordValidatesPolicyAndUpdatesOnlyAuthenticatedUserWithBcrypt12() throws Exception {
        // Seed a second user to verify only the authenticated user is updated
        User otherStaff = new User();
        otherStaff.setName("Staff Member");
        otherStaff.setEmail("staff@test.sukham.in");
        otherStaff.setPasswordHash(passwordEncoder.encode("StaffPass#12345"));
        otherStaff.setRole(User.Role.STAFF);
        otherStaff = userRepository.save(otherStaff);
        String otherOriginalHash = otherStaff.getPasswordHash();

        String token = loginAndGetToken("doctor@test.sukham.in", "TestPassword123!");

        // Wrong current password rejected
        mockMvc.perform(post("/api/doctor/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "WrongPassword1!",
                                  "newPassword": "NewStrongPass#2026",
                                  "confirmNewPassword": "NewStrongPass#2026"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Current password is incorrect."));

        // Weak password (< 12 chars) rejected
        mockMvc.perform(post("/api/doctor/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "TestPassword123!",
                                  "newPassword": "Short#1Ab",
                                  "confirmNewPassword": "Short#1Ab"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Missing special character rejected
        mockMvc.perform(post("/api/doctor/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "TestPassword123!",
                                  "newPassword": "NoSpecialChar2026",
                                  "confirmNewPassword": "NoSpecialChar2026"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Mismatched confirmation rejected
        mockMvc.perform(post("/api/doctor/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "TestPassword123!",
                                  "newPassword": "NewStrongPass#2026",
                                  "confirmNewPassword": "DifferentPass#2026"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Valid strong password succeeds without exposing password or hash
        String newPassword = "SukhamCare@2026!";
        String responseBody = mockMvc.perform(post("/api/doctor/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "TestPassword123!",
                                  "newPassword": "%s",
                                  "confirmNewPassword": "%s"
                                }
                                """.formatted(newPassword, newPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password updated successfully."))
                .andReturn().getResponse().getContentAsString();

        assertFalse(responseBody.contains(newPassword));
        assertFalse(responseBody.contains("TestPassword123!"));
        assertFalse(responseBody.contains("$2"));

        User updatedAdmin = userRepository.findByEmailIgnoreCase("doctor@test.sukham.in").orElseThrow();
        assertTrue(updatedAdmin.getPasswordHash().startsWith("$2a$12$")
                || updatedAdmin.getPasswordHash().startsWith("$2b$12$"),
                "Password hash must use BCrypt strength 12");
        assertTrue(passwordEncoder.matches(newPassword, updatedAdmin.getPasswordHash()));

        // Verify other user's hash is untouched
        User reloadedOther = userRepository.findById(otherStaff.getId()).orElseThrow();
        assertEquals(otherOriginalHash, reloadedOther.getPasswordHash());

        // Old password now fails login; new password succeeds
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"doctor@test.sukham.in\",\"password\":\"TestPassword123!\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"doctor@test.sukham.in\",\"password\":\"" + newPassword + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }
}
