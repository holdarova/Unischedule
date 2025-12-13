package com.group1.BCCBackendSpring.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="time_room_placements")
public class TimeRoomPlacement {
	@Id
	private Long id;

	@Column
	private Long course_id;

	@Column
	private Integer day_of_week;

	@Column
	private String start_time;

	@Column
	private String end_time;

	@Column
	private String classroom;

	public TimeRoomPlacement(Long id, Long courseId, Integer dayOfWeek, String startTime, String endTime, String room) {
		super();
		this.id = id;
		this.course_id = courseId;
		this.day_of_week = dayOfWeek;
		this.start_time = startTime;
		this.end_time = endTime;
		this.classroom = room;
	}

	public TimeRoomPlacement() {

	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public Long getCourse_id() {
		return course_id;
	}

	public void setCourse_id(Long course_id) {
		this.course_id = course_id;
	}

	public Integer getDay_of_week() {
		return day_of_week;
	}

	public void setDay_of_week(Integer day_of_week) {
		this.day_of_week = day_of_week;
	}

	public String getStart_time() {
		return start_time;
	}

	public void setStart_time(String start_time) {
		this.start_time = start_time;
	}

	public String getEnd_time() {
		return end_time;
	}

	public void setEnd_time(String end_time) {
		this.end_time = end_time;
	}

	public String getClassroom() {
		return classroom;
	}

	public void setClassroom(String classroom) {
		this.classroom = classroom;
	}
}
