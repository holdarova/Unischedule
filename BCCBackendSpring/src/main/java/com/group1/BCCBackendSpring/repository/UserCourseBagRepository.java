package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.group1.BCCBackendSpring.model.Course;
import com.group1.BCCBackendSpring.model.User;
import com.group1.BCCBackendSpring.model.UserCourseBag;

public interface UserCourseBagRepository
        extends JpaRepository<UserCourseBag, Long> {

	List<UserCourseBag> findByUser(User user);
	
	boolean existsByUserAndCourse(User user, Course course);
	
	void deleteByUserAndCourse(User user, Course course);
	
}