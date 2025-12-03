###############################
# Stage 1: Julia build stage
###############################
FROM julia:1.12.0 as julia-builder

# Native tooling needed for the JuMP solvers
RUN apt-get update && apt-get install -y \
    gcc g++ make \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

# Keep the Julia depot inside the build directory so we can copy it into the final image
ENV JULIA_DEPOT_PATH=/build/depot

# Copy only Project/Manifest first to leverage Docker caching
COPY julia_env/Project.toml julia_env/Manifest.toml /build/
# Copy module sources and precompile driver (as a local package)
COPY julia_env/src /build/BCCOptimizer/src
COPY julia_env/BCCOptimizer/Project.toml /build/BCCOptimizer/Project.toml
COPY Optimisation_program.jl /build/BCCOptimizer/Optimisation_program.jl
COPY julia_env/precompile.jl /build/precompile.jl

# Install and precompile Julia dependencies
RUN julia --project=/build -e "using Pkg; \
    Pkg.activate(\"/build\"); \
    Pkg.develop(path=\"/build/BCCOptimizer\"); \
    Pkg.instantiate(); \
    Pkg.precompile()"

# Build sysimage for the optimisation packages and our module
RUN julia --project=/build -e "using PackageCompiler, BCCOptimizer; \
    create_sysimage([:BCCOptimizer], \
                    sysimage_path=\"/build/sys.so\", \
                    precompile_execution_file=\"/build/precompile.jl\", \
                    incremental=false)"

###############################
# Stage 2: Final backend image
###############################
FROM eclipse-temurin:21-jdk-jammy

WORKDIR /app

# Copy Julia runtime and the prepared depot/sysimage
COPY --from=julia-builder /usr/local/julia /usr/local/julia
RUN ln -sf /usr/local/julia/bin/julia /usr/local/bin/julia
COPY --from=julia-builder /build /app/julia_env
RUN mkdir -p /build && ln -s /app/julia_env/depot /build/depot

# Set environment variables for Julia
ENV JULIA_PROJECT=/app/julia_env
ENV JULIA_SYSIMAGE=/app/julia_env/sys.so
# kept for backward compatibility; Julia ignores this but some scripts might read it
ENV JULIA_SYS_IMAGE=/app/julia_env/sys.so
ENV JULIA_DEPOT_PATH=/build/depot
ENV PATH="/usr/local/julia/bin:${PATH}"

# Copy backend application
COPY . .

RUN chmod +x mvnw
RUN ./mvnw clean package -DskipTests

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "target/BCCBackendSpring-0.0.1-SNAPSHOT.jar"]
