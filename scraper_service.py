import logging
from scraper_helpers.database_manager import DatabaseManager
from scraper_helpers.response_parser import ResponseParser
from scraper_helpers.course_api_client import CourseApiClient

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('logs/scraper.log'),
        logging.StreamHandler()
    ]
)

DB_CONFIG = {
    "host": "127.0.0.1",
    "port": 3306,
    "user": "appuser",
    "password": "apppass",
    "database": "coursesdb",
}

COURSE_ATTRIBUTES = [
    "HAKSU_NO", # Short course code
    "GWAMOK_ENG_NAME", # Course name in English
    "GWAMOK_NAME", # Course name in Korean
    "HAKWI_NAME", # Degree type (bachelor, master, phd)
    "CAMPUS_GB", # Campus type
    "HAKJUM", # Credits
    "PER_ID", # Instructor ID
    "HYUNGTAE", # Course type (international language, general course)
    "GYOSI_NAME", # Time placement + lecture room
    # English description (extended later)
    # Korean description (extended later)
]

class CourseScraperService:
    def __init__(self):
        self.course_api_client = CourseApiClient()
        self.parser = ResponseParser()
        self.db = DatabaseManager(DB_CONFIG)

    def get_all_departments(self):
        colleges_response = self.course_api_client.get_colleges()
        com_cds, _ = self.parser.parse_ssv(colleges_response.text, "COM_CD", ["CD_NM_EN"])
        
        all_departments = {}
        for com_cd in com_cds:
            dep_response = self.course_api_client.get_departments(com_cd)
            dep_com_cds, attributes = self.parser.parse_ssv(dep_response.text, "COM_CD", ["CD_NM_EN"])
            for dep_com_cd, attributes_sub in zip(dep_com_cds, attributes):
                all_departments[dep_com_cd] = attributes_sub
        return all_departments

    def _fetch_course_descriptions(self, course_code: str) -> list[str]:
        """Fetch English and Korean course descriptions."""
        desc_response = self.course_api_client.fetch_course_description(course_code)
        _, descriptions = self.parser.parse_ssv(desc_response.text, "HAKSU_KDESC", 
                                              ["HAKSU_EDESC", "HAKSU_KDESC"])
        return descriptions[0] if descriptions else ["", ""]

    def _process_time_room_placements(self, time_room_str: str, course_id: str) -> tuple[list[str], int]:
        """Extract time placements and attribute_index."""
        time_room_index = COURSE_ATTRIBUTES.index("GYOSI_NAME")
        time_room_placements = self.parser.parse_time_room_string(time_room_str, course_id)
        return time_room_placements, time_room_index

    def _process_department_courses(self, dep_com_cd: str, campus_id: int) -> tuple[dict, list]:
        """Process all courses for a specific department and campus."""
        courses = {}
        time_room_placements = []
        
        response = self.course_api_client.fetch_department_courses(dep_com_cd, campus_id)
        course_ids, attributes = self.parser.parse_ssv(
            response.text, "HAKSU_NO_BUNBAN", COURSE_ATTRIBUTES
        )
        
        for course_id, attrs in zip(course_ids, attributes):
            if course_id in courses:
                continue
                
            # Add course descriptions
            descriptions = self._fetch_course_descriptions(attrs[0])
            attrs.extend(descriptions)
            
            # Process time placements
            new_placements, time_room_index = self._process_time_room_placements(
                attrs[COURSE_ATTRIBUTES.index("GYOSI_NAME")], course_id
            )
            time_room_placements.extend(new_placements)
            
            # Store processed course
            attr_no_time = attrs[:time_room_index] + attrs[time_room_index+1:]
            courses[course_id] = attr_no_time
            
        return courses, time_room_placements

    def get_courses_and_time_room_placements(self, all_departments):
        """Fetch all courses and their time placements across departments."""
        all_courses = {}
        seen_placements = set()  # Track unique placements
        all_time_room_placements = []
        
        for campus_id in range(1, 4):
            for dep_com_cd in all_departments:
                courses, time_placements = self._process_department_courses(dep_com_cd, campus_id)
                all_courses.update(courses)
                # Only add unique time placements
                for placement in time_placements:
                    placement_tuple = tuple(placement)  # Convert to hashable type
                    if placement_tuple not in seen_placements:
                        seen_placements.add(placement_tuple)
                        all_time_room_placements.append(placement)
                    else:
                        logging.info(f"Duplicate time placement found and skipped: {placement}")
                
        return all_courses, all_time_room_placements

    def run(self):
        all_departments = self.get_all_departments()
        all_courses, all_time_room_placements = self.get_courses_and_time_room_placements(all_departments)
        self.db.insert_courses(all_courses)
        self.db.insert_time_room_placements(all_time_room_placements)

if __name__ == "__main__":
    scraper = CourseScraperService()
    scraper.run()
    print("done")