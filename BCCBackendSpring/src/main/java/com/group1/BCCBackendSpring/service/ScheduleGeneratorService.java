package com.group1.BCCBackendSpring.service;


import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.group1.BCCBackendSpring.dto.OptimizationPreferences;
import com.group1.BCCBackendSpring.model.CategoryPreference;
import com.group1.BCCBackendSpring.model.Course;
import com.group1.BCCBackendSpring.model.ProfessorPreference;
import com.group1.BCCBackendSpring.model.TimeInterval;
import com.group1.BCCBackendSpring.repository.CourseRepository;

@Service
public class ScheduleGeneratorService {
	
	@Autowired
	CourseRepository courseRepository;

	@Value("${julia.bin:/usr/local/bin/julia}")
	private String juliaExecutable;

	@Value("${julia.script:/app/Optimisation_program.jl}")
	private String juliaScriptPath;

	

		
		
		public Course[] parseSolutionString(String solutionString) {
	        String[] courseCodes = solutionString.split("	");
			Course[] solution_courses = new Course[courseCodes.length];
			for (int i = 0; i < courseCodes.length; i++) {
				solution_courses[i] = courseRepository.findByCourseCode(courseCodes[i]);
			}
			return solution_courses;
	    }

	   	public List<Course[]> generateSchedule(OptimizationPreferences preferences) {
	        try {
				System.out.println("Generating schedule");
	        	ObjectMapper mapper = new ObjectMapper();
	        	String json = mapper.writeValueAsString(preferences);
	        	
	        	JsonNode root = mapper.readTree(json);
	        	
	        	List<Integer> excludedCourseIds =courseRepository.getIdsByCourseCodeIn(preferences.getCourse_exclusion_list());
	        	
	        		           

	        	 List<String> command = new ArrayList<String>();
	             command.add(juliaExecutable);
	             // Ensure the custom sysimage and project are used to avoid first-use compilation overhead
	             command.add("-Jjulia_env/sys.so");
	             command.add("--project=/app/julia_env");
	             command.add(juliaScriptPath);
	             command.add(preferences.getCredits().toString());
	             command.add(preferences.getMajor_credits().toString());
	             
	             //Time interval preferences formatting
	             //Format "[dayofwek,minuteFrom9am]":preference
	             Map<String,Integer> formattedTimeIntervalPreferences = new HashMap<String,Integer>();
	             
	             for (TimeInterval interval : preferences.getTime_interval_preferences()) {
					if(interval.getDayOfWeek() == -1) { // Special case for -1 (online courses)
						String key = "[-1,-1]";
						formattedTimeIntervalPreferences.put(key, interval.getPreference());
					}

					ZonedDateTime startDateTime = ZonedDateTime.parse("2023-01-02T" + interval.getStartTime() + ":00Z");
					ZonedDateTime endDateTime = ZonedDateTime.parse("2023-01-02T" + interval.getEndTime() + ":00Z");
					int startMinutesFrom9am = (startDateTime.getHour() - 9) * 60 + startDateTime.getMinute();
					int endMinutesFrom9am = (endDateTime.getHour() - 9) * 60 + endDateTime.getMinute();
					
					for (int i = 0; i < endMinutesFrom9am - startMinutesFrom9am; i++) {
						String key = "[" + interval.getDayOfWeek() + "," + (startMinutesFrom9am + i) + "]";
						formattedTimeIntervalPreferences.put(key,
								interval.getPreference());
					}
					formattedTimeIntervalPreferences.put("[-1,-1]", 1); // Online courses preference (set to 1 by default)
				 }
	             
	             String jsonTimeIntervals = mapper.writeValueAsString(formattedTimeIntervalPreferences);
	             String encodedTimeIntervals = Base64.getEncoder().encodeToString(jsonTimeIntervals.getBytes());
	             command.add(encodedTimeIntervals);
	            
	             command.add(preferences.getTimeslot_weight().toString());
	             
	             //Subject preferences formatting
	             Map<String,Integer> formattedCategoryPreferences = new HashMap<String,Integer>();
	             for (CategoryPreference preference : preferences.getCategory_preferences()) {
						formattedCategoryPreferences.put(preference.getCategory(),
								preference.getPreference());
				 }
	             String encodedSubjects = Base64.getEncoder().encodeToString(root.get("category_preferences").toString().getBytes());
	             command.add(encodedSubjects);
	             
	             command.add(preferences.getSubject_weight().toString());
	            
	             //Professor preferences formatting
	             Map<String,Integer> formattedProfessorPreferences = new HashMap<String,Integer>();
	             for (ProfessorPreference preference : preferences.getProfessor_preferences()) {
	            	 formattedProfessorPreferences.put(preference.getProfessorId().toString(),preference.getPreference());
	             }
	             String encodedProfessors = Base64.getEncoder().encodeToString(root.get("professor_preferences").toString().getBytes());
	             command.add(encodedProfessors);
	             
	             command.add(preferences.getCampus_preference().toString());
	             command.add(preferences.getMaximum_courses_per_day().toString());
	             command.add(preferences.getLanguage_preference().toString());
	             command.add(excludedCourseIds.toString());
	             command.add(preferences.getMajor_id().toString());
				
				System.out.println("Executing Julia script now");
	        	ProcessBuilder pb = new ProcessBuilder(command);
	            pb.redirectErrorStream(true); 
	            Process process = pb.start();
				 System.out.println("Julia script started");
	            try (BufferedReader reader = new BufferedReader(
	                    new InputStreamReader(process.getInputStream()))) {
	                String line;
	                while ((line = reader.readLine()) != null) {
	                    System.out.println(line);
	                }
	            }

	            int exitCode = process.waitFor();
	            System.out.println("Process returned with exit code: " + exitCode);
				if (exitCode != 0) {
					// Handle error
					System.err.println("Julia script execution failed with exit code: " + exitCode);
				}
				List<String> lines = Files.readAllLines(Paths.get("optimal_courses.txt"));
				List<Course[]> all_solutions = new ArrayList<>();
				for (String line : lines) {
					String solution_string = line;
					System.out.println("Solution: " + solution_string);
					Course[] solution_courses = parseSolutionString(solution_string);
					all_solutions.add(solution_courses);
				}
				return all_solutions; // Return the list of solutions as needed

	        } catch (Exception e) {
	            e.printStackTrace();
	        }
			return List.of();
	    }
	

}
