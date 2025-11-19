package com.group1.BCCBackendSpring.repository;

import java.time.LocalTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.group1.BCCBackendSpring.dto.SearchFilter;
import com.group1.BCCBackendSpring.model.Course;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {
	
	
	LocalTime morningEnd = LocalTime.of(12, 0);
	LocalTime afternoonEnd = LocalTime.of(17, 0);
	@Query("""
			
			SELECT c FROM Course c
			WHERE 
			    (
			        (:#{#f.searchTerm} IS NULL 
			         OR LOWER(c.name_english) LIKE LOWER(CONCAT('%', :#{#f.searchTerm}, '%'))
			         OR LOWER(c.course_code) LIKE LOWER(CONCAT('%', :#{#f.searchTerm}, '%'))
			         OR c.instructor_id IN (
			                SELECT i.id
			                FROM Instructor i
			                WHERE LOWER(i.instructor_name) LIKE LOWER(CONCAT('%', :#{#f.searchTerm}, '%'))
			           )
			        )
			    )
			    
			AND (
			        :#{#f.credits} IS NULL 
			        OR FUNCTION('SUBSTRING_INDEX', c.credits, '(', 1) = CONCAT(:#{#f.credits}, '')
			    )
			
			AND (
			        :#{#f.category} IS NULL
			        OR c.tag_id = (
			                SELECT t.id 
			                FROM Tag t 
			                WHERE t.tag = :#{#f.category}
			          )
			    )
			
			AND (
			        :#{#f.campus} IS NULL 
			        OR c.campus = :#{#f.campus}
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
			        OR LOWER(:#{#f.timeOfDay}) = 'ALL'
			        OR c.id IN (
			                SELECT t.course_id
			                FROM TimeRoomPlacement t
			                WHERE
			                      (
			                            (LOWER(:#{#f.timeOfDay}) = 'MORNING'
			                             AND FUNCTION('TIME_TO_SEC', t.start_time) < 43200)
			                         OR (LOWER(:#{#f.timeOfDay}) = 'AFTERNOON'
			                             AND FUNCTION('TIME_TO_SEC', t.start_time) >= 43200
			                             AND FUNCTION('TIME_TO_SEC', t.start_time) < 61200)
			                         OR (LOWER(:#{#f.timeOfDay}) = 'EVENING'
			                             AND FUNCTION('TIME_TO_SEC', t.start_time) >= 61200)
			                      )
			            )
			    )

			""")
	    List<Course> search(@Param("f") SearchFilter f, @Param("morningEnd") LocalTime morningEnd, @Param("afternoonEnd") LocalTime afternoonEnd);
		List<Course> findAll();
		@Query("SELECT c FROM Course c WHERE c.course_code = :course_code")
		Course findByCourseCode(String course_code);
		@Query("SELECT c.id FROM Course c WHERE c.course_code IN :courseCodes")
		List<Integer> getIdsByCourseCodeIn(List<String> courseCodes);
	
}