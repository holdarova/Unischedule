package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.group1.BCCBackendSpring.dao.SearchFilter;
import com.group1.BCCBackendSpring.model.Course;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {
	
	@Query("""
	        SELECT c FROM Course c
	        WHERE (:#{#f.courseName} IS NULL OR LOWER(c.name_english) LIKE LOWER(CONCAT('%', :#{#f.courseName}, '%')))
	          AND (:#{#f.courseCode} IS NULL OR LOWER(c.course_code) LIKE LOWER(CONCAT('%', :#{#f.courseCode}, '%')))
	          AND (:#{#f.category} IS NULL OR c.tag_id = (
	                  SELECT t.id
	                  FROM Tag t
	                  WHERE t.tag = :#{#f.category}
	              )
	          )
	          AND (:#{#f.campus} IS NULL OR c.campus = :#{#f.campus} )
	          AND (
	              :#{#f.daysOfWeek} IS NULL
	              OR c.id IN (
	                  SELECT t.course_id
	                  FROM TimeRoomPlacement t
	                  WHERE t.day_of_week IN :#{#f.daysOfWeek}
	              )
	          )
	    """)
	    List<Course> search(@Param("f") SearchFilter f);
		List<Course> findAll();
		@Query("SELECT c FROM Course c WHERE c.course_code = :course_code")
		Course findByCourseCode(String course_code);
		@Query("SELECT c.id FROM Course c WHERE c.course_code IN :courseCodes")
		List<Integer> getIdsByCourseCodeIn(List<String> courseCodes);
	
}