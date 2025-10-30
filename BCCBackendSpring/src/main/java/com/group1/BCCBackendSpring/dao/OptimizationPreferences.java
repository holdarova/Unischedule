package com.group1.BCCBackendSpring.dao;

import java.util.List;
import java.util.Map;

public class OptimizationPreferences{
		
	public Integer credits;
	
	public Map<String,Integer> time_interval_preferences;
	
	public Integer timeslot_weight;
	
	public Map<String,Integer> subject_preferences;
	
	public Integer subject_weight;
	
	public Map<String,Integer> professor_preferences;
	
	public Integer campus_preference;
	
	public Integer maximum_courses_per_day;
	
	public Integer language_preference;
	
	public List<String> course_exclusion_list;
	
	public OptimizationPreferences() {

	}

	public Integer getCredits() {
		return credits;
	}

	public void setCredits(Integer credits) {
		this.credits = credits;
	}

	public Map<String, Integer> getTime_interval_preferences() {
		return time_interval_preferences;
	}

	public void setTime_interval_preferences(Map<String, Integer> time_interval_preferences) {
		this.time_interval_preferences = time_interval_preferences;
	}

	public Integer getTimeslot_weight() {
		return timeslot_weight;
	}

	public void setTimeslot_weight(Integer timeslot_weight) {
		this.timeslot_weight = timeslot_weight;
	}

	public Map<String, Integer> getCourse_preferences() {
		return subject_preferences;
	}

	public void setCourse_preferences(Map<String, Integer> course_preferences) {
		this.subject_preferences = course_preferences;
	}

	public Integer getSubject_weight() {
		return subject_weight;
	}

	public void setSubject_weight(Integer subject_weight) {
		this.subject_weight = subject_weight;
	}

	public Map<String, Integer> getProfessor_preferences() {
		return professor_preferences;
	}

	public void setProfessor_preferences(Map<String, Integer> professor_preferences) {
		this.professor_preferences = professor_preferences;
	}

	public Integer getCampus_preference() {
		return campus_preference;
	}

	public void setCampus_preference(Integer campus_preference) {
		this.campus_preference = campus_preference;
	}

	public Integer getMaximum_courses_per_day() {
		return maximum_courses_per_day;
	}

	public void setMaximum_courses_per_day(Integer maximum_courses_per_day) {
		this.maximum_courses_per_day = maximum_courses_per_day;
	}

	public Integer getLanguage_preference() {
		return language_preference;
	}

	public void setLanguage_preference(Integer language_preference) {
		this.language_preference = language_preference;
	}

	public List<String> getCourse_exclusion_list() {
		return course_exclusion_list;
	}

	public void setCourse_exclusion_list(List<String> course_exclusion_list) {
		this.course_exclusion_list = course_exclusion_list;
	}

	@Override
	public String toString() {
		return "OptimizationPreferences [credits=" + credits + ", time_interval_preferences="
				+ time_interval_preferences + ", timeslot_weight=" + timeslot_weight + ", course_preferences="
				+ subject_preferences + ", subject_weight=" + subject_weight + ", professor_preferences="
				+ professor_preferences + ", campus_preference=" + campus_preference + ", maximum_courses_per_day="
				+ maximum_courses_per_day + ", language_preference=" + language_preference + ", course_exclusion_list="
				+ course_exclusion_list + "]";
	}

	
	
	
	
	
}