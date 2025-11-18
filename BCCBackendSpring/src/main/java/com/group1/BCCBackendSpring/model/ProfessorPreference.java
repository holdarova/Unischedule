package com.group1.BCCBackendSpring.model;


public class ProfessorPreference{
	
	private Integer professorId;
	private Integer preference;
	public ProfessorPreference(Integer professorId, Integer preference) {
		super();
		this.professorId = professorId;
		this.preference = preference;
	}
	
	public ProfessorPreference() {

	}

	public Integer getProfessorId() {
		return professorId;
	}

	public void setProfessorId(Integer professorId) {
		this.professorId = professorId;
	}

	public Integer getPreference() {
		return preference;
	}

	public void setPreference(Integer preference) {
		this.preference = preference;
	}
	
}