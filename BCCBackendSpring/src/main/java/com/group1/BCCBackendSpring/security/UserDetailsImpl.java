package com.group1.BCCBackendSpring.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.group1.BCCBackendSpring.model.User;

import java.util.Collection;
import java.util.List;

public class UserDetailsImpl implements UserDetails {

    /**
	 * 
	 */
	private static final long serialVersionUID = 1L;
	
	private final User user;

    public UserDetailsImpl(User user) {
        this.user = user;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        // Suponiendo que tu entidad tiene un campo String role = "USER" o "ADMIN"
        return List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole()));
    }

    @Override
    public String getPassword() {
        return user.getPassword_hash(); // adapta el nombre según tu entidad
    }

    @Override
    public String getUsername() {
        return user.getEmail(); // o user.getUsername()
    }

    @Override
    public boolean isAccountNonExpired() {
        return true; // cambia si más adelante manejas expiración de cuentas
    }

    @Override
    public boolean isAccountNonLocked() {
        return true; // cambia si manejas bloqueos
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true; // cambia si manejas expiración de contraseñas
    }

    @Override
    public boolean isEnabled() {
        return true; // cambia si tienes un campo "enabled"
    }

    public User getUserEntity() {
        return user;
    }
}
