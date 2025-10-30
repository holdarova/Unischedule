package com.group1.BCCBackendSpring.service;


import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.group1.BCCBackendSpring.dao.OptimizationPreferences;
import com.group1.BCCBackendSpring.repository.CourseRepository;

@Service
public class ScheduleGeneratorService {
	
	@Autowired
	CourseRepository courseRepository;
	
	
	   public void generateSchedule(String scriptPath, OptimizationPreferences preferences) {
	        try {
	        	
	        	String juliaexe = "C:\\Users\\Alex\\AppData\\Local\\Programs\\Julia-1.12.1\\bin\\julia.exe";

	        	ObjectMapper mapper = new ObjectMapper();
	        	String json = mapper.writeValueAsString(preferences);
	        	
	        	JsonNode root = mapper.readTree(json);
	        	
	        	List<Integer> excludedCourseIds =courseRepository.getIdsByCourseCodeIn(preferences.getCourse_exclusion_list());
	        	
	        	
	        	System.out.println(root.toString());
	           

	        	 List<String> command = new ArrayList<String>();
	             command.add(juliaexe);
	             command.add(scriptPath);
	             command.add(preferences.getCredits().toString());
	             String encoded = Base64.getEncoder().encodeToString(root.get("time_interval_preferences").toString().getBytes());
	             command.add(encoded);
	             command.add(preferences.getTimeslot_weight().toString());
	             String encodedSubjects = Base64.getEncoder().encodeToString(root.get("subject_preferences").toString().getBytes());
	             command.add(encodedSubjects);
	             command.add(preferences.getSubject_weight().toString());
	             String encodedProfessors = Base64.getEncoder().encodeToString(root.get("professor_preferences").toString().getBytes());
	             command.add(encodedProfessors);
	             command.add(preferences.getCampus_preference().toString());
	             command.add(preferences.getMaximum_courses_per_day().toString());
	             command.add(preferences.getLanguage_preference().toString());
	             command.add(excludedCourseIds.toString());

				for (String s : command) {
					System.out.println(s);
				}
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