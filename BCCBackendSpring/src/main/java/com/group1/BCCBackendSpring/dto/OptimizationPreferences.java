package com.group1.BCCBackendSpring.dto;

import java.util.List;

import com.group1.BCCBackendSpring.model.CategoryPreference;
import com.group1.BCCBackendSpring.model.ProfessorPreference;
import com.group1.BCCBackendSpring.model.TimeInterval;

public class OptimizationPreferences{
		
	private Integer credits;

	private Integer major_credits;
	
	private List<TimeInterval> time_interval_preferences;
	
	private Integer timeslot_weight;
	
	private List<CategoryPreference> category_preferences;
	
	private Integer subject_weight;
	
	private List<ProfessorPreference> professor_preferences;
	
	private Integer campus_preference;
	
	private Integer maximum_courses_per_day;
	
	private Integer language_preference;
	
	private List<String> course_exclusion_list;
	
	private Integer major_id;
	
	public OptimizationPreferences() {

	}

	public Integer getCredits() {
		return credits;
	}

	public void setCredits(Integer credits) {
		this.credits = credits;
	}


		public Integer getMajorCredits() {
		return major_credits;
	}

	public void setMajorCredits(Integer major_credits) {
		this.major_credits = major_credits;
	}


	public Integer getTimeslot_weight() {
		return timeslot_weight;
	}

	public void setTimeslot_weight(Integer timeslot_weight) {
		this.timeslot_weight = timeslot_weight;
	}


	
	public List<TimeInterval> getTime_interval_preferences() {
		return time_interval_preferences;
	}

	public void setTime_interval_preferences(List<TimeInterval> time_interval_preferences) {
		this.time_interval_preferences = time_interval_preferences;
	}

	

	public List<ProfessorPreference> getProfessor_preferences() {
		return professor_preferences;
	}

	public void setProfessor_preferences(List<ProfessorPreference> professor_preferences) {
		this.professor_preferences = professor_preferences;
	}

	public Integer getSubject_weight() {
		return subject_weight;
	}

	public void setSubject_weight(Integer subject_weight) {
		this.subject_weight = subject_weight;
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

	public List<CategoryPreference> getCategory_preferences() {
		return category_preferences;
	}

	public void setCategory_preferences(List<CategoryPreference> category_preferences) {
		this.category_preferences = category_preferences;
	}

	public Integer getMajorID() {
		return major_id;
	}

	public void setMajorID(Integer major_id) {
		this.major_id = major_id;
	}

	

	public OptimizationPreferences(Integer credits, Integer major_credits, List<TimeInterval> time_interval_preferences,
			Integer timeslot_weight, List<CategoryPreference> category_preferences, Integer subject_weight,
			List<ProfessorPreference> professor_preferences, Integer campus_preference, Integer maximum_courses_per_day,
			Integer language_preference, List<String> course_exclusion_list, Integer major_id) {
		super();
		this.credits = credits;
		this.major_credits = major_credits;
		this.time_interval_preferences = time_interval_preferences;
		this.timeslot_weight = timeslot_weight;
		this.category_preferences = category_preferences;
		this.subject_weight = subject_weight;
		this.professor_preferences = professor_preferences;
		this.campus_preference = campus_preference;
		this.maximum_courses_per_day = maximum_courses_per_day;
		this.language_preference = language_preference;
		this.course_exclusion_list = course_exclusion_list;
		this.major_id = major_id;
	}
	
	

	public String getMajor() {
		return major;
	}

	public void setMajor(String major) {
		this.major = major;
	}

	@Override
	public String toString() {
		return "OptimizationPreferences [credits=" + credits + ", time_interval_preferences="
				+ time_interval_preferences + ", timeslot_weight=" + timeslot_weight + ", category_preferences="
				+ category_preferences + ", subject_weight=" + subject_weight + ", professor_preferences="
				+ professor_preferences + ", campus_preference=" + campus_preference + ", maximum_courses_per_day="
				+ maximum_courses_per_day + ", language_preference=" + language_preference + ", course_exclusion_list="
				+ course_exclusion_list + "]";
	}

	

	
	
	
	
	
}