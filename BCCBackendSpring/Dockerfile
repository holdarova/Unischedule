###############################
# Stage 1: Julia build stage
###############################
FROM julia:1.10.0 as julia-builder

# Native tooling needed for the JuMP solvers
RUN apt-get update && apt-get install -y \
    gcc g++ make \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

ENV JULIA_DEPOT_PATH=/build/depot

# --- Julia code &   env (same as you have) ---
COPY julia_env/Project.toml julia_env/Manifest.toml /build/
COPY julia_env/src /build/BCCOptimizer/src
COPY julia_env/BCCOptimizer/Project.toml /build/BCCOptimizer/Project.toml
COPY Optimisation_program.jl /build/BCCOptimizer/Optimisation_program.jl
COPY julia_env/precompile.jl /build/precompile.jl

RUN julia --project=/build -e "using Pkg; \
    Pkg.activate(\"/build\"); \
    Pkg.develop(path=\"/build/BCCOptimizer\"); \
    Pkg.instantiate(); \
    Pkg.precompile()"

RUN julia --project=/build -e "using PackageCompiler, BCCOptimizer; \
    create_sysimage([:BCCOptimizer, :JuMP]; \
                    sysimage_path=\"/build/sys.so\", \
                    incremental=false)"



FROM maven:3.9.6-eclipse-temurin-21 AS maven-builder

WORKDIR /build

# Copy pom first to leverage Docker cache
COPY pom.xml .
RUN mvn dependency:go-offline

# Copy sources and build
COPY src ./src
RUN mvn clean package -DskipTests
###############################
# Stage 2: Final backend image
###############################
FROM eclipse-temurin:21-jdk-jammy

WORKDIR /app

# Julia runtime + env
COPY --from=julia-builder /usr/local/julia /usr/local/julia
RUN ln -sf /usr/local/julia/bin/julia /usr/local/bin/julia
COPY --from=julia-builder /build /app/julia_env
RUN mkdir -p /build && ln -s /app/julia_env/depot /build/depot

ENV JULIA_PROJECT=/app/julia_env
ENV JULIA_SYSIMAGE=/app/julia_env/sys.so
ENV JULIA_SYS_IMAGE=/app/julia_env/sys.so
ENV JULIA_DEPOT_PATH=/build/depot
ENV PATH="/usr/local/julia/bin:${PATH}"

# IMPORTANT: do NOT COPY the whole backend here in dev
# The jar will be mounted at runtime as a volume:
#   /app/BCCBackendSpring-0.0.1-SNAPSHOT.jar



# Copy compiled Spring Boot JAR
COPY --from=maven-builder \
    /build/target/BCCBackendSpring-0.0.1-SNAPSHOT.jar \
    /app/BCCBackendSpring-0.0.1-SNAPSHOT.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/BCCBackendSpring-0.0.1-SNAPSHOT.jar"]
