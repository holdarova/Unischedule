package com.group1.BCCBackendSpring.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.group1.BCCBackendSpring.model.Course;
import com.group1.BCCBackendSpring.model.User;
import com.group1.BCCBackendSpring.model.UserCourseBag;
import com.group1.BCCBackendSpring.repository.CourseRepository;
import com.group1.BCCBackendSpring.repository.UserCourseBagRepository;

@Service
public class CourseBagService {

    @Autowired
    private UserCourseBagRepository bagRepository;

    @Autowired
    private CourseRepository courseRepository;

    // -------- GET: cursos del usuario --------
    @Transactional(readOnly = true)
    public List<Course> getCoursesByUser(User user) {

        List<UserCourseBag> bags = bagRepository.findByUser(user);

        return bags.stream()
                .map(UserCourseBag::getCourse)
                .toList();
    }

    // -------- POST: añadir curso --------
    @Transactional
    public void addCourse(User user, Long courseId) {

        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new RuntimeException("Course not found"));

        if (bagRepository.existsByUserAndCourse(user, course)) {
            throw new RuntimeException("Course already in bag");
        }

        UserCourseBag bag = new UserCourseBag();
        bag.setUser(user);
        bag.setCourse(course);

        bagRepository.save(bag);
    }
    
    @Transactional
    public void removeCourse(User user, Long courseId) {

        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new RuntimeException("Course not found"));

        if (!bagRepository.existsByUserAndCourse(user, course)) {
            throw new RuntimeException("Course not in bag");
        }

        bagRepository.deleteByUserAndCourse(user, course);
    }
}
