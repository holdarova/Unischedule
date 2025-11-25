FROM eclipse-temurin:21-jdk-jammy

RUN apt-get update && apt-get install -y curl ca-certificates && \
    curl -fsSL https://julialang-s3.julialang.org/bin/linux/x64/1.12/julia-1.12.0-linux-x86_64.tar.gz \
    | tar -xz -C /opt && ln -s /opt/julia-1.12.0/bin/julia /usr/local/bin/julia && \
    rm -rf /var/lib/apt/lists/*


ENV JULIA_PROJECT=/app/julia_env

RUN julia -e "using Pkg; \
    Pkg.activate(ENV[\"JULIA_PROJECT\"]); \
    Pkg.add([\"HiGHS\",\"Cbc\",\"JuMP\",\"SparseArrays\",\"LinearAlgebra\",\"DelimitedFiles\",\"MySQL\",\"DataFrames\",\"DBInterface\",\"JSON\"]); \
    Pkg.precompile()"

WORKDIR /app
COPY . .

RUN chmod +x mvnw
RUN ./mvnw clean package -DskipTests

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "target/BCCBackendSpring-0.0.1-SNAPSHOT.jar"]