package com.group1.BCCBackendSpring.dto;

import java.util.List;

import com.group1.BCCBackendSpring.model.TimeOfDay;


public class SearchFilter {
	private String searchTerm;
	private String category;
	private Integer credits;
	private List<Integer> daysOfWeek;
	private Integer campus;
	private TimeOfDay timeOfDay;

	
	
	public SearchFilter(String searchTerm, String category, Integer credits, List<Integer> daysOfWeek, Integer campus,
			TimeOfDay timeOfDay) {
		super();
		this.searchTerm = searchTerm;
		this.category = category;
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