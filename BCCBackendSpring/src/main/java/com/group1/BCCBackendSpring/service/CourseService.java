package com.group1.BCCBackendSpring.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.group1.BCCBackendSpring.dto.SearchFilter;
import com.group1.BCCBackendSpring.model.Course;
import com.group1.BCCBackendSpring.repository.CategoryRepository;
import com.group1.BCCBackendSpring.repository.CollegeRepository;
import com.group1.BCCBackendSpring.repository.CourseRepository;
import com.group1.BCCBackendSpring.repository.MajorRepository;

@Service
public class CourseService {

	@Autowired
	private CourseRepository courseRepository;
	
	@Autowired
	private CategoryRepository categoryRepository;
	
	@Autowired
	private CollegeRepository collegeRepository;
	
	@Autowired
	private MajorRepository majorRepository;
	
	
	public List<String> getAllCategories() {
		return categoryRepository.findAllCategories();
	}

	public List<Map<String, Object>> getAllColleges() {
		List<Map<String, Object>> colleges = new ArrayList<>();
		for (Object[] row : collegeRepository.findAllColleges()) {
			Map<String, Object> m = new HashMap<>();
			m.put("id", ((Number) row[0]).longValue());
			m.put("name", row[1]);
			colleges.add(m);
		}
		return colleges;
	}

	public List<Map<String, Object>> getAllMajors() {
		List<Map<String, Object>> majors = new ArrayList<>();
		for (Object[] row : majorRepository.findAllMajors()) {
			Map<String, Object> m = new HashMap<>();
			m.put("id", ((Number) row[0]).longValue());
			m.put("name", row[1]);
			majors.add(m);
		}
		return majors;
	}
	
	public Map<String, List<Course>> getCoursesByFilter(SearchFilter filter) {
		
	    if (filter.getCampus()==null || filter.getCampus()<=0|| filter.getCampus()>3) {
	    	filter.setCampus(null);
	    }
	    
		if (filter.getDaysOfWeek()!=null && ((filter.getDaysOfWeek().size()==1 && filter.getDaysOfWeek().get(0)==0) || filter.getDaysOfWeek().isEmpty())) {
			filter.setDaysOfWeek(null);
		}
		if (filter.getCredits() != null && filter.getCredits() <= 0) {
			filter.setCredits(null);
		}
		if (filter.getCollegeId()!=null && filter.getCollegeId()<=0) {
			filter.setCollegeId(null);
		}
		if (filter.getMajorId()!=null && filter.getMajorId()<=0) {
			filter.setMajorId(null);
		}
		if (filter.getSearchTerm() != null && (filter.getSearchTerm().isEmpty() || filter.getSearchTerm().equals("") || filter.getSearchTerm().equals("string"))) {
			filter.setSearchTerm(null);
		}
		if (filter.getCategory() == null || filter.getCategory().isEmpty() || filter.getCategory().equals("") || filter.getCategory().equals("string")) {
			filter.setCategory(null);
		}
		if (filter.getCourseLanguage()!=null && filter.getCourseLanguage().isEmpty()) {
			filter.setCourseLanguage(null);
		}
		
		List<Course> courses = courseRepository.search(filter);
		Map<String, List<Course>> ret = new HashMap<>();

		for (Course c : courses) {
			ret.computeIfAbsent(c.getShortCourseCode(), k -> new ArrayList<>()).add(c);
		}
		return ret;
		
	}
	
	public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }
	
	public Course getCourseByCode(String course_code) {
		return courseRepository.findCourseWithDetails(course_code);
	}
}
