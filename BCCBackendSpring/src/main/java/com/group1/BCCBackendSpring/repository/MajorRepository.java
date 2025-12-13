package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.stereotype.Repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class MajorRepository {

	@PersistenceContext
	private EntityManager em;

	@SuppressWarnings("unchecked")
	public List<Object[]> findByCollegeId(Long collegeId) {
		return em.createNativeQuery("""
				SELECT id, major_name
				FROM majors
				WHERE college_id = :collegeId
				ORDER BY major_name
				""")
				.setParameter("collegeId", collegeId)
				.getResultList();
	}
	
	@SuppressWarnings("unchecked")
	public List<Object[]> findAllMajors() {
		return em.createNativeQuery("""
				SELECT id, major_name
				FROM majors
				ORDER BY major_name
				""")
				.getResultList();
	}
}
