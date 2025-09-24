CREATE DATABASE IF NOT EXISTS coursesdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE coursesdb;

CREATE TABLE IF NOT EXISTS courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_code VARCHAR(11) NOT NULL UNIQUE,
    short_course_code VARCHAR(7),
    name_english TEXT,
    name_korean TEXT,
    description_english TEXT,
    description_korean TEXT,
    credits VARCHAR(8),
    campus INT,
    degree_type TEXT,
    instructor_id VARCHAR(12),
    course_language TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS time_room_placements (
  id INT AUTO_INCREMENT PRIMARY KEY,    
  course_id INT NOT NULL,
  day_of_week VARCHAR(16) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  classroom VARCHAR(64),
  CONSTRAINT fk_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_course_id ON time_room_placements(course_id);
