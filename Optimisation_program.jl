# import Pkg; Pkg.add("HiGHS"); Pkg.add("Cbc"); Pkg.add("JuMP"); Pkg.add("SparseArrays"), Pkg.add("MySQL"), Pkg.add("DataFrames"), Pkg.add("DBInterface"), Pkg.add("Dates"), Pkg.add("JSON"), Pkg.add("Base64");

##########################################
############ Import packages #############
##########################################
using HiGHS, Cbc, JuMP, SparseArrays, LinearAlgebra, DelimitedFiles, MySQL, DataFrames, DBInterface, Dates,JSON, Base64



##########################################
########### Solver settings ##############
##########################################
solver_type = ["HiGHS", "Cbc", "SCIP"][1]
if solver_type == "HiGHS"
    using HiGHS
elseif solver_type == "Cbc"
    using Cbc
elseif solver_type == "SCIP"
    using SCIP
end
MIPGap = 0.0
##########################################
############# Load the data ##############
##########################################

function load_data()
    host = get(ENV, "DB_HOST", "courses_mysql")
    user = get(ENV, "DB_USER", "appuser")
    pass = get(ENV, "DB_PASS", "apppass")
    db   = get(ENV, "DB_NAME", "coursesdb")
    port = parse(Int, get(ENV, "DB_PORT", "3306"))

    conn = DBInterface.connect(MySQL.Connection, host, user, pass; db=db, port=port)

    # conn = DBInterface.connect(MySQL.Connection, "127.0.0.1", "appuser", "apppass"; db="coursesdb", port=3306)
    stmt = DBInterface.prepare(conn, "SELECT c.id, c.course_code, c.name_english, c.credits, c.campus, c.degree_type, c.instructor_id, c.category_id, ct.category, c.course_language, p.day_of_week, p.start_time, p.end_time FROM courses c LEFT JOIN time_room_placements p ON c.id = p.course_id LEFT JOIN categories ct ON ct.id = c.category_id ORDER BY c.id, p.day_of_week, p.start_time")
    all_courses = DataFrame(DBInterface.execute(stmt))
    DBInterface.close!(stmt)
    DBInterface.close!(conn)
    unique_timeslot_df = sort!(unique(all_courses[:,["day_of_week", "start_time", "end_time"]]), ["day_of_week", "start_time", "end_time"])
    
    return all_courses, unique_timeslot_df
end

##########################################
########### Helper functions #############
##########################################
function where_equal(snippet::DataFrameRow, original_df::DataFrame)
    mask = map(eachrow(original_df)) do r
        all(isequal(r[c], snippet[c]) for c in names(snippet))
    end
    return findall(mask)
end

function id_to_row(id::Int, df::DataFrame)
    return where_equal(DataFrame("id" => id)[1, :], df)[1]
end

function create_id_to_row_dict(df::DataFrame)
    id_to_row_dict = Dict{Int, Int}()
    for i in 1:size(df)[1]
        id_value = df[i, "id"]
        id_to_row_dict[id_value] = id_to_row(Int(id_value), df)
    end
    return id_to_row_dict
end

function create_course_exclusion_list(course_exclusion_ids::Vector{Int}, df::DataFrame)
    course_exclusion_list = Vector{Int}(undef, maximum(df.id))
    for i in 1:maximum(df.id)
        if i in course_exclusion_ids
            course_exclusion_list[i] = 1
        end
    end
    return course_exclusion_list
end

function create_coursecodes_from_solution(solutions::Vector{Vector{Int}})
    coursecodes = Vector{Vector{String}}(undef, length(solutions))
    for i in 1:length(solutions)
        coursecodes[i] = [id_to_coursecode(j, df) for j in 1:length(solutions[i]) if solutions[i][j] == 1]
    end
    return coursecodes
end


##########################################
############ Time management #############
##########################################
function create_time_to_int_dict(unique_timeslot_df::DataFrame)
    times_to_int_dict = Dict{Tuple{Int, Time}, Int}()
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

function create_timeslot_preference_dict(minute_preference::Dict{Tuple{Int, Int}, Int}, unique_timeslot_df::DataFrame)
    timeslot_preference_dict = Dict{Int, Int}()
    times_to_int_dict = create_time_to_int_dict(unique_timeslot_df)
    for i in 1:size(unique_timeslot_df)[1]
        day_of_week, start_time, end_time = unique_timeslot_df[i, :]
        if ismissing(day_of_week) || ismissing(start_time) || ismissing(end_time)
            timeslot_preference_dict[i] = minute_preference[(-1, -1)]
            continue
        end
        
        start_time = times_to_int_dict[(day_of_week, start_time)]
        end_time = times_to_int_dict[(day_of_week, end_time)]

        for j in 1:(end_time - start_time)
            key = (day_of_week, start_time + j - 1)
            current_pref = get(minute_preference, key, 0)  # usa 0 si no existe
            if current_pref < timeslot_preference_dict[i]
                timeslot_preference_dict[i] = current_pref
            end
        end
    end
    return timeslot_preference_dict
end

function create_course_timeslot_preference_dict(timeslot_preference_dict::Dict{Int, Int},df::DataFrame, unique_timeslot_df::DataFrame)
    course_timeslot_preference_dict = Dict{Int, Int}()
    for i in 1:maximum(df.id)
        for j in where_equal(df[i, "id"])
            if i != where_equal(df[i, "id"])[1]
                break
            end
            course_timeslot = df[j, [:day_of_week, :start_time, :end_time]]
            n = where_equal(course_timeslot, unique_timeslot_df)[1]
            if j == where_equal(df[i, "id"])[1] || n < course_timeslot_preference_dict[i]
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
        course_subject_preference_dict[i] = subject_preference[all_courses[n, "tag"]]
    end
    return course_subject_preference_dict
end




##########################################
############## Build model ###############
##########################################
function buildModel(all_courses::DataFrame, unique_timeslot_df::DataFrame, solver_type::String, MIPGap::Float64, credits_goal::Int, minute_preference::Dict{Tuple{Int, Int}, Int}, timeslot_weight::Float64, subject_preference::Dict{String, Int}, subject_weight::Float64, professor_preference::Dict{Int, Int}, campus_preference::Int, maximum_courses_per_day::Int, language_preference::Int, course_exclusion_ids::Vector{Int})
    # Gather information from relevant columns
    ids = all_courses.id
    days = all_courses.day_of_week
    start_times = all_courses.start_time
    end_times = all_courses.end_time
    instructors = all_courses.instructor_id
    credits = all_courses.credits
    names = all_courses.name_english
    campuses = all_courses.campus
    id_to_row = create_id_to_row_dict(all_courses)
    course_exclusion_list = create_course_exclusion_list(course_exclusion_ids, all_courses)
    
    # Define parameters
    n = maximum(ids)
    h = size(unique_timeslot_df)

    # Create preference dictionaries
    timeslot_preference_dict = create_timeslot_preference_dict(minute_preference, unique_timeslot_df)
    course_timeslot_preference_dict = create_course_timeslot_preference_dict(timeslot_preference_dict)
    course_subject_preference_dict = create_course_subject_preference_dict(subject_preference)

    # Define the optimization model
    if solver_type == "HiGHS"
         myModel = Model(HiGHS.Optimizer)
    elseif solver_type == "Cbc"
         myModel = Model(Cbc.Optimizer)
    elseif solver_type == "SCIP"
         myModel = Model(SCIP.Optimizer)
    end
    set_optimizer_attribute(myModel, "MIPGap", MIPGap)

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
    return myModel, x
end


##########################################
########### Find k best sols #############
##########################################
function find_k_best_solutions(k::Int, all_courses::DataFrame, unique_timeslot_df::DataFrame, solver_type::String, MIPGap::Float64, credits_goal::Int, minute_preference::Dict{Tuple{Int, Int}, Int}, timeslot_weight::Float64, subject_preference::Dict{String, Int}, subject_weight::Float64, professor_preference::Dict{Int, Int}, campus_preference::Int, maximum_courses_per_day::Int, language_preference::Int, course_exclusion_ids::Vector{Int})
    solutions = Vector{Vector{Int}}(undef, k)
    obj_vals = Vector{Float64}(undef, k)
    model, x = buildModel(all_courses, unique_timeslot_df, solver_type, MIPGap, credits_goal, minute_preference, timeslot_weight, subject_preference, subject_weight, professor_preference, campus_preference, maximum_courses_per_day, language_preference, course_exclusion_ids)

    # Optimize k times to find k best solutions
    for i in 1:k
        # Optimize model
        optimize!(model)

        # Check if there is a feasible solution
        term = termination_status(model)
        has_sol = primal_status(model) in (MOI.FeasiblePoint, MOI.NearlyFeasiblePoint) ||
                  term in (MOI.OPTIMAL, MOI.LOCALLY_SOLVED)

        if !has_sol
            println("The problem does not have k solutions")
            break
        end


        # Save solution and objective value
        current_sol = JuMP.value.(x)
        current_solution = map(v -> v > 1 - tol ? 1 : (v < tol ? 0 : round(Int, v)), current_sol)
        solutions[i] = current_solution 
        obj_vals[i] = JuMP.objective_value(model)

        # Add constraint to exclude current solution
        @constraint(model, sum(x[i] for i in 1:length(x) if current_solution[i] > 0) <= (sum(current_solution) - 1e-4))
    end
    return solutions, obj_vals
end

##########################################
############# Main function ##############
##########################################

function main(args::Vector{String}, solver_type::String="HiGHS", MIPGap::Float64=0.0, k::Int64=3, outfile::String="optimal_courses.txt")
    all_courses, unique_timeslot_df = load_data()
    println("Loaded $(size(all_courses, 1)) course entries from the database.")

    credits_goal = parse(Int, args[1])
    json_str = String(base64decode(args[2]))
    parsed = JSON.parse(json_str)  
    dict_str = Dict(collect(pairs(parsed)))
    println("Parsed minute preference dictionary with $(length(dict_str)) entries.")
    println("Example entry: $(first(collect(dict_str)))")
    minute_preference = Dict(
        Tuple(parse.(Int, split(strip(string(k), ['[', ']']), ','))) => Int(v)
        for (k, v) in dict_str
    )

    timeslot_weight = parse(Float64, args[3])

    json_str2 = String(base64decode(args[4]))
    subject_preference_str = JSON.parse(json_str2)
    subject_preference = Dict(
        obj["category"] => Int(obj["preference"])
        for obj in subject_preference_str
    )
    
    subject_weight = parse(Float64, args[5])

    json_str3 = String(base64decode(args[6]))
    prof_pref_str = JSON.parse(json_str3)
    professor_preference = Dict(
        Int(obj["professorId"]) => Int(obj["preference"])
        for obj in prof_pref_str
    )

    campus_preference = parse(Int, args[7])
    maximum_courses_per_day = parse(Int, args[8])
    language_preference = parse(Int, args[9])

    raw_ids = strip(args[10]) 

    if isempty(raw_ids) || raw_ids == "[]"
        course_exclusion_ids = Int64[]
    else
        
        clean = replace(raw_ids, ['[', ']'] => "")
        course_exclusion_ids = parse.(Int64, split(clean, ','))
    end


    t0 = time()

    courses, _ = find_k_best_solutions(k, all_courses, unique_timeslot_df, solver_type, MIPGap, credits_goal, minute_preference, timeslot_weight, subject_preference, subject_weight, professor_preference, campus_preference, maximum_courses_per_day, language_preference, course_exclusion_ids)
    
    t1 = time() - t0
    println("Solve time: $(round(t1, digits=3)) seconds")
    coursecodes = create_coursecodes_from_solution(courses)

    writedlm(outfile, coursecodes)
end

#########################################
######### Run the main function #########
#########################################
if abspath(PROGRAM_FILE) == @__FILE__
    main(ARGS,"HiGHS", 0.0, 3,"optimal_courses.txt")
end
