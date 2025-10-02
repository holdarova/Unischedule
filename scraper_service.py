import requests
from mysql.connector import pooling, Error

BASE_URL = "https://kingoinfo.skku.edu/gaia/E_NHSSU900020M"
COURSE_BASE_URL = "https://kingoinfo.skku.edu/gaia/E_NHSSU900010P"
COLLEGE_ID = "COM_CD"
DEPARTMENT_ID = "COM_CD"
COURSE_ID = "HAKSU_NO_BUNBAN"
COURSE_ATTRIBUTES = [
    "HAKSU_NO", # Short course code
    "GWAMOK_ENG_NAME", # Course name in English
    "GWAMOK_NAME", # Course name in Korean
    "HAKWI_NAME", # Degree type (bachelor, master, phd)
    "CAMPUS_GB", # Campus type
    "HAKJUM", # Credits
    "PER_ID", # Instructor ID
    "HYUNGTAE", # Course type (internatinal language, general course)
    "GYOSI_NAME", # Time placement + lecture room
    # English description (extended later)
    # Korean description (extended later)
]

DB_CONFIG = {
    "host": "127.0.0.1",  # localhost because Python runs on host
    "port": 3306,
    "user": "appuser",
    "password": "apppass",
    "database": "coursesdb",
}

def initialize_cookies(session: requests.Session):
    login_url = "https://kingoinfo.skku.edu/gaia/E_NCommon/sessionLogin.do"
    headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
    }
    login_resp = session.post(url=login_url, headers=headers)
    if login_resp.status_code != 200:
        raise Exception(f"Failed to initialize cookies, status code: {login_resp.status_code}")

def make_post_request(session: requests.Session, url: str, body: str):
    headers = {
        "Accept": "application/xml, text/xml, */*",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
        "Content-Type": "text/xml",
        "Sec-CH-UA": '"Chromium";v="140", "Not=A?Brand";v="24", "Google Chrome";v="140"',
        "Sec-CH-UA-Mobile": "?0",
        "Sec-CH-UA-Platform": '"Windows"',
        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-origin",
        "X-NX-Content-Type": "2",
        "X-Requested-With": "XMLHttpRequest",
        "Referer": "https://kingoinfo.skku.edu/gaia/nxui/outdex.html?language=EN&menuId=NHSSU030840M",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
    }
    response = session.post(url, headers=headers, data=body)
    if response.status_code != 200:
        raise Exception(f"POST request failed, status code: {response.status_code}")
    return response


# This function should call some other function to interpret the response
def get_colleges(session: requests.Session):
    url = f"{BASE_URL}/selectBizType03.do"
    body = (
        f"SSV:utf-8\u001eWMONID={session.cookies.get('WMONID')}\u001eJOJIK_GB=31\u001eYEAR=2025\u001eTERM=20"
        "\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsTongHakbu\u001e_TRANSACTION_ID=selectBizType03"
        "\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsTongHakbu=dsTongHakbu\u001e_MENU_ID=3"
        "\u001e_PGM_ID=NHSSU030840M\u001e_SESSION_ID=\u001e"
    )
    response = make_post_request(session, url, body)
    return response

def get_departments(session: requests.Session, com_cd: str):
    url = f"{BASE_URL}/selectBizType04.do"
    body = (
        f"SSV:utf-8\u001eWMONID={session.cookies.get('WMONID')}\u001eJOJIK_GB=31\u001eYEAR=2025\u001eTERM=20"
        f"\u001eTONG_HAKBU={com_cd}\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsHakgwa\u001e_TRANSACTION_ID=selectBizType04"
        "\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsHakgwa=dsHakgwa\u001e_MENU_ID=3"
        "\u001e_PGM_ID=NHSSU030840M\u001e_SESSION_ID=\u001e"
    )
    response = make_post_request(session, url, body)
    return response

def get_courses(session: requests.Session, dep_com_cd: str, campus_gb: int):
    url = f"{BASE_URL}/selectMain.do"
    body = (
        f"SSV:utf-8\u001eWMONID={session.cookies.get('WMONID')}\u001eYEAR=2025\u001eTERM=20"
        f"\u001eHAKGWA_CD={dep_com_cd}\u001eROAD_MAP=%\u001eCAMPUS_GB={campus_gb}\u001eHAK_JIBJUNG=0\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsGrdMain\u001e_TRANSACTION_ID=selectMain"
        "\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsGrdMain=dsGrdMain\u001e_MENU_ID=3"
        "\u001e_PGM_ID=NHSSU030840M\u001e_SESSION_ID=\u001e"
    )
    response = make_post_request(session, url, body)
    return response

def get_all_departments(session: requests.Session):
    colleges_response = get_colleges(session)
    com_cds, _ = parse_ssv(colleges_response.text, COLLEGE_ID, ["CD_NM_EN"])
    all_departments = {}
    for com_cd in com_cds:
        dep_response = get_departments(session, com_cd)
        dep_com_cds, attributes = parse_ssv(dep_response.text, DEPARTMENT_ID, ["CD_NM_EN"])
        for dep_com_cd, attributes_sub in zip(dep_com_cds, attributes):
            all_departments[dep_com_cd] = attributes_sub
    return all_departments


def parse_ssv(text: str, id: str, attributes: list[str]) -> tuple[list[str], list[list[str]]]:
    fst_sep = "\x1e"
    snd_sep = "\x1f"
    lines = text.split(fst_sep)
    row_headers = lines[4].split(snd_sep)
    data_rows = [line.split(snd_sep) for line in lines[5:-1]]
    attr_dictionary = get_attribute_dictionary(row_headers, data_rows)
    attributes_list = []
    for attribute in attributes:
        attributes_list.append(attr_dictionary.get(attribute))
    transposed_list = [list(row) for row in zip(*attributes_list)]   #python magic 
    return attr_dictionary.get(id), transposed_list

def get_attribute_dictionary(row_headers, data_rows):
    attr_dictionary = {}
    for i, header in enumerate(row_headers):
        if ":" in header:
            header = header.split(":")[0]
        attr_vals = [row[i] for row in data_rows]
        attr_dictionary[header] = attr_vals
    return attr_dictionary

def get_parsed_course_descriptions(session: requests.Session, course_id: str) -> list[str]:
    url = f"{COURSE_BASE_URL}/select02.do"

    body = (
        f"SSV:utf-8\u001eWMONID={session.cookies.get('WMONID')}\u001eYEAR=2025\u001eHAKSU_NO={course_id}\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsSelect02\u001e_TRANSACTION_ID=select02\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsSelect02=dsSelect02\u001e_MENU_ID=3\u001e_PGM_ID=NHSSU900010P\u001e_SESSION_ID=\u001e"

    )
    response = make_post_request(session, url, body)
    _, descriptions = parse_ssv(response.text, "HAKSU_KDESC", ["HAKSU_EDESC", "HAKSU_KDESC"])
    return descriptions[0] if descriptions else ["", ""]

def insert_courses(conn, courses_dict: dict[str, list[str]]):
    cur = conn.cursor()

    courses_data = [(course_id, *attributes) for course_id, attributes in courses_dict.items()]
    
    sql = """
    INSERT INTO courses (course_code, short_course_code, name_english, name_korean, degree_type, campus, credits, instructor_id, course_language, description_english, description_korean)
    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    cur.executemany(sql, courses_data)
    conn.commit()
    cur.close()

def insert_time_room_placements(conn, time_room_placements: list[list[str]]):
    cur = conn.cursor()

    sql = """
    INSERT INTO time_room_placements (course_id, day_of_week, start_time, end_time, classroom)
    SELECT c.id, %s, %s, %s, %s
    FROM courses c
    WHERE c.course_code = %s
    """
    # Notice: we now bind (day_of_week, start, end, classroom, course_code)
    # so reorder each row accordingly
    formatted_data = [(day, start, end, room, course_code) for course_code, day, start, end, room in time_room_placements]

    cur.executemany(sql, formatted_data)
    conn.commit()
    cur.close()
    
def parse_time_room_string(s: str, course_id: str) -> list[list[str]]:
    # Regex pattern:
    # - optional 【...】 at the start (module name etc.)
    # - day_of_week: one Korean character (월화수목금토일)
    # - start_time-end_time (HH:MM-HH:MM)
    # - classroom inside 【...】
    import re
    DAY_MAP = {"월": 1, "화": 2, "수": 3, "목": 4, "금": 5, "토": 6, "일": 7}

    pattern = re.compile(r"(월|화|수|목|금|토|일)(\d{2}:\d{2})-(\d{2}:\d{2})【(\d+)】")

    matches = pattern.findall(s)
    results = []


    for day, start, end, room in matches:
        results.append([course_id, DAY_MAP[day], start, end, room])
    return results




if __name__ == "__main__":
    pool = pooling.MySQLConnectionPool(pool_name="mypool", pool_size=5, **DB_CONFIG)

    session = requests.Session()
    initialize_cookies(session)
    all_departments = get_all_departments(session)
    all_courses = {}
    all_time_room_placements = []
    for i in range(1, 4):
        for dep_com_cd in all_departments:
            courses_response = get_courses(session, dep_com_cd, i)
            course_ids, course_attributes = parse_ssv(courses_response.text, COURSE_ID, COURSE_ATTRIBUTES)

            for course_id, attributes_sub in zip(course_ids, course_attributes):
                if course_id in all_courses.keys():
                    continue

                descriptions = get_parsed_course_descriptions(session, attributes_sub[COURSE_ATTRIBUTES.index("HAKSU_NO")])
                attributes_sub.extend(descriptions)
                
                time_room_index = COURSE_ATTRIBUTES.index("GYOSI_NAME")
                time_room_placements = attributes_sub[time_room_index]
                all_time_room_placements.extend(parse_time_room_string(time_room_placements, course_id))
                attributes_no_time_room = attributes_sub[:time_room_index] + attributes_sub[time_room_index+1:]
                all_courses[course_id] = attributes_no_time_room

    
    insert_courses(pool.get_connection(), all_courses)
    insert_time_room_placements(pool.get_connection(), all_time_room_placements)
    print("done")