#!/bin/bash

# Create new feature specification
FEATURE_NAME="$1"
TIMESTAMP=$(date +"%Y-%m-%d")

# Create spec file if it doesn't exist
SPEC_FILE=".specify/memory/spec.md"

if [ ! -f "$SPEC_FILE" ]; then
    echo "# Feature Specification" > "$SPEC_FILE"
    echo "" >> "$SPEC_FILE"
    echo "Created: $TIMESTAMP" >> "$SPEC_FILE"
    echo "" >> "$SPEC_FILE"
fi

echo "Feature specification initialized at $SPEC_FILE"