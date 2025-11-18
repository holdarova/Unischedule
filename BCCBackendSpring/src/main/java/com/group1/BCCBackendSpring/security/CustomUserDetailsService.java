package com.group1.BCCBackendSpring.security;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.group1.BCCBackendSpring.model.User;
import com.group1.BCCBackendSpring.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;


@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepo;

    public CustomUserDetailsService(UserRepository userRepo) {
        this.userRepo = userRepo;
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
    	User user = userRepo.findByEmail(email);
        if (user == null) {
            throw new UsernameNotFoundException("User not found: " + email);
        }

        return new UserDetailsImpl(user);
    }
}
