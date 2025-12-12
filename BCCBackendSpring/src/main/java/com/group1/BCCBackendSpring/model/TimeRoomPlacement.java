package com.group1.BCCBackendSpring.model;

import java.time.LocalTime;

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
	private LocalTime start_time;

	@Column
	private LocalTime end_time;

	@Column
	private String classroom;

	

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



	public LocalTime getStart_time() {
		return start_time;
	}



	public void setStart_time(LocalTime start_time) {
		this.start_time = start_time;
	}



	public LocalTime getEnd_time() {
		return end_time;
	}



	public void setEnd_time(LocalTime end_time) {
		this.end_time = end_time;
	}



	public String getClassroom() {
		return classroom;
	}



	public void setClassroom(String classroom) {
		this.classroom = classroom;
	}



	public TimeRoomPlacement(Long id, Long course_id, Integer day_of_week, LocalTime start_time, LocalTime end_time,
			String classroom) {
		super();
		this.id = id;
		this.course_id = course_id;
		this.day_of_week = day_of_week;
		this.start_time = start_time;
		this.end_time = end_time;
		this.classroom = classroom;
	}



	public TimeRoomPlacement() {

	}
}