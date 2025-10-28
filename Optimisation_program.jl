# import Pkg; Pkg.add("HiGHS"); Pkg.add("Cbc"); Pkg.add("JuMP"); Pkg.add("SparseArrays"), Pkg.add("MySQL"), Pkg.add("DataFrames"), Pkg.add("DBInterface"), Pkg.add("Dates")
##########################################
############ Import packages #############
##########################################
using HiGHS, Cbc, JuMP, SparseArrays, LinearAlgebra, DelimitedFiles, MySQL, DataFrames, DBInterface, Dates

##########################################
############# Load the data ##############
##########################################
function load_data()
    conn = DBInterface.connect(MySQL.Connection, "127.0.0.1", "appuser", "apppass"; db="coursesdb", port=3306)
    stmt = DBInterface.prepare(conn, "SELECT c.id, c.course_code, c.name_english, c.credits, c.campus, c.degree_type, c.instructor_id, c.cluster, c.course_language, p.day_of_week, p.start_time, p.end_time FROM courses c LEFT JOIN time_room_placements p ON c.id = p.course_id ORDER BY c.id, p.day_of_week, p.start_time")
    all_courses = DataFrame(DBInterface.execute(stmt))
    DBInterface.close!(stmt)
    DBInterface.close!(conn)
    unique_timeslot_df = sort!(unique(all_courses[:,["day_of_week", "start_time", "end_time"]]), ["day_of_week", "start_time", "end_time"])
    return all_courses, unique_timeslot_df
end

##########################################
########### Helper functions #############
##########################################
function where_equal(snippet::DataFrameRow, original_df::DataFrame = all_courses)
    mask = map(eachrow(original_df)) do r
        all(isequal(r[c], snippet[c]) for c in names(snippet))
    end
    return findall(mask)
end

function id_to_row(id::Int, df::DataFrame = all_courses)
    return where_equal(DataFrame("id" => id)[1, :], df)[1]
end

function create_id_to_row_dict(df::DataFrame = all_courses)
    id_to_row_dict = Dict{Int, Int}()
    for i in 1:size(df)[1]
        id_to_row_dict[df[i, "id"]] = id_to_row(i)
    end
    return id_to_row_dict
end

##########################################
############ Time management #############
##########################################
function create_time_to_minutes_dict(unique_timeslot_df::DataFrame)
    times_to_int_dict = Dict{Tuple{Int8, Time}, Int}()
    for i in 1:size(unique_timeslot_df)[1]
        day_of_week, start_time, end_time = unique_timeslot_df[i, :]
        if day_of_week == missing
            times_to_int_dict[(day_of_week, start_time)] = missing
        end
        first_time_of_day = unique_timeslot_df[unique_timeslot_df.day_of_week .== day_of_week, :][1, "start_time"]
        times_to_int_dict[(day_of_week, start_time)] = Dates.value(start_time - first_time_of_day)/(1000000000*60)
        times_to_int_dict[(day_of_week, end_time)] = Dates.value(end_time - first_time_of_day)/(1000000000*60)
    end
    return times_to_int_dict
end

function create_timeslot_preference_dict(minute_preference::Dict{Tuple{Int, Int}, Int})
    timeslot_preference_dict = Dict{Int, Int}()
    for i in 1:size(unique_timeslot_df)[1]
        day_of_week, start_time, end_time = unique_timeslot_df[i, :]
        if day_of_week == missing
            timeslot_preference_dict[i] = minute_preference[(-1, -1)]
            continue
        end
        start_time = create_time_to_minutes_dict(start_time)
        end_time = create_time_to_minutes_dict(end_time)
        for j in 1:(end_time - start_time)
            if j == 1
                timeslot_preference_dict[i] = minute_preference[(day_of_week, start_time)]
            elseif minute_preference[(day_of_week, start_time+j-1)] < timeslot_preference_dict[i]
                timeslot_preference_dict[i] = timeslot_preference[(day_of_week, start_time+j-1)]
            end
        end
    end
    return timeslot_preference_dict
end

function create_course_timeslot_preference_dict(timeslot_preference_dict::Dict{Int, Int})
    course_timeslot_preference_dict = Dict{Int, Int}()
    for i in 1:maximum(all_courses.id)
        for j in where_equal(all_courses[i, "id"])
            if i != where_equal(all_courses[i, "id"])[1]
                break
            end
            course_timeslot = all_courses[j, [:day_of_week, :start_time, :end_time]]
            n = where_equal(course_timeslot, unique_timeslot_df)[1]
            if j == where_equal(all_courses[i, "id"])[1] || n < course_timeslot_preference_dict[i]
                course_timeslot_preference_dict[i] = timeslot_preference_dict[n]
            end
        end
    end
    return course_timeslot_preference_dict
end

##########################################
####### Course subject preference ########
##########################################
function create_course_subject_preference_dict(subject_preference::Dict{String, Int})
    course_subject_preference_dict = Dict{Int, Int}()
    for i in 1:maximum(all_courses.id)
        n = where_equal(all_courses[i, "id"])[1]
        course_subject_preference_dict[i] = subject_preference[all_courses[n, "cluster"]]
    end
    return course_subject_preference_dict
end


##########################################
########## Optimization model ############
##########################################
function OptimizeSchedule(all_courses::DataFrame, unique_timeslot_df::DataFrame, credits_goal::Int, minute_preference::Dict{Tuple{Int, Int}, Int}, timeslot_weight::Float64, subject_preference::Dict{String, Int8}, subject_weight::Float64, professor_preference::Dict{Int, Int8}, campus_preference::Int8, maximum_courses_per_day::Int8, language_preference::Int8, course_exclusion_list::Vector{Bool})
    # Gather information from relevant columns
    ids = all_courses.id
    days = all_courses.day_of_week
    start_times = all_courses.start_time
    end_times = all_courses.end_time
    instructors = all_courses.instructor_id
    credits = all_courses.credits
    names = all_courses.name_english
    campuses = all_courses.campus
    id_to_row = create_id_to_row_dict()
    
    # Define parameters
    n = size(Maximum(ids))[1]
    h = size(unique_timeslot_df)[1]

    # Create preference dictionaries
    timeslot_preference_dict = create_timeslot_preference_dict(minute_preference)
    course_timeslot_preference_dict = create_course_subject_preference_dict(timeslot_preference_dict)
    course_subject_preference_dict = create_course_subject_preference_dict(subject_preference)

    # Define the optimization model
    myModel = Model(HiGHS.Optimizer)

    # Define decision variables
    @variable(myModel, x[1:n], Bin)

    # Define the objective function
    @objective(myModel, Max, sum(x[i](timeslot_weight * course_timeslot_preference_dict[i] + subject_weight * course_subject_preference_dict[i]) for i=1:n))


    ########### Define constraints ###########
    # Exclude certain courses
    @constraint(myModel, [i=1:n], x[i] <= (course_exclusion_list[i] ? 0 : 1))
    # Sum of credits must equal credits_goal
    @constraint(myModel, sum(x[i] * credits[id_to_row[i]] for i=1:n) == credits_goal)
    # Only preferred professors
    @constraint(myModel, [i=1:n], x[i] <= professor_preference[instructors[id_to_row[i]]])
    # Only courses with timeslot preference > 0
    @constraint(myModel, [i=1:n], x[i] <= course_timeslot_preference_dict[i])
    # Only courses of somewhat interest
    @constraint(myModel, [i=1:n], x[i] <= course_subject_preference_dict[i])
    # No time conflicts
    @constraint(myModel, [i=1:n, j=1:n; i != j && days[id_to_row[i]] == days[id_to_row[j]] && !((end_times[id_to_row[i]] <= start_times[id_to_row[j]]) == (start_times[id_to_row[i]] <= end_times[id_to_row[j]]))], x[i] + x[j] <= 1)
    # No time conflicts for different campuses
    @constraint(myModel, [i=1:n, j=1:n; i != j && days[id_to_row[i]] == days[id_to_row[j]] && Set((campuses[id_to_row[i]], campuses[id_to_row[j]])) == Set((1, 2)) && !((end_times[id_to_row[i]] + Dates.Minute(90) <= start_times[id_to_row[j]]) == (start_times[id_to_row[i]] <= end_times[id_to_row[j]] + Dates.Minute(90)))], x[i] + x[j] <= 1)
    # No duplicate courses
    @constraint(myModel, [i=1:n, j=1:n; i < j && names[id_to_row[i]] == names[id_to_row[j]]], x[i] + x[j] <= 1)
    # Only courses on preferred campus
    @constraint(myModel, [i=1:n], x[i] <= ((campuses[id_to_row[i]] == campus_preference || (campus_preference <= 0 && campuses[id_to_row[i]] in filter(!=(-campus_preference, [1,2,3])))) ? 1 : 0))
    # Maximum courses per day
    @constraint(myModel, [d=minimum(days):maximum(days)], sum(x[i] for i=1:n if days[id_to_row[i]] == d) <= maximum_courses_per_day)
    # Language preference
    @constraint(myModel, [i=1:n], x[i] <= ((language_preference == 0 || (all_courses[id_to_row[i], "course_language"] == "일반수업" && language_preference == 1) || (all_courses[id_to_row[i], "course_language"] == "국제어수업" && language_preference == 2)) ? 1 : 0))

    # Solve the optimization problem
    optimize!(myModel)

    if termination_status(myModel) == MOI.OPTIMAL
        println("Objective value: ", JuMP.objective_value(myModel))
        println("x = ", JuMP.value.(x))
    else
        println("Optimize was not succesful. Return code: ", termination_status(myModel))
    end
    courses = JuMP.value.(x)
    return courses
end


##########################################
############# Main function ##############
##########################################
function id_to_coursecode(id::Int, df::DataFrame = all_courses)
    course_id = where_equal(DataFrame("id" => id)[1, :], df)[1]
    return df[course_id, "course_code"]
end


function main()
    df, unique_timeslot_df = load_data()
    print(df[1:5, "course_language"])
    # (
    # credits_goal,
    # minute_preference,
    # timeslot_weight,
    # subject_preference,
    # subject_weight,
    # professor_preference,
    # campus_preference,
    # maximum_courses_per_day,
    # language_preference,
    # course_exclusion_list
    # ) = read_params("params.txt")

    # courses = OptimizeSchedule(df, unique_timeslot_df, credits_goal, minute_preference, timeslot_weight, subject_preference, subject_weight, professor_preference, campus_preference, maximum_courses_per_day, language_preference, course_exclusion_list)

    # coursecodes = [id_to_coursecode(i, df) for i in 1:length(courses) if courses[i] > 0]

    # writedlm(outfile, coursecodes)
end

#########################################
######### Run the main function #########
#########################################
main()