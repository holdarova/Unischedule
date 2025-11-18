from scraper_helpers.database_manager import DatabaseManager
from scraper_helpers.response_parser import ResponseParser
from scraper_helpers.course_api_client import CourseApiClient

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

    def get_majors(self, colleges):
        all_majors = {}
        for com_cd in colleges.keys():
            dep_response = self.course_api_client.get_majors(com_cd)
            dep_com_cds, attributes = self.parser.parse_ssv(dep_response.text, "COM_CD", ["CD_NM_EN"])
            for dep_com_cd, attributes_sub in zip(dep_com_cds, attributes):
                attributes_sub.append(com_cd)  # Append college code
                all_majors[dep_com_cd] = attributes_sub
        return all_majors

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

    
    def clean_attributes(self, attributes, time_room_index):
        # Remove GYOSI_NAME and PER_NAME from attributes
        # Get the index of PER_NAME (it's right after PER_ID)
        per_name_index = COURSE_ATTRIBUTES.index("PER_NAME")
        attr_no_time = attributes[:time_room_index] + attributes[time_room_index+1:]
        
        # Remove PER_NAME (adjust index since we already removed one element)
        adjusted_per_name_index = per_name_index if per_name_index < time_room_index else per_name_index - 1
        return attr_no_time[:adjusted_per_name_index] + attr_no_time[adjusted_per_name_index+1:]

    def _get_instructor(self, attributes):
        instructor_id = attributes[COURSE_ATTRIBUTES.index("PER_ID")]
        instructor_name = attributes[COURSE_ATTRIBUTES.index("PER_NAME")]
        
        # Convert empty string to None (NULL)
        if not instructor_id or instructor_id.strip() == '':
            instructor_id = None
        return instructor_id, instructor_name        

    def _process_major_courses(self, dep_com_cd: str, campus_id: int) -> tuple[dict, list, list, dict]:
        """Process all courses for a specific major and campus."""
        courses = {}
        time_room_placements = []
        course_majors = []  # Track course-major relationships
        instructors = {}  # Track instructors
        
        response = self.course_api_client.fetch_major_courses(dep_com_cd, campus_id)
        course_ids, attributes = self.parser.parse_ssv(response.text, "HAKSU_NO_BUNBAN", COURSE_ATTRIBUTES)
        
        for course_id, attrs in zip(course_ids, attributes):
            # Always add the course-major relationship
            course_majors.append((course_id, dep_com_cd))
            
            if course_id in courses:
                continue
                
            # Process instructor
            instructor_id, instructor_name = self._get_instructor(attrs)
            attrs[COURSE_ATTRIBUTES.index("PER_ID")] = instructor_id

            if instructor_id and instructor_id not in instructors:
                instructors[instructor_id] = instructor_name
                
            # Add course descriptions
            descriptions = self._fetch_course_descriptions(attrs[COURSE_ATTRIBUTES.index("HAKSU_NO")])
            attrs.extend(descriptions)
            attrs[COURSE_ATTRIBUTES.index("HAKJUM")] = self.parser.parse_credits_string(attrs[COURSE_ATTRIBUTES.index("HAKJUM")])

            # Process time placements
            new_placements, time_room_index = self._process_time_room_placements(attrs[COURSE_ATTRIBUTES.index("GYOSI_NAME")], course_id)
            time_room_placements.extend(new_placements)
    
            attr_no_time_no_per_name = self.clean_attributes(attrs, time_room_index)         
            courses[course_id] = attr_no_time_no_per_name
            
        return courses, time_room_placements, course_majors, instructors

    def get_all_course_data(self, all_majors):
        """Fetch all courses and their time placements across majors."""
        all_courses = {}
        seen_placements = set()  # Track unique placements
        all_time_room_placements = []
        all_course_majors = []  # Track all course-major relationships
        all_instructors = {}  # Track all unique instructors
        
        for campus_id in range(1, 4):
            for dep_com_cd in all_majors:
                courses, time_placements, course_majors, instructors = self._process_major_courses(dep_com_cd, campus_id)
                all_courses.update(courses)
                
                # Add course-major relationships
                all_course_majors.extend(course_majors)
                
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
                
        return all_courses, all_time_room_placements, all_course_majors, all_instructors

    def map_instructor_codes_to_ids(self, courses_dict):
        lookup = self.db.get_instructor_id_lookup()
        per_id_idx = COURSE_ATTRIBUTES.index("PER_ID")

        for course_id, attrs in courses_dict.items():
            external_id = attrs[per_id_idx]

            if external_id in lookup:
                attrs[per_id_idx] = lookup[external_id]  # Replace with PK
            else:
                attrs[per_id_idx] = None  # Unknown instructor

    def run(self):        
        # Fetch all organizational data
        all_colleges = self.get_all_colleges()
        all_majors = self.get_majors(all_colleges)
        
        all_courses, all_time_room_placements, all_course_majors, all_instructors = self.get_all_course_data(all_majors)
        
        # Insert data into database in correct order
        self.db.insert_colleges(all_colleges)
        self.db.insert_majors(all_majors)
        self.db.insert_instructors(all_instructors)
        self.map_instructor_codes_to_ids(all_courses)

        self.db.insert_courses(all_courses)
        self.db.insert_course_majors(all_course_majors)
        self.db.insert_time_room_placements(all_time_room_placements)

        
if __name__ == "__main__":
    scraper = CourseScraperService()
    scraper.run()
    print("done")