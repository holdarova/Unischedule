package com.group1.BCCBackendSpring.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "majors")
public class Major {

	@Id
	private Long id;

	@Column
	private String major_code;

	@Column
	private Long college_id;

	@Column
	private String major_name;

	public Major(Long id, String major_code, Long college_id, String major_name) {
		this.id = id;
		this.major_code = major_code;
		this.college_id = college_id;
		this.major_name = major_name;
	}

	public Major() {
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getMajor_code() {
		return major_code;
	}

	public void setMajor_code(String major_code) {
		this.major_code = major_code;
	}

	public Long getCollege_id() {
		return college_id;
	}

	public void setCollege_id(Long college_id) {
		this.college_id = college_id;
	}

	public String getMajor_name() {
		return major_name;
	}

	public void setMajor_name(String major_name) {
		this.major_name = major_name;
	}
}
