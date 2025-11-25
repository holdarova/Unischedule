package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.stereotype.Repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class CategoryRepository {

    @PersistenceContext
    private EntityManager em;

    @SuppressWarnings("unchecked")
	public List<String> findAllCategories() {
        return em.createNativeQuery("SELECT category FROM categories")
                 .getResultList();
    }
    
	@SuppressWarnings("unchecked")
	public List<Integer> getCategoryIdByName(String categoryName) {
        return em.createNativeQuery("SELECT id FROM categories WHERE category = :categoryName")
                 .setParameter("categoryName", categoryName)
                 .getResultList();
    }
}