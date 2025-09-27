#!/bin/bash

# Check prerequisites for implementation
REPO_ROOT="/Users/eagleisbatman/Projects/fc_test/genai-chat-app"
FEATURE_DIR="$REPO_ROOT/.specify/specs"
AVAILABLE_DOCS=""
TASKS_FOUND="false"

# Check for available documents
if [ -f "$FEATURE_DIR/../memory/plan.md" ]; then
    AVAILABLE_DOCS="$AVAILABLE_DOCS plan.md"
fi

if [ -f "$FEATURE_DIR/data-model.md" ]; then
    AVAILABLE_DOCS="$AVAILABLE_DOCS data-model.md"
fi

if [ -d "$FEATURE_DIR/contracts" ]; then
    AVAILABLE_DOCS="$AVAILABLE_DOCS contracts/"
fi

if [ -f "$FEATURE_DIR/research.md" ]; then
    AVAILABLE_DOCS="$AVAILABLE_DOCS research.md"
fi

if [ -f "$FEATURE_DIR/quickstart.md" ]; then
    AVAILABLE_DOCS="$AVAILABLE_DOCS quickstart.md"
fi

if [ -f "$FEATURE_DIR/tasks.md" ]; then
    AVAILABLE_DOCS="$AVAILABLE_DOCS tasks.md"
    TASKS_FOUND="true"
fi

# Check for --require-tasks flag
if [[ "$*" == *"--require-tasks"* ]] && [ "$TASKS_FOUND" == "false" ]; then
    echo "ERROR: tasks.md is required but not found" >&2
    exit 1
fi

# Output JSON if requested
if [ "$1" == "--json" ] || [[ "$*" == *"--json"* ]]; then
    cat <<EOF
{
  "FEATURE_DIR": "$FEATURE_DIR",
  "AVAILABLE_DOCS": "$AVAILABLE_DOCS",
  "TASKS_FOUND": "$TASKS_FOUND"
}
EOF
else
    echo "Feature Directory: $FEATURE_DIR"
    echo "Available Docs: $AVAILABLE_DOCS"
    echo "Tasks Found: $TASKS_FOUND"
fi