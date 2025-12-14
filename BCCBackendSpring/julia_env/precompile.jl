# Lightweight precompile driver to bake hot paths into the sysimage without touching real DB
using Dates
using DataFrames
using BCCOptimizer

# Maybe one tiny call just to force load of main functions:
using Dates, DataFrames

all_courses = DataFrame(
    id = [1],
    course_code = ["A"],
    name_english = ["x"],
    credits = [5],
    campus = [1],
    degree_type = ["BSc"],
    instructor_id = [1],
    category_id = [1],
    category = ["c1"],
    course_language = ["EN"],
    day_of_week = [1],
    start_time = [Time(9)],
    end_time = [Time(10)],
)

all_course_majors = DataFrame(course_id=[1], major_id=[1])
unique_timeslot_df = all_courses[:, ["day_of_week","start_time","end_time"]]

minute_preference = Dict((1, 0) => 1)
subject_preference = Dict("c1" => 1)
prof_preference = Dict(1 => 1)

BCCOptimizer.find_k_best_solutions(1, all_courses, all_course_majors, unique_timeslot_df,
    "HiGHS", 0.9, 5, 5,
    minute_preference, 1.0, subject_preference, 1.0,
    prof_preference, 0, 2, 0, Int[], 1)