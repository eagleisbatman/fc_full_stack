# FarmerChat Data Model

## Database Schema (PostgreSQL)

### Core Tables

#### users
```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  image         String?
  emailVerified DateTime?
  domain        String    // digitalgreen.org or digitalgreentrust.org

  // Preferences
  language      String    @default("en")
  timezone      String    @default("UTC")
  location      Json?     // Stores location hierarchy

  // Relations
  accounts      Account[]
  sessions      Session[]
  conversations Conversation[]
  uploads       Upload[]

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  @@index([email])
  @@index([domain])
}
```

#### conversations
```prisma
model Conversation {
  id          String   @id @default(cuid())
  userId      String
  title       String
  summary     String?  @db.Text
  starred     Boolean  @default(false)
  archived    Boolean  @default(false)

  // Metadata
  metadata    Json?    // Store tags, categories, etc.
  lastMessageAt DateTime?

  // Relations
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages    Message[]
  uploads     ConversationUpload[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([userId, archived])
  @@index([userId, starred])
  @@index([lastMessageAt])
}
```

#### messages
```prisma
model Message {
  id             String   @id @default(cuid())
  conversationId String
  role           Role     @default(USER)
  content        String   @db.Text

  // AI specific
  model          String?  // gpt-4o, gemini-pro, etc.
  tokens         Int?     // Token count
  functionCalls  Json?    // Store function call data

  // Voice/Audio
  audioUrl       String?  // MinIO URL for audio
  transcription  String?  @db.Text
  language       String?  // Detected language

  // Images
  images         MessageImage[]

  // Relations
  conversation   Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  createdAt      DateTime @default(now())

  @@index([conversationId])
  @@index([createdAt])
}

enum Role {
  USER
  ASSISTANT
  SYSTEM
  FUNCTION
}
```

#### uploads (MinIO references)
```prisma
model Upload {
  id          String   @id @default(cuid())
  userId      String
  filename    String
  mimeType    String
  size        Int      // bytes
  bucket      String   // MinIO bucket
  key         String   // MinIO object key
  url         String   // Public/signed URL

  // Metadata
  metadata    Json?    // EXIF, dimensions, etc.

  // Relations
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt   DateTime @default(now())

  @@index([userId])
  @@index([key])
}
```

### Master Data Tables

#### crops
```prisma
model Crop {
  id            String   @id @default(cuid())
  name          String
  scientificName String?
  category      String   // cereals, pulses, vegetables, fruits

  // Localization
  nameTranslations Json   // {hi: "गेहूं", ta: "கோதுமை"}

  // Growing info
  seasons       String[] // kharif, rabi, zaid
  duration      Int?     // days to harvest
  regions       String[] // suitable regions

  // Relations
  varieties     CropVariety[]
  diseases      CropDisease[]
  pests         CropPest[]

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([category])
  @@index([name])
}
```

#### crop_varieties
```prisma
model CropVariety {
  id          String   @id @default(cuid())
  cropId      String
  name        String
  code        String?  @unique

  // Characteristics
  yield       String?  // tons/hectare
  duration    Int?     // days
  resistance  String[] // Disease/pest resistance

  // Regional
  suitableRegions String[]

  // Relations
  crop        Crop     @relation(fields: [cropId], references: [id])

  @@index([cropId])
}
```

#### crop_diseases
```prisma
model CropDisease {
  id          String   @id @default(cuid())
  cropId      String
  name        String

  // Details
  symptoms    String   @db.Text
  causes      String   @db.Text
  prevention  String   @db.Text
  treatment   String   @db.Text

  // Localization
  translations Json

  // Images
  imageUrls   String[]

  // Relations
  crop        Crop     @relation(fields: [cropId], references: [id])

  @@index([cropId])
  @@index([name])
}
```

#### locations
```prisma
model Location {
  id          String   @id @default(cuid())
  osmId       String?  @unique // OpenStreetMap ID

  // Hierarchy
  country     String
  state       String?
  district    String?
  block       String?
  village     String?

  // Coordinates
  latitude    Float
  longitude   Float

  // Metadata
  population  Int?
  area        Float?   // sq km
  elevation   Int?     // meters

  // Agricultural data
  soilType    String?
  rainfall    Float?   // mm/year
  mainCrops   String[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([country, state, district])
  @@index([latitude, longitude])
}
```

### Session & Cache Tables (Redis)

#### Session Structure (Redis)
```typescript
interface SessionData {
  userId: string;
  conversationId?: string;
  language: string;
  location?: LocationHierarchy;
  modelPreference: string;
  tempUploads: string[]; // Temporary upload keys
}
```

#### Cache Structure (Redis)
```typescript
interface CacheKeys {
  // User preferences
  `user:${userId}:preferences`: UserPreferences;

  // Conversation context
  `conversation:${conversationId}:context`: MessageContext[];

  // Weather data (TTL: 1 hour)
  `weather:${lat}:${lng}`: WeatherData;

  // Market prices (TTL: 6 hours)
  `prices:${crop}:${market}`: PriceData;

  // Translations (TTL: 24 hours)
  `translation:${key}:${language}`: string;

  // Rate limiting
  `ratelimit:${userId}:${action}`: number;
}
```

## MinIO Storage Structure

### Bucket Organization
```
farmerchat/
├── uploads/
│   ├── images/
│   │   ├── {userId}/{messageId}/{filename}
│   │   └── thumbnails/
│   ├── audio/
│   │   ├── recordings/{userId}/{messageId}.webm
│   │   └── tts/{messageId}.mp3
│   └── documents/
│       └── {userId}/{filename}
├── public/
│   ├── crops/
│   │   └── {cropId}/{image}.jpg
│   └── diseases/
│       └── {diseaseId}/{image}.jpg
└── exports/
    └── {userId}/
        ├── conversations/{conversationId}.pdf
        └── reports/{timestamp}.csv
```

### Storage Policies
```javascript
// MinIO Policies
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {"AWS": ["*"]},
      "Action": ["s3:GetObject"],
      "Resource": ["arn:aws:s3:::farmerchat/public/*"]
    },
    {
      "Effect": "Allow",
      "Principal": {"AWS": ["${userId}"]},
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": ["arn:aws:s3:::farmerchat/uploads/${userId}/*"]
    }
  ]
}
```

## Data Flow Patterns

### Message Processing
```mermaid
sequenceDiagram
    User->>API: Send message + image
    API->>MinIO: Upload image
    MinIO-->>API: Image URL
    API->>PostgreSQL: Save message
    API->>Redis: Cache context
    API->>AI Model: Process with context
    AI Model-->>API: Stream response
    API->>PostgreSQL: Save assistant message
    API-->>User: Stream response
```

### Voice Processing
```mermaid
sequenceDiagram
    User->>API: Audio blob
    API->>MinIO: Store audio
    API->>Whisper: Transcribe
    Whisper-->>API: Transcription + language
    API->>PostgreSQL: Save with message
    API->>Redis: Update session language
    API-->>User: Transcribed text
```

## Indexes & Performance

### PostgreSQL Indexes
- User email lookups
- Conversation listing (userId, archived, starred)
- Message history (conversationId, createdAt)
- Location queries (country, state, district)
- Crop searches (name, category)

### Redis Keys Strategy
- Session: `session:{sessionId}` (TTL: 24h)
- User cache: `user:{userId}:*` (TTL: 1h)
- Conversation context: `conv:{convId}:*` (TTL: 2h)
- Rate limits: `rate:{userId}:{action}` (TTL: 1min)

### MinIO Optimization
- Image thumbnails generation
- Audio compression
- CDN integration for public assets
- Lifecycle policies for old uploads

## Migration Strategy

### Initial Setup
```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create initial schema
CREATE SCHEMA farmerchat;

-- Set search path
SET search_path TO farmerchat, public;
```

### Seed Data
1. Import crop master data from CSV
2. Load disease/pest information
3. Import location hierarchy
4. Set up default translations

## Backup & Recovery

### PostgreSQL
- Daily automated backups
- Point-in-time recovery
- Replication to standby

### MinIO
- Versioning enabled
- Cross-region replication
- Lifecycle policies

### Redis
- AOF persistence
- Regular snapshots
- Cluster mode for HA

---
**Generated**: 2025-09-27
**Status**: Data Model Complete