import logging
import requests

logger = logging.getLogger(__name__)

class CourseApiClient:
    BASE_URL = "https://kingoinfo.skku.edu/gaia/E_NHSSU900020M"
    COURSE_BASE_URL = "https://kingoinfo.skku.edu/gaia/E_NHSSU900010P"

    def __init__(self):
        self.session = requests.Session()
        self._initialize_cookies()

    def _initialize_cookies(self):
        login_url = "https://kingoinfo.skku.edu/gaia/E_NCommon/sessionLogin.do"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
        }
        try:
            login_resp = self.session.post(url=login_url, headers=headers)
            login_resp.raise_for_status()
        except requests.RequestException as e:
            logger.error(f"Failed to initialize cookies: {e}")
            raise

    def _make_post_request(self, url: str, body: str):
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
        try:
            response = self.session.post(url, headers=headers, data=body)
            response.raise_for_status()
            return response
        except requests.RequestException as e:
            logger.error(f"POST Request failed: {e}")
            raise

    def get_colleges(self):
        url = f"{self.BASE_URL}/selectBizType03.do"
        body = (
            f"SSV:utf-8\u001eWMONID={self.session.cookies.get('WMONID')}\u001eJOJIK_GB=31\u001eYEAR=2025\u001eTERM=20"
            "\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsTongHakbu\u001e_TRANSACTION_ID=selectBizType03"
            "\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsTongHakbu=dsTongHakbu\u001e_MENU_ID=3"
            "\u001e_PGM_ID=NHSSU030840M\u001e_SESSION_ID=\u001e"
        )
        return self._make_post_request(url, body)

    def get_departments(self, com_cd: str):
        url = f"{self.BASE_URL}/selectBizType04.do"
        body = (
            f"SSV:utf-8\u001eWMONID={self.session.cookies.get('WMONID')}\u001eJOJIK_GB=31\u001eYEAR=2025\u001eTERM=20"
            f"\u001eTONG_HAKBU={com_cd}\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsHakgwa\u001e_TRANSACTION_ID=selectBizType04"
            "\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsHakgwa=dsHakgwa\u001e_MENU_ID=3"
            "\u001e_PGM_ID=NHSSU030840M\u001e_SESSION_ID=\u001e"
        )
        return self._make_post_request(url, body)

    def fetch_department_courses(self, dep_com_cd: str, campus_gb: int):
        url = f"https://kingoinfo.skku.edu/gaia/NHSSU030530M/selectMain.do"
        body = (
            f"SSV:utf-8\u001eWMONID={self.session.cookies.get('WMONID')}\u001eYEAR=2025\u001eTERM=20"
            f"\u001eHAKGWA_CD={dep_com_cd}\u001eROAD_MAP=%\u001eCAMPUS_GB={campus_gb}\u001eHAK_JIBJUNG=0\u001e_FIRST_IN_DS_NM=\u001e_FIRST_OUT_DS_NM=dsGrdMain\u001e_TRANSACTION_ID=selectMain"
            "\u001e_ALL_IN_DS_NM=\u001e_ALL_OUT_DS_NM=dsGrdMain=dsGrdMain\u001e_MENU_ID=3"
            "\u001e_PGM_ID=NHSSU030840M\u001e_SESSION_ID=\u001e"
        )
        return self._make_post_request(url, body)

    def fetch_course_description(self, course_id: str):
        url = f"{self.COURSE_BASE_URL}/select02.do"
        body = (
            f"SSV:utf-8\u001e"
            f"WMONID={self.session.cookies.get('WMONID')}\u001e"
            "YEAR=2025\u001e"
            f"HAKSU_NO={course_id}"
        )
        body = (
            "SSV:utf-8\u001e"
            f"WMONID={self.session.cookies.get('WMONID')}\u001e"
            "YEAR=2025\u001e"
            f"HAKSU_NO={course_id}\u001e"
            "_FIRST_IN_DS_NM=\u001e"
            "_FIRST_OUT_DS_NM=dsSelect02\u001e"
            "_TRANSACTION_ID=select02\u001e"
            "_ALL_IN_DS_NM=\u001e"
            "_ALL_OUT_DS_NM=dsSelect02=dsSelect02\u001e"
            "_MENU_ID=3\u001e"
            "_PGM_ID=NHSSU900010P\u001e"
            "_SESSION_ID=\u001e"
        )
        return self._make_post_request(url, body)