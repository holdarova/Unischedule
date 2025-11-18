import re

class ResponseParser:
    @staticmethod
    def parse_ssv(text: str, id: str, attributes: list[str]) -> tuple[list[str], list[list[str]]]:
        fst_sep = "\x1e"
        snd_sep = "\x1f"
        lines = text.split(fst_sep)
        row_headers = lines[4].split(snd_sep)

        data_rows = [line.split(snd_sep) for line in lines[5:-1]]
        attr_dictionary = ResponseParser._get_attribute_dictionary(row_headers, data_rows)
        attributes_list = []
        for attribute in attributes:
            attributes_list.append(attr_dictionary.get(attribute))
        transposed_list = [list(row) for row in zip(*attributes_list)]
        return attr_dictionary.get(id), transposed_list

    @staticmethod
    def _get_attribute_dictionary(row_headers, data_rows):
        attr_dictionary = {}
        for i, header in enumerate(row_headers):
            if ":" in header:
                header = header.split(":")[0]
            attr_vals = [row[i] for row in data_rows]
            attr_dictionary[header] = attr_vals
        return attr_dictionary

    @staticmethod
    def parse_time_room_string(s: str, course_id: str) -> list[list[str]]:
        # Regex pattern:
        # - optional 【...】 at the start (module name etc.)
        # - day_of_week: one Korean character (월화수목금토일)
        # - start_time-end_time (HH:MM-HH:MM)
        # - classroom inside 【...】
        import re
        DAY_MAP = {"월": 1, "화": 2, "수": 3, "목": 4, "금": 5, "토": 6, "일": 7}

        pattern = re.compile(r"(월|화|수|목|금|토|일)(\d{2}:\d{2})-(\d{2}:\d{2})【([^】]+)】")

        matches = pattern.findall(s)
        results = []

        for day, start, end, room in matches:
            classroom = None if room == "미지정" else room # "미지정" means "not assigned"
            results.append([course_id, DAY_MAP[day], start, end, classroom])
        return results
    
    @staticmethod
    def parse_credits_string(s: str):
        
        parenthesis_start = s.find("(")
        if parenthesis_start == -1:
            return s
        return s[:parenthesis_start]

