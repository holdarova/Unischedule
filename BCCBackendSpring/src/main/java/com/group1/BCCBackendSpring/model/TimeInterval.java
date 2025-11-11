package com.group1.BCCBackendSpring.model;


public class TimeInterval{
	
	private Integer dayOfWeek;
	private String startTime;
	private String endTime;
	private Integer preference;
	
	public TimeInterval() {

	}


	public Integer getPreference() {
		return preference;
	}



	public void setPreference(Integer preference) {
		this.preference = preference;
	}



	public TimeInterval(Integer dayOfWeek, String startTime, String endTime, Integer preference) {
		super();
		this.dayOfWeek = dayOfWeek;
		this.startTime = startTime;
		this.endTime = endTime;
		this.preference = preference;
	}



	public Integer getDayOfWeek() {
		return dayOfWeek;
	}

	public void setDayOfWeek(Integer dayOfWeek) {
		this.dayOfWeek = dayOfWeek;
	}

	public String getStartTime() {
		return startTime;
	}

	public void setStartTime(String startTime) {
		this.startTime = startTime;
	}

	public String getEndTime() {
		return endTime;
	}

	public void setEndTime(String endTime) {
		this.endTime = endTime;
	}
	
}