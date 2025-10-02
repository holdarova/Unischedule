from mysql.connector import pooling

class DatabaseManager:
    def __init__(self, config):
        self.pool = pooling.MySQLConnectionPool(pool_name="mypool", pool_size=5, **config)

    def insert_courses(self, courses_dict: dict[str, list[str]]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        courses_data = [(course_id, *attributes) for course_id, attributes in courses_dict.items()]
        sql = """
        INSERT INTO courses (course_code, short_course_code, name_english, name_korean, degree_type, campus, credits, instructor_id, course_language, description_english, description_korean)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cur.executemany(sql, courses_data)
        conn.commit()
        cur.close()
        conn.close()

    def insert_time_room_placements(self, time_room_placements: list[list[str]]):
        conn = self.pool.get_connection()
        cur = conn.cursor()
        sql = """
        INSERT INTO time_room_placements (course_id, day_of_week, start_time, end_time, classroom)
        SELECT c.id, %s, %s, %s, %s
        FROM courses c
        WHERE c.course_code = %s
        """
        formatted_data = [(day, start, end, room, course_code) for course_code, day, start, end, room in time_room_placements]
        cur.executemany(sql, formatted_data)
        conn.commit()
        cur.close()
        conn.close()
