package com.group1.BCCBackendSpring.model;



public class CategoryPreference{
	
	
	private String category;
	private Integer preference;
	public String getCategory() {
		return category;
	}
	public void setCategory(String category) {
		this.category = category;
	}
	public Integer getPreference() {
		return preference;
	}
	public void setPreference(Integer preference) {
		this.preference = preference;
	}
	public CategoryPreference(String category, Integer preference) {
		super();
		this.category = category;
		this.preference = preference;
	}

	
}