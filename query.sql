SET NAMES utf8mb4;
SELECT COUNT(name_english)
FROM courses
WHERE course_language LIKE '%국제어수업%';