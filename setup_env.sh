#!/usr/bin/env bash
set -e  # exit immediately if any command fails

# === CONFIGURATION ===
VENV_DIR=".venv"
REQUIREMENTS_FILE="requirements.txt"
JULIA_ENV_DIR="$VENV_DIR/julia_env"
JULIA_PACKAGES=('HiGHS' 'Cbc' 'JuMP' 'SparseArrays' 'LinearAlgebra' 'DelimitedFiles' 'MySQL' 'DataFrames' 'DBInterface')
# === STEP 1: Create Python virtual environment ===
if [ ! -d "$VENV_DIR" ]; then
    echo "🔧 Creating Python virtual environment..."
    python3 -m venv "$VENV_DIR"
else
    echo "✅ Python virtual environment already exists."
fi

# Activate it (in this shell)
if [ -f "$VENV_DIR/bin/activate" ]; then
    source "$VENV_DIR/bin/activate"
elif [ -f "$VENV_DIR/Scripts/activate" ]; then
    source "$VENV_DIR/Scripts/activate"
else
    echo "❌ Could not find activation script in $VENV_DIR"
    echo "Make sure your virtual environment was created correctly."
    exit 1
fi

# === STEP 2: Install Python packages ===
if [ -f "$REQUIREMENTS_FILE" ]; then
    echo "📦 Installing Python packages from $REQUIREMENTS_FILE..."
    python -m pip install --upgrade pip
    python -m pip install -r "$REQUIREMENTS_FILE"
else
    echo "⚠️  No $REQUIREMENTS_FILE found — skipping Python package installation."
fi

# === STEP 3: Create Julia environment and install packages ===
echo "🧩 Setting up Julia environment..."

# Make sure the folder exists
mkdir -p "$JULIA_ENV_DIR"

# Build Julia package array string
PKG_LIST=$(printf "\"%s\", " "${JULIA_PACKAGES[@]}")
PKG_LIST="[${PKG_LIST%, }]"

PKG_LIST=$(printf "\"%s\", " "${JULIA_PACKAGES[@]}")
PKG_LIST="[${PKG_LIST%, }]"

# Write Julia setup code to a temporary file (cross-platform safe)
JULIA_SCRIPT="$(mktemp "${TMPDIR:-/tmp}/julia_setup_XXXXXX.jl" 2>/dev/null || echo "./julia_setup_temp.jl")"

cat > "$JULIA_SCRIPT" << EOM
using Pkg
println("Activating Julia environment: $JULIA_ENV_DIR")
Pkg.activate(raw"$JULIA_ENV_DIR")
Pkg.add($PKG_LIST)
Pkg.precompile()
println("✅ Julia environment set up successfully in $JULIA_ENV_DIR")
EOM

# Run Julia with the script
if command -v julia &> /dev/null; then
    echo "🚀 Running Julia setup..."
    julia "$JULIA_SCRIPT"
    rm -f "$JULIA_SCRIPT"
else
    echo "❌ Julia not found! Please ensure Julia is installed and on your PATH."
fi

echo ""
echo "✨ Setup complete!"
echo "To activate your Python environment later, run:  source $VENV_DIR/bin/activate"
