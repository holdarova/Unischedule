from mysql.connector import pooling
class DatabaseManager:
    def __init__(self, config):
        self.pool = pooling.MySQLConnectionPool(pool_name="mypool", pool_size=5, **config)

    def insert_courses(self, courses_dict: dict[str, list[str]]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        courses_data = [(course_id, *attributes) for course_id, attributes in courses_dict.items()]
        
        bad_rows = self.validate_instructors(conn, courses_data)
        if bad_rows:
            print("Aborting insert due to invalid references.")
            return

        
        sql = """
        INSERT INTO courses (course_code, short_course_code, name_english, name_korean, degree_type, campus, credits, instructor_id, course_language, description_english, description_korean)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            name_english = VALUES(name_english),
            name_korean = VALUES(name_korean),
            description_english = VALUES(description_english),
            description_korean = VALUES(description_korean)
        """
        cur.executemany(sql, courses_data)
        conn.commit()

        cur.close()
        conn.close()
    
    def validate_instructors(self, conn, courses_data):
        cur = conn.cursor()
        cur.execute("SELECT id FROM instructors;")
        valid_ids = {row[0] for row in cur.fetchall()}
        cur.close()

        bad_rows = [d for d in courses_data if d[7] and d[7] not in valid_ids]
        if bad_rows:
            print("Invalid instructor IDs found:")
            for row in bad_rows:
                print(f"Course {row[0]} → invalid instructor {row[7]}")
        return bad_rows

    def get_instructor_id_lookup(self):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        cur.execute("SELECT instructor_id, id FROM instructors;")
        rows = cur.fetchall()
        cur.close()
        return {external: internal for (external, internal) in rows}

    def insert_course_majors(self, course_majors: list[tuple[str, str]]):
        """Insert course-major relationships."""
        conn = self.pool.get_connection()
        cur = conn.cursor()
        sql = """
        INSERT IGNORE INTO course_majors (course_id, major_id)
        SELECT c.id, d.id
        FROM courses c
        JOIN majors d ON d.major_code = %s
        WHERE c.course_code = %s
        """
        formatted_data = [(dep_code, course_code) for course_code, dep_code in course_majors]
        cur.executemany(sql, formatted_data)
        conn.commit()
        cur.close()
        conn.close()

    def insert_time_room_placements(self, time_room_placements: list[list[str]]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        sql = """
        INSERT IGNORE INTO time_room_placements (course_id, day_of_week, start_time, end_time, classroom)
        SELECT c.id, %s, %s, %s, %s
        FROM courses c
        WHERE c.course_code = %s
        """
        formatted_data = [(day, start, end, room, course_code) for course_code, day, start, end, room in time_room_placements]
        cur.executemany(sql, formatted_data)
        conn.commit()
        cur.close()
        conn.close()
    
    def insert_colleges(self, colleges: dict[str, list[str]]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        colleges_data = [(com_cd, attrs[0]) for com_cd, attrs in colleges.items()]
        sql = """
        INSERT INTO colleges (college_code, college_name)
        VALUES (%s, %s)
        """
        cur.executemany(sql, colleges_data)
        conn.commit()
        cur.close()
        conn.close()
    
    def insert_majors(self, majors: dict[str, list[str]]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        majors_data = [(dep_com_cd, attrs[0], attrs[1]) for dep_com_cd, attrs in majors.items()]
        sql = """
        INSERT INTO majors (major_code, major_name, college_id)
        SELECT %s, %s, c.id
        FROM colleges c
        WHERE c.college_code = %s
        """
        cur.executemany(sql, majors_data)
        conn.commit()
        cur.close()
        conn.close()
    
    def insert_instructors(self, instructors: dict[str, str]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        instructors_data = [(instructor_id, name) for instructor_id, name in instructors.items()]
        sql = """
        INSERT IGNORE INTO instructors (instructor_id, instructor_name)
        VALUES (%s, %s)
        """
        cur.executemany(sql, instructors_data)
        conn.commit()
        cur.close()
        conn.close()
