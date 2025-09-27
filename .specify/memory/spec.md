# FarmerChat Enhancement Specification

## Overview
Transform FarmerChat into a production-ready agricultural assistant with comprehensive voice, image, location, and multi-language capabilities.

## Core Features

### 1. Voice Input & Transcription
- **Technology**: OpenAI Whisper API with GPT-4o-transcribe for real-time transcription
- **Languages**: Hindi, Tamil, Telugu (India), Swahili (Africa), Spanish, Portuguese (South America)
- **Implementation**:
  - Web Audio API for recording
  - WebSocket for real-time streaming
  - Visual feedback during recording
  - Auto-detect language option

### 2. Image Upload & Analysis
- **Capabilities**: Camera capture, gallery upload, multiple images
- **Use Cases**: Crop disease detection, pest identification, growth monitoring
- **Storage**: Vercel Blob or AWS S3
- **UI**: Drag-and-drop, preview thumbnails, compression before upload

### 3. Multi-Language Support (i18next)
- **Framework**: react-i18next with namespace organization
- **Languages**: English, Hindi, Tamil, Telugu, Swahili, Spanish, Portuguese
- **Features**: Dynamic switching, persistent preference, RTL support where needed
- **Content**: UI labels, prompts, error messages, agricultural terms

### 4. Authentication (NextAuth.js)
- **Provider**: Google OAuth only
- **Restrictions**: digitalgreen.org, digitalgreentrust.org domains
- **Session**: JWT with refresh tokens
- **Profile**: Store user preferences, language, location

### 5. Conversation Management
- **Storage**: PostgreSQL/SQLite with Prisma ORM
- **Features**:
  - Save/load conversations
  - Search history
  - Export to PDF/CSV
  - Auto-save drafts
  - Conversation titles
- **Organization**: By date, topic, starred

### 6. Location Services
- **API**: OpenStreetMap Nominatim for reverse geocoding
- **Hierarchy**: Country → State → District → Block → Village/Ward
- **Features**:
  - Auto-detect from browser
  - Manual selection UI
  - Location-based recommendations
  - Offline fallback

### 7. Master Data Management
- **Crops Database**:
  - Region-specific varieties
  - Growing seasons
  - Common diseases/pests
  - Best practices
- **Livestock Registry**:
  - Breed information
  - Health protocols
  - Feed requirements
- **Implementation**: JSON files initially, database later

### 8. Function Calling
- **Weather**: Tomorrow.io API integration
  - Current conditions
  - 7-day forecast
  - Agricultural alerts
- **Market Prices**:
  - Commodity prices
  - Regional markets
  - Price trends
- **Support**: Both OpenAI and Gemini models

### 9. Text-to-Speech
- **API**: OpenAI TTS
- **Voices**: Multiple options
- **Controls**: Speed, pause/resume
- **Auto-play**: Optional for responses

### 10. UI/UX Improvements
- **Chat Interface**:
  - Auto-scroll to bottom
  - Fixed input at bottom
  - Better mobile responsiveness
  - Loading skeletons
- **Typography**:
  - Consistent font sizing
  - Better readability
  - Agricultural icons
- **Markdown**:
  - Tables support
  - Code highlighting
  - Agricultural formats

## Technical Architecture

### Frontend
- **Framework**: Next.js 15 with App Router
- **State**: Zustand for global state
- **Styling**: Tailwind CSS v4
- **Components**: Radix UI primitives
- **Forms**: React Hook Form + Zod

### Backend
- **Runtime**: Edge runtime for API routes
- **Database**: Prisma with PostgreSQL/SQLite
- **Storage**: Vercel Blob/S3 for images
- **Caching**: Redis for session/data
- **Queue**: For heavy processing

### AI Integration
- **SDK**: Vercel AI SDK
- **Models**:
  - GPT-4o, GPT-4o-mini
  - Gemini 2.0 Flash, Gemini 1.5 Pro
- **Features**: Streaming, function calling, context management

### Security
- **Authentication**: JWT with secure cookies
- **API Keys**: Environment variables only
- **CORS**: Restricted origins
- **Rate Limiting**: Per user/IP
- **Input Validation**: All user inputs

## Implementation Phases

### Phase 1: Foundation (Week 1)
- UI/UX fixes
- Database setup with Prisma
- NextAuth.js integration
- Basic conversation management

### Phase 2: Voice & Language (Week 2)
- Whisper API integration
- i18next setup
- Language switching UI
- TTS implementation

### Phase 3: Visual & Location (Week 3)
- Image upload component
- Location services
- Master data setup
- Regional customization

### Phase 4: Intelligence (Week 4)
- Function calling
- Weather integration
- Market prices
- Agricultural recommendations

### Phase 5: Polish & Deploy (Week 5)
- Performance optimization
- Testing & bug fixes
- Documentation
- Deployment setup

## Success Metrics
- Response time < 2s
- Voice transcription accuracy > 95%
- Multi-language coverage > 90%
- Mobile responsiveness score > 95
- User session duration > 10 minutes

## Dependencies
```json
{
  "next-auth": "^5.0.0",
  "@prisma/client": "^5.0.0",
  "i18next": "^23.0.0",
  "react-i18next": "^13.0.0",
  "zustand": "^4.0.0",
  "react-hook-form": "^7.0.0",
  "zod": "^3.0.0",
  "@vercel/blob": "^0.15.0",
  "openai": "^4.0.0"
}
```

## Environment Variables
```bash
# OpenAI
OPENAI_API_KEY=
OPENAI_ORG_ID=

# Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_GENERATIVE_AI_API_KEY=

# Database
DATABASE_URL=

# Storage
BLOB_READ_WRITE_TOKEN=

# APIs
TOMORROW_IO_API_KEY=
NOMINATIM_API_KEY=

# Auth
NEXTAUTH_URL=
NEXTAUTH_SECRET=
```

## File Structure
```
app/
├── api/
│   ├── auth/[...nextauth]/
│   ├── chat/
│   ├── voice/
│   ├── images/
│   └── location/
├── [locale]/
│   ├── chat/
│   └── settings/
components/
├── chat/
├── voice/
├── image/
├── location/
└── ui/
lib/
├── ai/
├── auth/
├── db/
└── i18n/
prisma/
├── schema.prisma
└── migrations/
public/
├── locales/
└── assets/
```

## Testing Strategy
- Unit tests for utilities
- Integration tests for API routes
- E2E tests for critical flows
- Accessibility testing
- Multi-language validation
- Performance benchmarks

## Deployment
- Platform: Vercel
- Database: Vercel Postgres/Neon
- Storage: Vercel Blob
- CDN: Vercel Edge Network
- Monitoring: Vercel Analytics
- Environment: Production, Staging, Development

## Maintenance
- Weekly dependency updates
- Monthly security audits
- Quarterly feature reviews
- Continuous performance monitoring
- User feedback integration

Created: 2025-09-27