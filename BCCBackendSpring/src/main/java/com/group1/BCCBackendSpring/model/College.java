package com.group1.BCCBackendSpring.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "colleges")
public class College {
	@Id
	private Long id;

	@Column
	private String college_code;

	@Column
	private String college_name;

	public College(Long id, String college_code, String college_name) {
		this.id = id;
		this.college_code = college_code;
		this.college_name = college_name;
	}

	public College() {
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getCollege_code() {
		return college_code;
	}

	public void setCollege_code(String college_code) {
		this.college_code = college_code;
	}

	public String getCollege_name() {
		return college_name;
	}

	public void setCollege_name(String college_name) {
		this.college_name = college_name;
	}
}
