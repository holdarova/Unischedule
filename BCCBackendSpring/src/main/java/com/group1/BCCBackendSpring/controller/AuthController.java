package com.group1.BCCBackendSpring.controller;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.group1.BCCBackendSpring.dto.AuthResponse;
import com.group1.BCCBackendSpring.dto.Credentials;
import com.group1.BCCBackendSpring.dto.RegisterDTO;
import com.group1.BCCBackendSpring.model.User;
import com.group1.BCCBackendSpring.repository.UserRepository;
import com.group1.BCCBackendSpring.security.JwtService;
import com.group1.BCCBackendSpring.security.UserDetailsImpl;


@RestController
@RequestMapping("/auth")
public class AuthController {

	@Autowired
    private UserRepository userRepo;
	@Autowired
    private PasswordEncoder passwordEncoder;
	@Autowired
    private JwtService jwtService;
    @Autowired
    private AuthenticationManager authManager;


    // ---------- REGISTER ----------
    @PostMapping("/register")
    public AuthResponse register(@RequestBody RegisterDTO request) {

        if (userRepo.findByEmail(request.getEmail())!=null) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setUsername(request.getUsername());
        user.setPassword_hash(passwordEncoder.encode(request.getPassword()));
        user.setRole("USER");
        user.setCreated_at(java.time.LocalDateTime.now());

        userRepo.save(user);

        UserDetailsImpl userDetails = new UserDetailsImpl(user);

        return new AuthResponse(
                jwtService.generateAccessToken(userDetails),
                jwtService.generateRefreshToken(userDetails)
        );
    }

    // ---------- LOGIN ----------

    @PostMapping("/login")
    public AuthResponse login(@RequestBody Credentials request) {

        authManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        User user = userRepo.findByEmail(request.getEmail());
        if (user == null) {
            throw new UsernameNotFoundException("User not found: " + request.getEmail());
        }




        UserDetailsImpl userDetails = new UserDetailsImpl(user);

        return new AuthResponse(
                jwtService.generateAccessToken(userDetails),
                jwtService.generateRefreshToken(userDetails)
        );
    }

    // ---------- REFRESH TOKEN ----------
    @PostMapping("/refresh")
    public AuthResponse refresh(@RequestHeader("Authorization") String header) {

        if (header == null || !header.startsWith("Bearer "))
            throw new RuntimeException("Refresh token missing");

        String refreshToken = header.substring(7);

        if (!"refresh".equals(jwtService.extractTokenType(refreshToken))) {
                throw new RuntimeException("Invalid token type");
        }
        String email = jwtService.extractEmail(refreshToken);

        User user = userRepo.findByEmail(email);
        if (user == null) {
            throw new UsernameNotFoundException("User not found: " + email);
        }

        UserDetails userDetails = new UserDetailsImpl(user);

        if (!jwtService.isTokenValid(refreshToken, userDetails)) {
            throw new RuntimeException("Invalid or expired refresh token");
        }

        return new AuthResponse(
                jwtService.generateAccessToken(userDetails),
                jwtService.generateRefreshToken(userDetails)
        );
    }

    @GetMapping("/me")
public User me(@RequestHeader("Authorization") String header) {

    if (header == null || !header.startsWith("Bearer ")) {
        throw new RuntimeException("Missing Authorization header");
    }

    String token = header.substring(7);
    String email = jwtService.extractEmail(token);

    User user = userRepo.findByEmail(email);
    if (user == null) {
        throw new UsernameNotFoundException("User not found: " + email);
    }

    UserDetailsImpl userDetails = new UserDetailsImpl(user);
    if (!jwtService.isTokenValid(token, userDetails)) {
        throw new RuntimeException("Invalid or expired token");
    }

    return user;
}

}
