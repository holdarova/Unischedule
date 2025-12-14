package com.group1.BCCBackendSpring.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.group1.BCCBackendSpring.dto.OptimizationPreferences;
import com.group1.BCCBackendSpring.dto.SearchFilter;
import com.group1.BCCBackendSpring.model.Course;
import com.group1.BCCBackendSpring.service.CourseService;
import com.group1.BCCBackendSpring.service.ScheduleGeneratorService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;

@RestController
@RequestMapping("/courses")
public class CourseController {	
	
	@Autowired
	private CourseService courseService;
	
	@Autowired
	private ScheduleGeneratorService scheduleGeneratorService;
	
	@SecurityRequirement(name="accessToken")
	@Operation(summary = "Get all course categories", description = "Retrieve a list of all course categories available in the system.")
	@GetMapping("/categories")
	public List<String> getAllCategories() {
		return courseService.getAllCategories();
	}
	
	@Operation(summary = "Get all colleges", description = "Retrieve a list of all colleges.")
	@GetMapping("/colleges")
	public List<Map<String, Object>> getAllColleges() {
		return courseService.getAllColleges();
	}
	
	@Operation(summary = "Get all majors", description = "Retrieve a list of all majors.")
	@GetMapping("/majors")
	public List<Map<String, Object>> getAllMajors() {
		return courseService.getAllMajors();
	}
	
	
	@Operation(summary = "Get all courses matching the filter", description= "Retrieve a list of courses that match the provided search filter criteria.")
	@PostMapping("/search")
	public Map<String,List<Course>> getCoursesByFilter(@RequestBody SearchFilter filter) {
		return courseService.getCoursesByFilter(filter);
	}
	
	@Operation(summary = "Get all courses", description= "Retrieve a list of all courses available in the system.")
	@GetMapping("/all")
	public List<Course> getAllCourses() {
		return courseService.getAllCourses();
	}
	
	@Operation(summary="Get information about a course by course code", description="Retrieve detailed information about a specific course using its unique course code.")
	@GetMapping("/{course_code}")
	public Course getCourseById(@PathVariable String course_code) {
		return courseService.getCourseByCode(course_code);
	}
	
	@Operation(summary= "Generate schedule based on preferences", description="Generate a optimized course schedule based on user-defined preferences and constraints.")
	@PostMapping("/generate")
	public List<Course[]> generateSchedule(@RequestBody OptimizationPreferences preferences) {        
		List<Course[]> courses = scheduleGeneratorService.generateSchedule(preferences);
		return courses;
	}
}

