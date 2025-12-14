#!/usr/bin/env bash
set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

docker run --rm \
  -v maven-repo:/root/.m2 \
  -v "$PROJECT_ROOT/BCCBackendSpring":/workspace \
  -w /workspace \
  maven:3.9-eclipse-temurin-21 \
  mvn package -DskipTests

docker compose restart bccbackend || true
