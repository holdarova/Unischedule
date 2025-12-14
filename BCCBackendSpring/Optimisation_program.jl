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
    host = get(ENV, "DB_HOST", "mysql")
    user = get(ENV, "DB_USER", "appuser")
    pass = get(ENV, "DB_PASS", "apppass")
    db   = get(ENV, "DB_NAME", "coursesdb")
    port = parse(Int, get(ENV, "DB_PORT", "3306"))

    conn = DBInterface.connect(MySQL.Connection, host, user, pass; db=db, port=port)

    # conn = DBInterface.connect(MySQL.Connection, "127.0.0.1", "appuser", "apppass"; db="coursesdb", port=3306)
    stmt = DBInterface.prepare(conn, "SELECT c.id, c.course_code, c.name_english, c.credits, c.campus, c.degree_type, c.instructor_id, c.category_id, ct.category, c.course_language, p.day_of_week, p.start_time, p.end_time FROM courses c LEFT JOIN time_room_placements p ON c.id = p.course_id LEFT JOIN categories ct ON ct.id = c.category_id ORDER BY c.id, p.day_of_week, p.start_time")
    all_courses = DataFrame(DBInterface.execute(stmt))
    DBInterface.close!(stmt)

    stmt2 = DBInterface.prepare(conn, "SELECT cm.course_id, cm.major_id FROM course_majors cm ORDER BY cm.id, cm.course_id")
    all_course_majors = DataFrame(DBInterface.execute(stmt2))
    DBInterface.close!(stmt2)

    DBInterface.close!(conn)
    unique_timeslot_df = sort!(unique(all_courses[:,["day_of_week", "start_time", "end_time"]]), ["day_of_week", "start_time", "end_time"])
    return all_courses, all_course_majors, unique_timeslot_df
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

function id_to_coursecode(id::Int, df::DataFrame)
    row_idx = where_equal(DataFrame("id" => id)[1, :], df)[1]
    return df[row_idx, :course_code]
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
        else
            course_exclusion_list[i] = 0
        end
    end
    return course_exclusion_list
end

function create_coursecodes_from_solution(solutions::Vector{Vector{Int}}, df::DataFrame)
    coursecodes = Vector{Vector{String}}(undef, length(solutions))
    if length(solutions) == 0
        return coursecodes
    end
    for i in eachindex(solutions)
        if length(solutions[i]) == 0
            coursecodes[i] = String[]
            continue
        end
        coursecodes[i] = [id_to_coursecode(Int64(j), df) for j in 1:length(solutions[i]) if solutions[i][j] == 1]
    end
    return coursecodes
end


##########################################
############ Time management #############
##########################################
function create_time_to_int_dict(unique_timeslot_df::DataFrame)
    times_to_int_dict = Dict{Tuple{Int, Time}, Int}()
    no_missing_df = dropmissing(unique_timeslot_df)
    for i in 1:size(no_missing_df)[1]
        day_of_week, start_time, end_time = no_missing_df[i, :]
        first_time_of_day = Time(9, 0)  # Corresponds to 9:00 AM
        times_to_int_dict[(day_of_week, start_time)] = Dates.value(start_time - first_time_of_day) / (1000000000 * 60)  # Convert to minutes
        times_to_int_dict[(day_of_week, end_time)] = Dates.value(end_time - first_time_of_day) / (1000000000 * 60)  # Convert to minutes
    end
    return times_to_int_dict
end

function create_timeslot_preference_dict(minute_preference::Dict{Tuple{Int, Int}, Int}, unique_timeslot_df::DataFrame)
    # minute preference: (day, minute_from_9am) => preference
    timeslot_preference_dict = Dict{Int, Int}() 
    times_to_int_dict = create_time_to_int_dict(unique_timeslot_df) # (day, start_or_end_time) => integer representation of time
    for i in 1:size(unique_timeslot_df)[1] 
        timeslot_preference_dict[i] = typemax(Int64) # Initialize as largest value
        day_of_week, start_time, end_time = unique_timeslot_df[i, :]
        if ismissing(day_of_week) || ismissing(start_time) || ismissing(end_time)
            timeslot_preference_dict[i] = minute_preference[(-1, -1)]
            continue
        end
        
        start_time = times_to_int_dict[(day_of_week, start_time)]
        end_time = times_to_int_dict[(day_of_week, end_time)]

        for minute in start_time:end_time
            key = (day_of_week, minute)
            current_pref = get(minute_preference, key, 0)  # usa 0 si no existe
            if current_pref < timeslot_preference_dict[i]
                timeslot_preference_dict[i] = current_pref
            end
        end
    end
    return timeslot_preference_dict
end

function create_course_timeslot_preference_dict(timeslot_preference_dict::Dict{Int, Int}, all_courses::DataFrame, unique_timeslot_df::DataFrame)
    course_timeslot_preference_dict = Dict{Int, Int}()
    for i in 1:size(all_courses)[1]
        course_id = all_courses[i, "id"]
        course_timeslot = all_courses[i, [:day_of_week, :start_time, :end_time]]
        unique_timeslot_row = where_equal(course_timeslot, unique_timeslot_df)[1] # Row number of unique_timeslot_df
        if !haskey(course_timeslot_preference_dict, course_id)
            course_timeslot_preference_dict[course_id] = timeslot_preference_dict[unique_timeslot_row]
        else
            if timeslot_preference_dict[unique_timeslot_row] < course_timeslot_preference_dict[course_id]
                course_timeslot_preference_dict[course_id] = timeslot_preference_dict[unique_timeslot_row]
            end
        end
    end
    return course_timeslot_preference_dict
end

##########################################
####### Course subject preference ########
##########################################
function create_course_subject_preference_dict(subject_preference::Dict{String, Int}, all_courses::DataFrame)
    course_subject_preference_dict = Dict{Int, Int}()
    for row in eachrow(all_courses)
        category = row[:category]
        course_subject_preference_dict[row[:id]] = get(subject_preference, category, 0)
    end
    return course_subject_preference_dict
end

function create_professor_inclusion_list(professor_preference::Dict{Int, Int}, instructors::Vector{Union{Missing, Int32}})
    for instr in instructors
        if ismissing(instr)
            continue
        end
        professor_inclusion_list[instr] = get(professor_preference, instr, 1)
    end
end

function create_course_professor_ok_dict(professor_preference::Dict{Int, Int}, instructors::AbstractVector{<:Union{Missing, Integer}}, id_to_row::Dict{Int, Int})
    prof_ok = Vector{Int}(undef, size(instructors)[1])

    for i in eachindex(id_to_row)
        instr = instructors[id_to_row[i]]
        prof_ok[i] = ismissing(instr) ? 1 : get(professor_preference, instr, 1)
    end
    return prof_ok
end

##########################################
######### Major_courses_helpers ##########
##########################################
function create_course_is_major(all_courses, all_course_majors, major_id)
    course_is_major = Dict{Int,Int}(course_id => 0 for course_id in all_courses.id)
    for course_id in all_courses.id
        major_id_list = all_course_majors[all_course_majors.course_id .== course_id, :major_id]
        if major_id in major_id_list
            course_is_major[course_id] = 1
        end
    end
    return course_is_major
end



##########################################
############## Build model ###############
##########################################
function buildModel(all_courses::DataFrame, all_course_majors::DataFrame, unique_timeslot_df::DataFrame, solver_type::String, MIPGap::Float64, credits_goal::Int, major_credits::Int, minute_preference::Dict{Tuple{Int, Int}, Int}, timeslot_weight::Float64, subject_preference::Dict{String, Int}, subject_weight::Float64, professor_preference::Dict{Int, Int}, campus_preference::Int, maximum_courses_per_day::Int, language_preference::Int, course_exclusion_ids::Vector{Int}, major_id)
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
    course_prof_ok = create_course_professor_ok_dict(professor_preference, instructors, id_to_row)
    course_is_major = create_course_is_major(all_courses, all_course_majors, major_id)
    # Define parameters 
    n = maximum(ids)
    h = size(unique_timeslot_df)
    

    # Create preference dictionaries
    timeslot_preference_dict = create_timeslot_preference_dict(minute_preference, unique_timeslot_df)
    course_timeslot_preference_dict = create_course_timeslot_preference_dict(timeslot_preference_dict, all_courses, unique_timeslot_df)
    course_subject_preference_dict = create_course_subject_preference_dict(subject_preference, all_courses)

    if solver_type == "HiGHS"
        myModel = Model(HiGHS.Optimizer)
        set_optimizer_attribute(myModel, "mip_rel_gap", MIPGap)

    elseif solver_type == "Cbc"
        myModel = Model(Cbc.Optimizer)
        set_optimizer_attribute(myModel, "MIPGap", MIPGap)

    elseif solver_type == "SCIP"
        myModel = Model(SCIP.Optimizer)
        set_optimizer_attribute(myModel, "MIPGap", MIPGap)
    end

    # Define decision variables
    @variable(myModel, x[1:n], Bin)

    # Define the objective function
    @objective(myModel, Max, sum(x[i]*(timeslot_weight * course_timeslot_preference_dict[i] + subject_weight * course_subject_preference_dict[i]) for i=1:n))

    ########### Define constraints ###########
    # Exclude certain courses
    @constraint(myModel, [i=1:n], x[i] <= (course_exclusion_list[i] == 1 ? 0 : 1)) # course exclusion list should basically just be inverted
    # Sum of credits must equal credits_goal
    @constraint(myModel, sum(x[i] * credits[id_to_row[i]] for i=1:n) == credits_goal)
    # Sum of major credits must equal major credits
    @constraint(myModel, sum(x[i] * credits[id_to_row[i]] * course_is_major[i] for i=1:n) == major_credits)
    # Only preferred professors
    @constraint(myModel, [i=1:n], x[i] <= course_prof_ok[i])
    # Only courses with timeslot preference > 0
    @constraint(myModel, [i=1:n], x[i] <= course_timeslot_preference_dict[i])
    # Only courses of somewhat interest
    @constraint(myModel, [i=1:n], x[i] <= course_subject_preference_dict[i])
    # No time conflicts
    for i in 1:n, j in i+1:n
        r_i = id_to_row[i]
        r_j = id_to_row[j]

        d_i = days[r_i]
        d_j = days[r_j]

        # Skip missing day-of-week
        if ismissing(d_i) || ismissing(d_j)
            continue
        end

        same_day = d_i == d_j

        if same_day &&
        !(end_times[r_i] <= start_times[r_j] ||
            end_times[r_j] <= start_times[r_i])
            
            @constraint(myModel, x[i] + x[j] <= 1)
        end
    end

    # No time conflicts for different campuses
    for i in 1:n, j in i+1:n
        ri = id_to_row[i]
        rj = id_to_row[j]

        same_day = days[ri] == days[rj]
        campus_transition = (campuses[ri] == 1 && campuses[rj] == 2) ||
                            (campuses[ri] == 2 && campuses[rj] == 1)

        # buffered overlap
        s_i = start_times[ri]
        e_i = end_times[ri] + Dates.Minute(90)

        s_j = start_times[rj]
        e_j = end_times[rj] + Dates.Minute(90)
        
        if ismissing(s_i) || ismissing(s_j)
            continue
        end

        overlap = !(e_i <= s_j || e_j <= s_i)

        if same_day && campus_transition && overlap
            @constraint(myModel, x[i] + x[j] <= 1)
        end
    end
    # No duplicate courses
    @constraint(myModel, [i=1:n, j=1:n; i < j && names[id_to_row[i]] == names[id_to_row[j]]], x[i] + x[j] <= 1)
    # Only courses on preferred campus
    allowed_campuses = 
    campus_preference > 0 ? [campus_preference] :
    setdiff([1,2,3], [-campus_preference])
    @constraint(myModel, [i=1:n],
        x[i] <= (campuses[id_to_row[i]] in allowed_campuses ? 1 : 0)
    )

    # @constraint(myModel, [i=1:n], x[i] <= ((campuses[id_to_row[i]] == campus_preference || (campus_preference <= 0 && campuses[id_to_row[i]] in filter(!=(-campus_preference, [1,2,3])))) ? 1 : 0))
    # Maximum courses per day
    valid_days = sort(unique(skipmissing(days)))

    for d in valid_days
        @constraint(myModel,
            sum(x[i] for i in 1:n if !ismissing(days[id_to_row[i]]) && days[id_to_row[i]] == d) <= maximum_courses_per_day
        )
    end
    # Language preference
    @constraint(myModel, [i=1:n], x[i] <= ((language_preference == 0 || (all_courses[id_to_row[i], "course_language"] == "일반수업" && language_preference == 1) || (all_courses[id_to_row[i], "course_language"] == "국제어수업" && language_preference == 2)) ? 1 : 0))
    return myModel, x
end


##########################################
########### Find k best sols #############
##########################################
function find_k_best_solutions(k::Int, all_courses::DataFrame, all_course_majors::DataFrame, unique_timeslot_df::DataFrame, solver_type::String, MIPGap::Float64, credits_goal::Int, major_credits, minute_preference::Dict{Tuple{Int, Int}, Int}, timeslot_weight::Float64, subject_preference::Dict{String, Int}, subject_weight::Float64, professor_preference::Dict{Int, Int}, campus_preference::Int, maximum_courses_per_day::Int, language_preference::Int, course_exclusion_ids::Vector{Int}, major_id)
    solutions = Vector{Vector{Int}}()
    obj_vals  = Float64[]
    model, x = buildModel(all_courses, all_course_majors, unique_timeslot_df, solver_type, MIPGap, credits_goal, major_credits, minute_preference, timeslot_weight, subject_preference, subject_weight, professor_preference, campus_preference, maximum_courses_per_day, language_preference, course_exclusion_ids, major_id)
    set_silent(model)
    for iter in 1:k
        optimize!(model)

        term = termination_status(model)
        pr = primal_status(model)

        has_sol = pr in (MOI.FEASIBLE_POINT, MOI.NEARLY_FEASIBLE_POINT) ||
                term in (MOI.OPTIMAL, MOI.LOCALLY_SOLVED)

        if !has_sol
            println("The problem does not have $k solutions")
            break
        end

        # Convert binary values
        current_sol = JuMP.value.(x)
        current_solution = map(v -> round(Int, v), current_sol)

        push!(solutions, current_solution)
        push!(obj_vals, objective_value(model))
        # Exclude current solution
        @constraint(model,
            sum(x[i] * current_solution[i] for i in eachindex(x))
            <= sum(current_solution) - 1
        )
    end

    return solutions, obj_vals
end

##########################################
############# Main function ##############
##########################################

function main(args::Vector{String}, solver_type::String="HiGHS", MIPGap::Float64=0.0, k::Int64=3, outfile::String="optimal_courses.txt")
    t0 = time()
    all_courses, all_course_majors, unique_timeslot_df = load_data()
    println("Loaded $(size(all_courses, 1)) course entries from the database.")
    t1 = time() - t0
    println("Load time: $(round(t1, digits=3)) seconds")


    credits_goal = parse(Int, args[1])
    major_credits = parse(Int, args[2])
    json_str = String(base64decode(args[3]))
    parsed = JSON.parse(json_str)  
    dict_str = Dict(collect(pairs(parsed)))
    println("Parsed minute preference dictionary with $(length(dict_str)) entries.")
    println("Example entry: $(first(collect(dict_str)))")
    minute_preference = Dict(
        Tuple(parse.(Int, split(strip(string(k), ['[', ']']), ','))) => Int(v)
        for (k, v) in dict_str
    )

    timeslot_weight = parse(Float64, args[4])

    json_str2 = String(base64decode(args[5]))
    subject_preference_str = JSON.parse(json_str2)
    subject_preference = Dict(
        obj["category"] => Int(obj["preference"])
        for obj in subject_preference_str
    )
    
    subject_weight = parse(Float64, args[6])

    json_str3 = String(base64decode(args[7]))
    prof_pref_str = JSON.parse(json_str3)
    professor_preference = Dict(
        Int(obj["professorId"]) => Int(obj["preference"])
        for obj in prof_pref_str
    )

    campus_preference = parse(Int, args[8])
    maximum_courses_per_day = parse(Int, args[9])
    language_preference = parse(Int, args[10])

    raw_ids = strip(args[11]) 

    if isempty(raw_ids) || raw_ids == "[]"
        course_exclusion_ids = Int64[]
    else
        
        clean = replace(raw_ids, ['[', ']'] => "")
        course_exclusion_ids = parse.(Int64, split(clean, ','))
    end

    major_id = parse(Int, args[12])


    t0 = time()

    courses, _ = find_k_best_solutions(k, all_courses, all_course_majors, unique_timeslot_df, solver_type, MIPGap, credits_goal, major_credits, minute_preference, timeslot_weight, subject_preference, subject_weight, professor_preference, campus_preference, maximum_courses_per_day, language_preference, course_exclusion_ids, major_id)
    
    t1 = time() - t0
    println("Solve time: $(round(t1, digits=3)) seconds")
    coursecodes = create_coursecodes_from_solution(courses, all_courses)

    writedlm(outfile, coursecodes)
end

#########################################
######### Run the main function #########
#########################################
if abspath(PROGRAM_FILE) == @__FILE__
    main(ARGS,"HiGHS", 0.0, 3,"optimal_courses.txt")
end
