package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.stereotype.Repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class CollegeRepository {

	@PersistenceContext
	private EntityManager em;

	@SuppressWarnings("unchecked")
	public List<Object[]> findAllColleges() {
		return em.createNativeQuery("SELECT id, college_name FROM colleges ORDER BY college_name")
				.getResultList();
	}
}
