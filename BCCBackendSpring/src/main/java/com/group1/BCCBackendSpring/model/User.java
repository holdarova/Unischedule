package com.group1.BCCBackendSpring.model;

import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class User{
	
	@Id 
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private  Long id;
	
	@Column(name = "username", nullable = false, unique = true)
	private String username;
	
	@Column(name = "password_hash", nullable = false)
	private String password_hash;
	
	@Column(name = "email", nullable = false, unique = true)
	private String email;
	
	@Column(name = "role", nullable = false)
	private String role;
	
	@Column(name= "created_at", nullable = false)
	private LocalDateTime created_at;
	
	@OneToMany(mappedBy = "user")
	private List<UserCourseBag> courseBag;
	
	public User() {

	}

	

	public User(Long id, String username, String password_hash, String email, String role, LocalDateTime created_at) {
		super();
		this.id = id;
		this.username = username;
		this.password_hash = password_hash;
		this.email = email;
		this.role = role;
		this.created_at = created_at;
	}

	

	public List<UserCourseBag> getCourseBag() {
		return courseBag;
	}



	public void setCourseBag(List<UserCourseBag> courseBag) {
		this.courseBag = courseBag;
	}



	public String getRole() {
		return role;
	}

	public void setRole(String role) {
		this.role = role;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getUsername() {
		return username;
	}

	public void setUsername(String username) {
		this.username = username;
	}

	public String getPassword_hash() {
		return password_hash;
	}

	public void setPassword_hash(String password_hash) {
		this.password_hash = password_hash;
	}

	public String getEmail() {
		return email;
	}

	public void setEmail(String email) {
		this.email = email;
	}

	public LocalDateTime getCreated_at() {
		return created_at;
	}

	public void setCreated_at(LocalDateTime created_at) {
		this.created_at = created_at;
	}
	
	
}