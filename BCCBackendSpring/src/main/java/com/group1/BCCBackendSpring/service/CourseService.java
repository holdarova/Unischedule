package com.group1.BCCBackendSpring.service;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.group1.BCCBackendSpring.dto.SearchFilter;
import com.group1.BCCBackendSpring.model.Course;
import com.group1.BCCBackendSpring.repository.CategoryRepository;
import com.group1.BCCBackendSpring.repository.CourseRepository;

@Service
public class CourseService {

	@Autowired
	private CourseRepository courseRepository;
	
	@Autowired
	private CategoryRepository categoryRepository;
	
	
	public List<String> getAllCategories() {
		return categoryRepository.findAllTags();
	}
	
	public Map<String, List<Course>> getCoursesByFilter(SearchFilter filter) {
		
	    if (filter.getCampus()<=0|| filter.getCampus()>3) {
	    	filter.setCampus(null);
	    }
	    
		if (filter.getDaysOfWeek().size()==1 && filter.getDaysOfWeek().get(0)==0|| filter.getDaysOfWeek().isEmpty()) {
			filter.setDaysOfWeek(null);
		}
		List <String> validCredits = List.of("1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17","18","19","20");
		if (filter.getCredits() != null && (!validCredits.contains(filter.getCredits()))) {
			filter.setCredits(null);
		}
		if (filter.getSearchTerm() == null 
			    || filter.getSearchTerm().trim().isEmpty()
			    || filter.getSearchTerm().equalsIgnoreCase("string")
			    || filter.getSearchTerm().contains(";")) {
			    filter.setSearchTerm(null);
		}
		if (filter.getCategory() == null 
			    || filter.getCategory().trim().isEmpty()
			    || filter.getCategory().equalsIgnoreCase("string")) {
			    filter.setCategory(null);
		}
		if (filter.getTimeOfDay() != null
				&& !(filter.getTimeOfDay().equals("MORNING") || filter.getTimeOfDay().equals("AFTERNOON") || filter.getTimeOfDay().equals("EVENING"))) {
			filter.setTimeOfDay(null);
		}
		
	
		LocalTime morningEnd = LocalTime.of(12, 0);
		LocalTime afternoonEnd = LocalTime.of(17, 0);
		List<Course> courses = courseRepository.search(filter, morningEnd, afternoonEnd);
		Map<String, List<Course>> ret = new HashMap<>();
		
		for (Course c : courses) {
			if(ret.containsKey(c.getShortCourseCode())) {
				ret.get(c.getShortCourseCode()).add(c);
			} else {
				ret.put(c.getShortCourseCode(),new ArrayList<>());
				ret.get(c.getShortCourseCode()).add(c);
			}
		}
		return ret;
		
	}
	
	public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }
	
	public Course getCourseByCode(String course_code) {
		return courseRepository.findByCourseCode(course_code);
	}
}