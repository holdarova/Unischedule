package com.group1.BCCBackendSpring.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="instructors")
@JsonIgnoreProperties({"hibernateLazyInitializer","handler"})
public class Instructor {

	@Id
	private Long id;
	
    @Column(name = "instructor_id")
    private Long instructor_code;
    
    @Column
    private String instructor_name;
    
    public Instructor(Long id, Long instructor_id, String instructor_name) {
    	this.id = id;
    	this.instructor_code = instructor_id;
    	this.instructor_name = instructor_name;
    }

	public Instructor() {

	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public long getInstructor_id() {
		return instructor_code;
	}

	public void setInstructor_id(long instructor_id) {
		this.instructor_code = instructor_id;
	}

	public String getInstructor_name() {
		return instructor_name;
	}

	public void setInstructor_name(String instructor_name) {
		this.instructor_name = instructor_name;
	}
	
	

}
