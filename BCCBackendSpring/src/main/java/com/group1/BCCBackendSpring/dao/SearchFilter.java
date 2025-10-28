package com.group1.BCCBackendSpring.dao;

import java.util.List;

public class SearchFilter {
	public String courseName;
	public String courseCode;
	public String category;
	public List<Integer> daysOfWeek;
	public Integer campus;
	
	public SearchFilter(String courseName, String courseCode, String category, List<Integer> daysOfWeek, Integer campus) {
		super();
		this.courseName = courseName;
		this.courseCode = courseCode;
		this.category = category;
		this.daysOfWeek = daysOfWeek;
		this.campus = campus;
	}

	public String getCourseName() {
		return courseName;
	}

	public void setCourseName(String courseName) {
		this.courseName = courseName;
	}

	public String getCourseCode() {
		return courseCode;
	}

	public void setCourseCode(String courseCode) {
		this.courseCode = courseCode;
	}

	public String getCategory() {
		return category;
	}

	public void setCategory(String category) {
		this.category = category;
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
	
	

	
}