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
}