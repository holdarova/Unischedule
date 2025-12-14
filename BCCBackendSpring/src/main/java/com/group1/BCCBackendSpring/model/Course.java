package com.group1.BCCBackendSpring.model;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name="courses")
public class Course{
	
	@Id
	private Long id;
	
	@Column
	private String course_code;
	
	@Column
	private String short_course_code;
	
	@Column
	private String name_english;
	
	@Column
	private String name_korean;
	
	@Column
	private String description_english;
	
	@Column
	private String description_korean;
	
	@Column
	private String credits;
	
	@Column
	private int campus;
	
	@Column
	private String degree_type;
	
	@Column
	private Long instructor_id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "instructor_id", referencedColumnName = "id", insertable = false, updatable = false)
	private Instructor instructor;
	
	@Column
	private String course_language;
	
	@Column
	private Long category_id;

	@OneToMany(fetch = FetchType.LAZY)
	@JoinColumn(name = "course_id", referencedColumnName = "id", insertable = false, updatable = false)
	private List<TimeRoomPlacement> timeRoomPlacements = new ArrayList<>();

	@ManyToMany(fetch = FetchType.LAZY)
	@JoinTable(
			name = "course_majors",
			joinColumns = @JoinColumn(name = "course_id", referencedColumnName = "id", insertable = false, updatable = false),
			inverseJoinColumns = @JoinColumn(name = "major_id", referencedColumnName = "id")
	)
	private List<Major> majors = new ArrayList<>();

	
	@OneToMany(mappedBy = "course")
	private List<UserCourseBag> userBags;
	
	public Course(Long id, String courseCode, String shortCourseCode, String name_english, String name_korean,
			String description_english, String description_korean, String credits, int campus, String degree_type,
			Long instructorId, String course_language, Long category_id, List<TimeRoomPlacement> timeRoomPlacements,
			List<Major> majors, Instructor instructor) {
		super();
		this.id = id;
		this.course_code = courseCode;
		this.short_course_code = shortCourseCode;
		this.name_english = name_english;
		this.name_korean = name_korean;
		this.description_english = description_english;
		this.description_korean = description_korean;
		this.credits = credits;
		this.campus = campus;
		this.degree_type = degree_type;
		this.instructor_id = instructorId;
		this.course_language = course_language;
		this.category_id = category_id;
		this.timeRoomPlacements = timeRoomPlacements;
		this.majors = majors;
		this.instructor = instructor;
	}

	public Course() {
	}
	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getCourseCode() {
		return course_code;
	}

	public void setCourseCode(String courseCode) {
		this.course_code = courseCode;
	}

	public String getShortCourseCode() {
		return short_course_code;
	}

	public void setShortCourseCode(String shortCourseCode) {
		this.short_course_code = shortCourseCode;
	}

	public String getName_english() {
		return name_english;
	}

	public void setName_english(String name_english) {
		this.name_english = name_english;
	}

	public String getName_korean() {
		return name_korean;
	}

	public void setName_korean(String name_korean) {
		this.name_korean = name_korean;
	}

	public String getDescription_english() {
		return description_english;
	}

	public void setDescription_english(String description_english) {
		this.description_english = description_english;
	}

	public String getDescription_korean() {
		return description_korean;
	}

	public void setDescription_korean(String description_korean) {
		this.description_korean = description_korean;
	}

	public String getCredits() {
		return credits;
	}

	public void setCredits(String credits) {
		this.credits = credits;
	}

	public int getCampus() {
		return campus;
	}

	public void setCampus(int campus) {
		this.campus = campus;
	}

	public String getDegree_type() {
		return degree_type;
	}

	public void setDegree_type(String degree_type) {
		this.degree_type = degree_type;
	}

	public Long getInstructorId() {
		return instructor_id;
	}

	public void setInstructorId(Long instructorId) {
		this.instructor_id = instructorId;
	}

	public String getCourse_language() {
		return course_language;
	}

	public void setCourse_language(String course_language) {
		this.course_language = course_language;
	}

	public Long getCategory_id() {
		return category_id;
	}

	public void setCategory_id(Long ta_id) {
		this.category_id = ta_id;
	}

	public List<TimeRoomPlacement> getTimeRoomPlacements() {
		return timeRoomPlacements;
	}

	public void setTimeRoomPlacements(List<TimeRoomPlacement> timeRoomPlacements) {
		this.timeRoomPlacements = timeRoomPlacements;
	}

	public List<Major> getMajors() {
		return majors;
	}

	public void setMajors(List<Major> majors) {
		this.majors = majors;
	}

	public Instructor getInstructor() {
		return instructor;
	}
	public void setInstructor(Instructor instructor) {
		this.instructor = instructor;
	}
}
