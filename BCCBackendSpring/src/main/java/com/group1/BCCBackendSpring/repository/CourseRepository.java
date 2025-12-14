package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.group1.BCCBackendSpring.dto.SearchFilter;
import com.group1.BCCBackendSpring.model.Course;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {
	
	@Query("""
	        SELECT c FROM Course c
	        WHERE ((:#{#f.searchTerm} IS NULL OR LOWER(c.name_english) LIKE LOWER(CONCAT('%', :#{#f.searchTerm}, '%')))
	          OR (:#{#f.searchTerm} IS NULL OR LOWER(c.course_code) LIKE LOWER(CONCAT('%', :#{#f.searchTerm}, '%')))
	          
	          OR (:#{#f.searchTerm} IS NULL 
			      OR c.instructor_id IN (
			             SELECT i.id
			             FROM Instructor i
			             WHERE LOWER(i.instructor_name) LIKE
	          LOWER(CONCAT('%', :#{#f.searchTerm}, '%')))))
	         
	          AND (:#{#f.credits} IS NULL OR c.credits LIKE LOWER(CONCAT(:#{#f.credits}, '%')) )
	          AND (:#{#f.category} IS NULL OR c.category_id = (
	                  SELECT ct.id
	                  FROM Category ct
	                  WHERE ct.category = :#{#f.category}
	              )
	          )
	          AND (:#{#f.courseLanguage} IS NULL OR c.course_language = :#{#f.courseLanguage})
	          AND (:#{#f.campus} IS NULL OR c.campus = :#{#f.campus} )
	          AND (
	              :#{#f.majorId} IS NULL
	              OR EXISTS (
	                  SELECT 1 FROM c.majors m
	                  WHERE m.id = :#{#f.majorId}
	              )
	          )
	          AND (
	              :#{#f.collegeId} IS NULL
	              OR EXISTS (
	                  SELECT 1 FROM c.majors m2
	                  WHERE m2.college_id = :#{#f.collegeId}
	              )
	          )
	          AND (
	              :#{#f.daysOfWeek} IS NULL
	              OR c.id IN (
	                  SELECT t.course_id
	                  FROM TimeRoomPlacement t
	                  WHERE t.day_of_week IN :#{#f.daysOfWeek}
	              )
	          )
		      AND (
		             :#{#f.timeOfDay} IS NULL
		             OR :#{#f.timeOfDay?.name()} = 'ALL'
		             OR c.id IN (
		                 SELECT t.course_id
		                 FROM TimeRoomPlacement t
		                 WHERE (
		                     (:#{#f.timeOfDay?.name()} = 'MORNING' AND t.start_time < '12:00:00')
		                     OR (:#{#f.timeOfDay?.name()} = 'AFTERNOON' AND t.start_time >= '12:00:00' AND t.start_time < '17:00:00')
		                     OR (:#{#f.timeOfDay?.name()} = 'EVENING' AND t.start_time >= '17:00:00')
		                 )
		             )
	     )
	    """)
	    List<Course> search(@Param("f") SearchFilter f);
		List<Course> findAll();
		@Query("SELECT c FROM Course c WHERE c.course_code = :course_code")
		Course findByCourseCode(@Param("course_code") String course_code);
		@Query("""
		        SELECT DISTINCT c FROM Course c
		        LEFT JOIN FETCH c.timeRoomPlacements trp
		        LEFT JOIN FETCH c.majors m
				LEFT JOIN FETCH c.instructor i
		        WHERE c.course_code = :course_code
		       """)
		Course findCourseWithDetails(@Param("course_code") String course_code);
		@Query("SELECT c.id FROM Course c WHERE c.course_code IN :courseCodes")
		List<Integer> getIdsByCourseCodeIn(List<String> courseCodes);
		
}
