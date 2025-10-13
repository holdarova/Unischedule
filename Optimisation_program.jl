import Pkg; Pkg.add("HiGHS"); Pkg.add("Cbc"); Pkg.add("JuMP"); Pkg.add("SparseArrays"), Pkg.add("MySQL"), Pkg.add("DataFrames"), Pkg.add("DBInterface"), Pkg.add("Dates")
using HiGHS, Cbc, JuMP, SparseArrays, LinearAlgebra, DelimitedFiles, MySQL, DataFrames, DBInterface, Dates
conn = DBInterface.connect(MySQL.Connection, "127.0.0.1", "appuser", "apppass"; db="coursesdb", port=3306)

stmt = DBInterface.prepare(conn, "SELECT c.id, c.credits, c.campus, c.degree_type, c.instructor_id, c.cluster, p.day_of_week, p.start_time, p.end_time FROM courses c LEFT JOIN time_room_placements p ON c.id = p.course_id ORDER BY c.id, p.day_of_week, p.start_time")
all_courses = DataFrame(DBInterface.execute(stmt))
DBInterface.close!(stmt)
DBInterface.close!(conn)
unique_timeslot_df = sort!(unique(all_courses[:,["day_of_week", "start_time", "end_time"]]), ["day_of_week", "start_time", "end_time"])

print(all_courses[1,"end_time"] , "\n", all_courses[1,"start_time"], "\n")
print(Dates.value(all_courses[1,"end_time"] - all_courses[1,"start_time"])/(1000000000*60) , "\n")

function create_time_to_minutes_dict(unique_timeslot_df::DataFrame)
    times_to_int_dict = Dict{Tuple{Int8, Time}, Int}()
    for i in 1:size(unique_timeslot_df)[1]
        day_of_week, start_time, end_time = unique_timeslot_df[i, :]
        first_time_of_day = unique_timeslot_df[unique_timeslot_df.day_of_week .== day_of_week, :][1, "start_time"]
        times_to_int_dict[(day_of_week, start_time)] = Dates.value(start_time - first_time_of_day)/(1000000000*60)
    end
    return times_to_int_dict
end

function create_timeslot_preference_dict(timeslot_preference::Matrix{Int})
    timeslot_preference_dict = Dict{Int, Int}()
    for i in 1:size(unique_timeslot_df)[1]
        day_of_week, start_time, end_time = unique_timeslot_df[i, :]
        #something is missing here
        timeslot_preference_dict[i] = 0
    end
    return timeslot_preference_dict
end

function create_course_timeslot_preference_dict(course_timeslot_preference_dict::Dict{Int, Int}, timeslot_preference_dict::Dict{Int, Int})
    for i in 1:size(all_courses)[1]
        course_timeslot_preference_dict[i] = timeslot_preference_dict[course_timeslot_int(i)]
    end
    return course_timeslot_preference_dict
end

function create_course_subject_preference_dict(subject_preference::Dict{String, Int})
    course_subject_preference_dict = Dict{Int, Int}()
    for i in 1:size(all_courses)[1]
        course_subject_preference_dict[i] = subject_preference[all_courses[i, "cluster"]]
    end
    return course_subject_preference_dict
end

function OptimizeSchedule(all_courses::DataFrame, credits_goal::Int, timeslot_preference::Matrix{Int}, timeslot_weight::Float64, subject_preference::Dict{String, Int}, subject_weight::Float64, professor_preference::Dict{Int, Int})
    myModel = Model(HiGHS.Optimizer)

    n = size(all_courses)[1]
    h = size(unique_timeslot_df)[1]
    timeslot_preference_dict = create_timeslot_preference_dict(timeslot_preference)
    course_timeslot_preference_dict = create_course_timeslot_preference_dict(course_timeslot_preference_dict, timeslot_preference_dict)
    course_subject_preference_dict = create_course_subject_preference_dict(subject_preference)
    @variable(myModel, x[1:n], Bin)

    @objective(myModel, Max, sum(x[i](timeslot_weight * course_timeslot_preference_dict[i] + subject_weight * course_subject_preference_dict[i]) for i=1:n))

    # Sum of credits must equal credits_goal
    @constraint(myModel, sum(x[i] * all_courses[i, "credits"] for i=1:n) == credits_goal)
    # Only preferred professors
    @constraint(myModel, [i=1:n], x[i] <= professor_preference[all_courses[i, "instructor_id"]])
    # Only courses with timeslot preference > 0
    @constraint(myModel, [i=1:n], x[i] <= course_timeslot_preference_dict[i])
    # Only courses of somewhat of interest
    @constraint(myModel, [i=1:n], x[i] <= course_subject_preference_dict[i])
    # No time conflicts
    @variable(myModel, R[1:h], Bin)
    optimize!(myModel)

    if termination_status(myModel) == MOI.OPTIMAL
        println("Objective value: ", JuMP.objective_value(myModel))
        println("x = ", JuMP.value.(x))
        println("R = ", JuMP.value.(R))
    else
        println("Optimize was not succesful. Return code: ", termination_status(myModel))
    end
    courses = JuMP.value.(x)
    r = JuMP.value.(R)
    return (courses, r)
end

# (courses, r) = OptimizeSchedule(all_courses)

# writedlm("courses.txt", courses)