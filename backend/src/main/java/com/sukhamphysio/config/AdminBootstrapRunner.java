package com.sukhamphysio.config;

import com.sukhamphysio.model.User;
import com.sukhamphysio.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminName;
    private final String adminEmail;
    private final String adminPassword;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.name:Dr. Baskar}") String adminName,
            @Value("${app.admin.email:}") String adminEmail,
            @Value("${app.admin.password:}") String adminPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminName = adminName;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            if (adminEmail != null && !adminEmail.isBlank() && adminName != null && !adminName.isBlank()) {
                userRepository.findByEmailIgnoreCase(adminEmail.trim()).ifPresent(existing -> {
                    if (!adminName.trim().equals(existing.getName())) {
                        existing.setName(adminName.trim());
                        userRepository.save(existing);
                    }
                });
            }
            return;
        }
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("No users exist in database and ADMIN_EMAIL / ADMIN_PASSWORD are not set. Doctor login will remain unavailable until an admin user is configured.");
            return;
        }
        User admin = new User();
        admin.setName(adminName.trim());
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole(User.Role.ADMIN);
        userRepository.save(admin);
        log.info("Bootstrapped initial ADMIN user: {}", admin.getEmail());
    }
}
