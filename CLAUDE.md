# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Current Year Context**: 2025 - When performing web searches or looking for documentation, prioritize recent content from 2024-2025 to ensure information is current and relevant.

## CRITICAL CODE ORGANIZATION RULES

### File Naming and Updates
- **NEVER** create duplicate files with suffixes like `-new`, `-02`, `-copy`, etc.
- **ALWAYS** update existing files in place
- Do NOT create `chat-interface-new.tsx` when `chat-interface.tsx` exists - modify the original
- Do NOT create `settings-modal-02.tsx` when `settings-modal.tsx` exists - modify the original

### Component Modularity
- When a component file exceeds 200-300 lines, refactor it into smaller modules
- Break large components into:
  - Parent component (orchestration)
  - Child components (specific features)
  - Utility functions (separate files)
  - Type definitions (separate files if needed)
- Example: `chat-interface.tsx` should import `voice-recorder.tsx`, `message-list.tsx`, `input-area.tsx` etc.

### Code Modification Best Practices
- Fix issues in the original file, don't create alternatives
- Use the Edit or MultiEdit tools to modify existing code
- Maintain consistent file naming throughout the project
- When refactoring, create new module files but update the original parent file

## Project: FarmerChat - AI Agricultural Assistant

A Next.js 15 application providing AI-powered agricultural assistance with multi-model support (OpenAI, Google Gemini) and a farm-focused interface.

## Development Commands

```bash
# Development server (port 3000)
npm run dev

# Production build
npm run build
npm start

# Linting
npm run lint
```

## Architecture Overview

### AI Model Integration Pattern
The application uses Vercel AI SDK with a unified interface for multiple providers:
- **Route Handler**: `app/api/chat/route.ts` handles all AI requests using edge runtime
- **Provider Abstraction**: Models are configured in `lib/ai-providers.ts` with provider-specific initialization
- **Streaming Responses**: Uses `streamText` from Vercel AI SDK for real-time response streaming
- **Model Switching**: Frontend can switch models dynamically while preserving chat context

### Component Architecture
- **Chat Interface**: `components/chat/chat-interface-new.tsx` manages the entire chat UI state, including model selection, message history, and streaming responses
- **Settings Modal**: `components/settings-modal.tsx` implements a multi-section modal with sidebar navigation pattern - sections render conditionally based on `activeSection` state
- **UI Components**: Radix UI primitives wrapped with custom styling in `components/ui/` - all follow data-slot pattern for consistent theming

### State Management Pattern
- No global state management - each component manages its own state
- Settings persist in local component state with `hasChanges` flag tracking modifications
- Chat messages stored in array state with optimistic updates during streaming

### Styling Architecture
- Tailwind CSS v4 with custom agricultural theme colors (green/emerald)
- Dark mode support via next-themes provider in root layout
- Component variants handled by class-variance-authority (CVA)
- All UI components use `cn()` utility for conditional class merging

## Critical Implementation Details

### Settings Modal Footer Issue
The Cancel/Save buttons must be placed at the correct nesting level within the flex container (`flex-1 flex flex-col`) but AFTER the ScrollArea to remain visible. The modal uses `h-[85vh] max-h-[700px]` to ensure footer visibility.

### Sidebar Text Overflow
Settings sidebar width is set to `w-64` (256px) to prevent text cutoff. Section descriptions are kept concise to fit within this width.

### Environment Variables
Required in `.env.local`:
- `OPENAI_API_KEY` - For OpenAI models
- `GOOGLE_GENERATIVE_AI_API_KEY` - For Google Gemini models (note: not `GOOGLE_API_KEY`)

### API Route Error Handling
The chat route checks for API keys before model initialization and returns appropriate error messages. Edge runtime is used for better streaming performance.

## Git Checkpoints Documentation

⚠️ **MANDATORY**: Update the checkpoints section below when making significant commits.

### Checkpoint #5: Critical Bug Fixes
**Commit Hash**: `24f57c4`
**Date**: September 28, 2025
**Description**: Fixed weather tool, voice transcription, and chat UI issues
- Resolved weather tool using multi-step tool calling (stepCountIs)
- Fixed voice transcription to use actual Whisper API (removed mock)
- Fixed chat UI with sticky input area and auto-scroll
- Added real-time waveform visualization for voice recording

### Checkpoint #4: Project Constitution
**Commit Hash**: `aadd9fd`
**Date**: September 27, 2025
**Description**: Established FarmerChat constitution v1.0.0 with 5 core principles

### Checkpoint #3: CLAUDE.md Improvements
**Commit Hash**: `467bfd2` (and `bf99c87`)
**Date**: September 27, 2025
**Description**: Added Git checkpoints section and refactored following /init guidelines

### Checkpoint #2: Initial FarmerChat Implementation
**Commit Hash**: `55f4d44`
**Date**: September 27, 2025
**Description**: Complete transformation into agricultural assistant app
- Rebranded as FarmerChat with farm-focused UI
- Fixed settings modal layout issues
- Added responsive mobile design
- Removed API Keys section from settings

### Checkpoint #1: Initial Setup
**Commit Hash**: `45ac4e8`
**Date**: September 26, 2025
**Description**: Initial Next.js app creation