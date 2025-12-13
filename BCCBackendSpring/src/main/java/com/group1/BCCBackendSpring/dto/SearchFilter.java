package com.group1.BCCBackendSpring.dto;

import java.util.List;

import com.group1.BCCBackendSpring.model.TimeOfDay;

public class SearchFilter {
	private String searchTerm;
	private String category;
	private Long collegeId;
	private Long majorId;
	private String courseLanguage;
	private Integer credits;
	private List<Integer> daysOfWeek;
	private Integer campus;
	private TimeOfDay timeOfDay;
	
	public SearchFilter() {}

	public SearchFilter(String searchTerm, String category, Long collegeId, Long majorId, Integer credits, List<Integer> daysOfWeek, Integer campus, String courseLanguage,
						TimeOfDay timeOfDay) {
		this.searchTerm = searchTerm;
		this.category = category;
		this.collegeId = collegeId;
		this.majorId = majorId;
		this.courseLanguage = courseLanguage;
		this.credits = credits;
		this.daysOfWeek = daysOfWeek;
		this.campus = campus;
		this.timeOfDay = timeOfDay;
	}


	public String getSearchTerm() {
		return searchTerm;
	}


	public void setSearchTerm(String searchTerm) {
		this.searchTerm = searchTerm;
	}


	public String getCategory() {
		return category;
	}


	public void setCategory(String category) {
		this.category = category;
	}

	public Long getCollegeId() {
		return collegeId;
	}

	public void setCollegeId(Long collegeId) {
		this.collegeId = collegeId;
	}

	public Long getMajorId() {
		return majorId;
	}

	public void setMajorId(Long majorId) {
		this.majorId = majorId;
	}

	public String getCourseLanguage() {
		return courseLanguage;
	}

	public void setCourseLanguage(String courseLanguage) {
		this.courseLanguage = courseLanguage;
	}


	public Integer getCredits() {
		return credits;
	}


	public void setCredits(Integer credits) {
		this.credits = credits;
	}


	public List<Integer> getDaysOfWeek() {
		return daysOfWeek;
	}


	public void setDaysOfWeek(List<Integer> daysOfWeek) {
		this.daysOfWeek = daysOfWeek;
	}


	public Integer getCampus() {
		return campus;
	}


	public void setCampus(Integer campus) {
		this.campus = campus;
	}


	public TimeOfDay getTimeOfDay() {
		return timeOfDay;
	}


	public void setTimeOfDay(TimeOfDay timeOfDay) {
		this.timeOfDay = timeOfDay;
	}
	
	
	
	
	
}
