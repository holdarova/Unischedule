package com.group1.BCCBackendSpring.dto;


public class TimeIntervalPreference{

    private Integer day_of_week;
    private String start_time;
    private String end_time;
    private Integer preference_level;
    
    public TimeIntervalPreference(Integer day_of_week, String start_time, String end_time, Integer preference_level) {
        super();
        this.day_of_week = day_of_week;
        this.start_time = start_time;
        this.end_time = end_time;
        this.preference_level = preference_level;
    
    }

	public Integer getDay_of_week() {
		return day_of_week;
	}

	public void setDay_of_week(Integer day_of_week) {
		this.day_of_week = day_of_week;
	}

	public String getStart_time() {
		return start_time;
	}

	public void setStart_time(String start_time) {
		this.start_time = start_time;
	}

	public String getEnd_time() {
		return end_time;
	}

	public void setEnd_time(String end_time) {
		this.end_time = end_time;
	}

	public Integer getPreference_level() {
		return preference_level;
	}

	public void setPreference_level(Integer preference_level) {
		this.preference_level = preference_level;
	}   
    
	public String toString() {
		return "TimeIntervalPreference [day_of_week=" + day_of_week + ", start_time=" + start_time + ", end_time="
				+ end_time + ", preference_level=" + preference_level + "]";
	}
    
    
}