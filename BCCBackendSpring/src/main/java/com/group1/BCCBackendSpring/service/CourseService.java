package com.group1.BCCBackendSpring.service;

import java.util.List;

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
	
	public List<Course> getCoursesByFilter(SearchFilter filter) {
		
	    if (filter.getCampus()<=0|| filter.getCampus()>3) {
	    	filter.setCampus(null);
	    }
	    
		if (filter.getDaysOfWeek().size()==1 && filter.getDaysOfWeek().get(0)==0|| filter.getDaysOfWeek().isEmpty()) {
			filter.setDaysOfWeek(null);
		}
		if (filter.getCourseName().isEmpty()|| filter.getCourseName() == ""||filter.getCourseName().contains(";")) {
			filter.setCourseName(null);
		}
		if (filter.getCourseCode().isEmpty() || filter.getCourseCode() == ""||filter.getCourseCode().contains(";")) {
			filter.setCourseCode(null);
		}
		if (filter.getCategory().isEmpty() || filter.getCategory() == "") {
			filter.setCategory(null);
		}
		return courseRepository.search(filter);
	}
	
	public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }
	
	public Course getCourseByCode(String course_code) {
		return courseRepository.findByCourseCode(course_code);
	}
}