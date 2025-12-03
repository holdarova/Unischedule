# Lightweight precompile driver to bake hot paths into the sysimage without touching real DB
using Dates
using DataFrames
using BCCOptimizer
# Minimal fake data to exercise model-building code
all_courses = DataFrame(
    id = [1, 2],
    course_code = ["A", "B"],
    name_english = ["x", "y"],
    credits = [5, 5],
    campus = ["A", "A"],
    degree_type = ["BSc", "BSc"],
    instructor_id = [1, 2],
    category_id = [1, 2],
    category = ["c1", "c2"],
    course_language = ["EN", "EN"],
    day_of_week = [1, 2],
    start_time = [Time(9), Time(10)],
    end_time = [Time(10), Time(11)],
)

unique_timeslot_df = sort!(unique(all_courses[:, ["day_of_week", "start_time", "end_time"]]),
                           ["day_of_week", "start_time", "end_time"])

minute_preference = Dict((1, 0) => 0, (2, 60) => 0)
subject_preference = Dict("c1" => 0, "c2" => 0)
prof_preference = Dict(1 => 1, 2 => 1)

# Call the heavy bits so they get compiled into the sysimage
BCCOptimizer.find_k_best_solutions(1, all_courses, unique_timeslot_df, "HiGHS", 0.0, 10,
    minute_preference, 1.0, subject_preference, 1.0, prof_preference, 1, 2, 0, Int[])

