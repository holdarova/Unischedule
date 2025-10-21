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
    "PER_NAME", # Instructor Name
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

    def get_all_colleges(self):
        colleges_response = self.course_api_client.get_colleges()
        com_cds, attributes = self.parser.parse_ssv(colleges_response.text, "COM_CD", ["CD_NM_EN"])
        all_colleges = {}
        for com_cd, attrs in zip(com_cds, attributes):
            all_colleges[com_cd] = attrs
        return all_colleges

    def get_departments(self, colleges):
        all_departments = {}
        for com_cd in colleges.keys():
            dep_response = self.course_api_client.get_departments(com_cd)
            dep_com_cds, attributes = self.parser.parse_ssv(dep_response.text, "COM_CD", ["CD_NM_EN"])
            for dep_com_cd, attributes_sub in zip(dep_com_cds, attributes):
                attributes_sub.append(com_cd)  # Append college code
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

    def _process_department_courses(self, dep_com_cd: str, campus_id: int) -> tuple[dict, list, list, dict]:
        """Process all courses for a specific department and campus."""
        courses = {}
        time_room_placements = []
        course_departments = []  # Track course-department relationships
        instructors = {}  # Track instructors
        
        response = self.course_api_client.fetch_department_courses(dep_com_cd, campus_id)
        course_ids, attributes = self.parser.parse_ssv(
            response.text, "HAKSU_NO_BUNBAN", COURSE_ATTRIBUTES
        )
        
        for course_id, attrs in zip(course_ids, attributes):
            # Always add the course-department relationship
            course_departments.append((course_id, dep_com_cd))
            
            if course_id in courses:
                continue
                
            # Extract instructor info BEFORE removing PER_NAME
            instructor_id = attrs[COURSE_ATTRIBUTES.index("PER_ID")]
            instructor_name = attrs[COURSE_ATTRIBUTES.index("PER_NAME")]
            
            # Convert empty string to None (NULL)
            if not instructor_id or instructor_id.strip() == '':
                instructor_id = None
                attrs[COURSE_ATTRIBUTES.index("PER_ID")] = None
            
            if instructor_id and instructor_id not in instructors:
                instructors[instructor_id] = instructor_name
                
            # Add course descriptions
            descriptions = self._fetch_course_descriptions(attrs[0])
            attrs.extend(descriptions)
            
            # Process time placements
            new_placements, time_room_index = self._process_time_room_placements(
                attrs[COURSE_ATTRIBUTES.index("GYOSI_NAME")], course_id
            )
            time_room_placements.extend(new_placements)
            
            # Remove GYOSI_NAME and PER_NAME from attributes
            # Get the index of PER_NAME (it's right after PER_ID)
            per_name_index = COURSE_ATTRIBUTES.index("PER_NAME")
            
            # Remove GYOSI_NAME (time_room_index)
            attr_no_time = attrs[:time_room_index] + attrs[time_room_index+1:]
            
            # Remove PER_NAME (adjust index since we already removed one element)
            adjusted_per_name_index = per_name_index if per_name_index < time_room_index else per_name_index - 1
            attr_no_time_no_per_name = attr_no_time[:adjusted_per_name_index] + attr_no_time[adjusted_per_name_index+1:]
            
            courses[course_id] = attr_no_time_no_per_name
            
        return courses, time_room_placements, course_departments, instructors

    def get_courses_and_time_room_placements(self, all_departments):
        """Fetch all courses and their time placements across departments."""
        all_courses = {}
        seen_placements = set()  # Track unique placements
        all_time_room_placements = []
        all_course_departments = []  # Track all course-department relationships
        all_instructors = {}  # Track all unique instructors
        
        for campus_id in range(1, 4):
            for dep_com_cd in all_departments:
                courses, time_placements, course_departments, instructors = self._process_department_courses(dep_com_cd, campus_id)
                all_courses.update(courses)
                
                # Add course-department relationships
                all_course_departments.extend(course_departments)
                
                # Merge instructors (avoid duplicates)
                for instructor_id, instructor_name in instructors.items():
                    if instructor_id not in all_instructors:
                        all_instructors[instructor_id] = instructor_name
                
                # Only add unique time placements
                for placement in time_placements:
                    placement_tuple = tuple(placement)  # Convert to hashable type
                    if placement_tuple not in seen_placements:
                        seen_placements.add(placement_tuple)
                        all_time_room_placements.append(placement)
                
        return all_courses, all_time_room_placements, all_course_departments, all_instructors

    def run(self):
        logging.info("Starting scraper service...")
        
        # Fetch all organizational data
        logging.info("Fetching colleges...")
        all_colleges = self.get_all_colleges()
        
        logging.info("Fetching departments...")
        all_departments = self.get_departments(all_colleges)
        
        logging.info("Fetching courses and time placements...")
        all_courses, all_time_room_placements, all_course_departments, all_instructors = self.get_courses_and_time_room_placements(all_departments)
        
        # Insert data into database in correct order
        logging.info(f"Inserting {len(all_colleges)} colleges...")
        self.db.insert_colleges(all_colleges)
        
        logging.info(f"Inserting {len(all_departments)} departments...")
        self.db.insert_departments(all_departments)
        
        logging.info(f"Inserting {len(all_instructors)} instructors...")
        self.db.insert_instructors(all_instructors)
        
        logging.info(f"Inserting {len(all_courses)} courses...")
        self.db.insert_courses(all_courses)
        
        logging.info(f"Inserting {len(all_course_departments)} course-department relationships...")
        self.db.insert_course_departments(all_course_departments)
        
        logging.info(f"Inserting {len(all_time_room_placements)} time room placements...")
        self.db.insert_time_room_placements(all_time_room_placements)
        
        logging.info("Scraper service completed successfully!")

if __name__ == "__main__":
    scraper = CourseScraperService()
    scraper.run()
    print("done")