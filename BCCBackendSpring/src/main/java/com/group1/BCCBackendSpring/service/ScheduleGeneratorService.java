package com.group1.BCCBackendSpring.service;


import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.group1.BCCBackendSpring.dto.OptimizationPreferences;
import com.group1.BCCBackendSpring.model.CategoryPreference;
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
	
	
	   public void generateSchedule(OptimizationPreferences preferences) {
	        try {
	        	ObjectMapper mapper = new ObjectMapper();
	        	String json = mapper.writeValueAsString(preferences);
	        	
	        	JsonNode root = mapper.readTree(json);
	        	
	        	List<Integer> excludedCourseIds =courseRepository.getIdsByCourseCodeIn(preferences.getCourse_exclusion_list());
	        	
	        		           

	        	 List<String> command = new ArrayList<String>();
	             command.add(juliaExecutable);
	             command.add(juliaScriptPath);
	             command.add(preferences.getCredits().toString());
	             
	             
	             //Time interval preferences formatting
	             //Format "[dayofwek,minuteFrom9am]":preference
	             Map<String,Integer> formattedTimeIntervalPreferences = new HashMap<String,Integer>();
	             
	             for (TimeInterval interval : preferences.getTime_interval_preferences()) {
					ZonedDateTime startDateTime = ZonedDateTime.parse("2023-01-02T" + interval.getStartTime() + ":00Z");
					ZonedDateTime endDateTime = ZonedDateTime.parse("2023-01-02T" + interval.getEndTime() + ":00Z");
					int startMinutesFrom9am = (startDateTime.getHour() - 9) * 60 + startDateTime.getMinute();
					int endMinutesFrom9am = (endDateTime.getHour() - 9) * 60 + endDateTime.getMinute();
					
					for (int i = 0; i < endMinutesFrom9am - startMinutesFrom9am; i++) {
						String key = "[" + interval.getDayOfWeek() + "," + (startMinutesFrom9am + i) + "]";
						formattedTimeIntervalPreferences.put(key,
								interval.getPreference());
					}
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
	             command.add(preferences.getMajor());

		
	        	ProcessBuilder pb = new ProcessBuilder(command);
	            pb.redirectErrorStream(true); 
	            Process process = pb.start();

	            try (BufferedReader reader = new BufferedReader(
	                    new InputStreamReader(process.getInputStream()))) {
	                String line;
	                while ((line = reader.readLine()) != null) {
	                    System.out.println(line);
	                }
	            }

	            int exitCode = process.waitFor();
	            System.out.println("Proceso Julia terminó con código: " + exitCode);

	        } catch (Exception e) {
	            e.printStackTrace();
	        }
	    }
	

}
