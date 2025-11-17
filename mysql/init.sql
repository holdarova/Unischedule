CREATE DATABASE IF NOT EXISTS coursesdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE coursesdb;

CREATE TABLE IF NOT EXISTS tags (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tag VARCHAR(64) UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS colleges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    college_code VARCHAR(16) UNIQUE,
    college_name TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    department_code VARCHAR(16) UNIQUE,
    college_code VARCHAR(16),
    department_name TEXT,
    CONSTRAINT fk_college FOREIGN KEY (college_code) REFERENCES colleges(college_code) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS instructors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    instructor_id VARCHAR(12) UNIQUE NOT NULL,
    instructor_name TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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
    instructor_id VARCHAR(12) NULL,
    course_language TEXT,
    tag_id INT,
    CONSTRAINT fk_instructor FOREIGN KEY (instructor_id) REFERENCES instructors(instructor_id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_tag FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS course_departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    department_code VARCHAR(16) NOT NULL,
    CONSTRAINT fk_course_dept FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT fk_department_course FOREIGN KEY (department_code) REFERENCES departments(department_code) ON DELETE CASCADE,
    CONSTRAINT unique_course_department UNIQUE (course_id, department_code),
    INDEX idx_course_id (course_id),
    INDEX idx_department_code (department_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS time_room_placements (
  id INT AUTO_INCREMENT PRIMARY KEY,    
  course_id INT NOT NULL,
  day_of_week TINYINT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  classroom VARCHAR(64),
  CONSTRAINT fk_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT unique_time_room_placement UNIQUE (course_id, day_of_week, start_time, end_time, classroom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) UNIQUE,
    password_hash VARCHAR(256),
    email VARCHAR(128) UNIQUE,
    role VARCHAR(64) DEFAULT 'STUDENT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- CREATE TABLE IF NOT EXISTS course_tags (
--     id INT AUTO_INCREMENT PRIMARY KEY,
--     course_id INT NOT NULL,
--     tag_id INT NOT NULL,
--     CONSTRAINT fk_course_tag FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
--     CONSTRAINT fk_tag_ref FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Indexes
CREATE INDEX idx_time_room_course_id ON time_room_placements(course_id);
-- CREATE INDEX idx_course_tags_course_id ON course_tags(course_id);
-- CREATE INDEX idx_course_tags_tag_id ON course_tags(tag_id);