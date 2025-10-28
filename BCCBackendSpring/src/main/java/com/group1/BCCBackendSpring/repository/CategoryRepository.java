package com.group1.BCCBackendSpring.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Repository
public class CategoryRepository {

    @PersistenceContext
    private EntityManager em;

    public List<String> findAllTags() {
        return em.createNativeQuery("SELECT tag FROM tags")
                 .getResultList();
    }
    
	public List<Integer> getTagIdByName(String tagName) {
        return em.createNativeQuery("SELECT id FROM tags WHERE tag = :tagName")
                 .setParameter("tagName", tagName)
                 .getResultList();
    }
}