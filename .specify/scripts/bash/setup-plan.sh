#!/bin/bash

# Setup plan execution environment
REPO_ROOT="/Users/eagleisbatman/Projects/fc_test/genai-chat-app"
SPECS_DIR="$REPO_ROOT/.specify/specs"
FEATURE_SPEC="$REPO_ROOT/.specify/memory/spec.md"
IMPL_PLAN="$REPO_ROOT/.specify/memory/plan.md"
BRANCH="feature/farmerchat-enhancements"

# Create necessary directories
mkdir -p "$SPECS_DIR"

# Output JSON if requested
if [ "$1" == "--json" ]; then
    cat <<EOF
{
  "FEATURE_SPEC": "$FEATURE_SPEC",
  "IMPL_PLAN": "$IMPL_PLAN",
  "SPECS_DIR": "$SPECS_DIR",
  "BRANCH": "$BRANCH"
}
EOF
else
    echo "Feature Spec: $FEATURE_SPEC"
    echo "Implementation Plan: $IMPL_PLAN"
    echo "Specs Directory: $SPECS_DIR"
    echo "Branch: $BRANCH"
fi