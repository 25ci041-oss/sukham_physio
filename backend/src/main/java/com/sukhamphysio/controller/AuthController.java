package com.sukhamphysio.controller;

import com.sukhamphysio.dto.LoginRequest;
import com.sukhamphysio.dto.LoginResponse;
import com.sukhamphysio.exception.RateLimitExceededException;
import com.sukhamphysio.model.User;
import com.sukhamphysio.repository.UserRepository;
import com.sukhamphysio.security.JwtService;
import com.sukhamphysio.security.RateLimiterService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final RateLimiterService rateLimiterService;

    public AuthController(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            JwtService jwtService,
            RateLimiterService rateLimiterService
    ) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.rateLimiterService = rateLimiterService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String email = request.email().trim().toLowerCase();
        String rateKey = httpRequest.getRemoteAddr() + ":" + email;

        if (rateLimiterService.isLoginBlocked(rateKey)) {
            throw new RateLimitExceededException("Too many failed login attempts. Please wait 15 minutes and try again.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password())
            );
        } catch (BadCredentialsException ex) {
            rateLimiterService.recordLoginFailure(rateKey);
            throw ex;
        }

        rateLimiterService.clearLoginFailures(rateKey);
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        JwtService.TokenResult tokenResult = jwtService.generateToken(user);
        return ResponseEntity.ok(new LoginResponse(
                tokenResult.token(),
                tokenResult.expiresAt(),
                user.getName(),
                user.getEmail(),
                user.getRole().name()
        ));
    }
}
