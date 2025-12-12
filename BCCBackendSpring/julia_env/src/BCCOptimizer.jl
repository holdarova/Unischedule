module BCCOptimizer

# Expose main entrypoint
export main, run_from_args, buildModel, find_k_best_solutions

# Pull in the existing script contents (expects Optimisation_program.jl alongside src/)
include("../Optimisation_program.jl")

# Convenience wrapper matching previous invocation defaults
function run_from_args(args)
    main(args, "HiGHS", 0.0, 3, "optimal_courses.txt")
end

end
