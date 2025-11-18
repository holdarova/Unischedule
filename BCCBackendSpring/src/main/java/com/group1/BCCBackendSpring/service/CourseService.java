package com.group1.BCCBackendSpring.service;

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
		if (filter.getCredits() != null && filter.getCredits() <= 0) {
			filter.setCredits(null);
		}
		if (filter.getSearchTerm() != null && filter.getSearchTerm().isEmpty() || filter.getSearchTerm() == "" || filter.getSearchTerm()=="string") {
			filter.setSearchTerm(null);
		}
		if (filter.getCategory().isEmpty() || filter.getCategory() == "" || filter.getCategory()=="string") {
			filter.setCategory(null);
		}
		
		List<Course> courses = courseRepository.search(filter);
		Map<String, List<Course>> ret = new HashMap<>();
		
		for (Course c : courses) {
			if(ret.containsKey(c.getShortCourseCode())) {
				ret.get(c.getShortCourseCode()).add(c);
			} else {
				ret.put(c.getShortCourseCode(), List.of(c));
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