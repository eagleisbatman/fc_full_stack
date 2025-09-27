# FarmerChat API Contracts

## Authentication Endpoints

### POST /api/auth/signin
```typescript
// Google OAuth initiation
interface SignInRequest {
  provider: 'google';
  callbackUrl?: string;
}

interface SignInResponse {
  url: string; // OAuth redirect URL
}
```

### GET /api/auth/callback/google
```typescript
// OAuth callback handling
interface CallbackParams {
  code: string;
  state: string;
}

interface CallbackResponse {
  user: {
    id: string;
    email: string;
    name: string;
    domain: string;
  };
  session: {
    token: string;
    expiresAt: string;
  };
}
```

## Chat Endpoints

### POST /api/chat
```typescript
interface ChatRequest {
  messages: Message[];
  modelId: 'gpt-4o' | 'gpt-4o-mini' | 'gemini-2-flash' | 'gemini-1.5-pro';
  conversationId?: string;
  context?: {
    location?: LocationHierarchy;
    language?: string;
    timezone?: string;
  };
  functions?: FunctionCall[];
  stream?: boolean;
}

interface Message {
  role: 'user' | 'assistant' | 'system' | 'function';
  content: string;
  images?: string[]; // Base64 or URLs
  audioUrl?: string;
  functionCall?: {
    name: string;
    arguments: Record<string, any>;
  };
}

interface ChatResponse {
  // For non-streaming
  message?: Message;
  conversationId: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalCost?: number;
  };
}

// For streaming (Server-Sent Events)
interface ChatStreamEvent {
  type: 'chunk' | 'function_call' | 'error' | 'done';
  data: string | FunctionCall | Error;
}
```

### GET /api/conversations
```typescript
interface ConversationListRequest {
  page?: number;
  limit?: number;
  starred?: boolean;
  archived?: boolean;
  search?: string;
  sortBy?: 'recent' | 'alphabetical';
}

interface ConversationListResponse {
  conversations: Conversation[];
  pagination: {
    total: number;
    page: number;
    pages: number;
  };
}

interface Conversation {
  id: string;
  title: string;
  summary?: string;
  lastMessage?: string;
  lastMessageAt: string;
  starred: boolean;
  archived: boolean;
  messageCount: number;
}
```

### GET /api/conversations/:id
```typescript
interface ConversationDetailResponse {
  conversation: Conversation;
  messages: Message[];
  metadata: {
    totalTokens?: number;
    models: string[];
    languages: string[];
  };
}
```

## Voice Endpoints

### POST /api/voice/transcribe
```typescript
interface TranscribeRequest {
  audio: string; // Base64 audio data
  format: 'webm' | 'wav' | 'mp3';
  language?: string; // ISO code or 'auto'
}

interface TranscribeResponse {
  text: string;
  language: string; // Detected language
  confidence: number;
  duration: number; // seconds
}
```

### POST /api/voice/synthesize
```typescript
interface SynthesizeRequest {
  text: string;
  voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
  speed?: number; // 0.25 to 4.0
  language?: string;
}

interface SynthesizeResponse {
  audioUrl: string; // MinIO URL
  duration: number;
  format: string;
}
```

## Image Endpoints

### POST /api/images/upload
```typescript
interface ImageUploadRequest {
  images: {
    data: string; // Base64
    filename: string;
    mimeType: string;
  }[];
  conversationId?: string;
  purpose: 'analysis' | 'reference';
}

interface ImageUploadResponse {
  uploads: {
    id: string;
    url: string;
    thumbnailUrl: string;
    metadata: {
      width: number;
      height: number;
      size: number;
    };
  }[];
}
```

### POST /api/images/analyze
```typescript
interface ImageAnalyzeRequest {
  imageUrl: string;
  analysisType: 'disease' | 'pest' | 'growth' | 'general';
  cropType?: string;
  additionalContext?: string;
}

interface ImageAnalyzeResponse {
  analysis: {
    diagnosis?: string;
    confidence: number;
    recommendations: string[];
    suggestedActions: string[];
  };
  metadata: {
    model: string;
    processingTime: number;
  };
}
```

## Location Endpoints

### POST /api/location/reverse-geocode
```typescript
interface ReverseGeocodeRequest {
  latitude: number;
  longitude: number;
  language?: string;
}

interface ReverseGeocodeResponse {
  location: {
    country: string;
    state?: string;
    district?: string;
    block?: string;
    village?: string;
    displayName: string;
  };
  osmId?: string;
  confidence: number;
}
```

### GET /api/location/hierarchy
```typescript
interface LocationHierarchyRequest {
  country: string;
  state?: string;
  district?: string;
}

interface LocationHierarchyResponse {
  locations: LocationNode[];
}

interface LocationNode {
  id: string;
  name: string;
  type: 'country' | 'state' | 'district' | 'block' | 'village';
  children?: LocationNode[];
}
```

## Master Data Endpoints

### GET /api/crops
```typescript
interface CropListRequest {
  category?: string;
  region?: string;
  season?: string;
  search?: string;
  language?: string;
}

interface CropListResponse {
  crops: {
    id: string;
    name: string;
    localName?: string;
    category: string;
    seasons: string[];
    imageUrl?: string;
  }[];
}
```

### GET /api/crops/:id/diseases
```typescript
interface CropDiseasesResponse {
  diseases: {
    id: string;
    name: string;
    symptoms: string;
    treatment: string;
    prevention: string;
    images: string[];
    severity: 'low' | 'medium' | 'high';
  }[];
}
```

## Function Calling

### Weather Function
```typescript
interface WeatherFunctionCall {
  name: 'get_weather';
  arguments: {
    latitude: number;
    longitude: number;
    days?: number; // Forecast days
  };
}

interface WeatherResponse {
  current: {
    temperature: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    conditions: string;
  };
  forecast?: DailyForecast[];
  alerts?: WeatherAlert[];
}
```

### Market Price Function
```typescript
interface MarketPriceFunctionCall {
  name: 'get_market_price';
  arguments: {
    crop: string;
    market?: string;
    date?: string;
  };
}

interface MarketPriceResponse {
  prices: {
    market: string;
    price: number;
    unit: string;
    date: string;
    trend: 'up' | 'down' | 'stable';
  }[];
  average: number;
  recommendation: string;
}
```

## WebSocket Events

### Connection
```typescript
interface WSConnectionMessage {
  type: 'connect';
  data: {
    userId: string;
    conversationId?: string;
    sessionId: string;
  };
}
```

### Real-time Transcription
```typescript
interface WSTranscriptionMessage {
  type: 'audio_chunk' | 'transcription' | 'end';
  data: {
    audio?: ArrayBuffer; // For audio_chunk
    text?: string; // For transcription
    isFinal?: boolean;
    language?: string;
  };
}
```

## Error Responses

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
  };
  statusCode: number;
}

// Common error codes
enum ErrorCode {
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  INVALID_MODEL = 'INVALID_MODEL',
  DOMAIN_NOT_ALLOWED = 'DOMAIN_NOT_ALLOWED'
}
```

## Rate Limiting

```typescript
interface RateLimitHeaders {
  'X-RateLimit-Limit': string;
  'X-RateLimit-Remaining': string;
  'X-RateLimit-Reset': string;
  'Retry-After'?: string;
}

// Limits per endpoint
const RATE_LIMITS = {
  '/api/chat': '100/hour',
  '/api/voice/transcribe': '50/hour',
  '/api/images/analyze': '30/hour',
  '/api/location/reverse-geocode': '100/hour',
  default: '1000/hour'
};
```

## Response Headers

```typescript
interface StandardHeaders {
  'Content-Type': 'application/json' | 'text/event-stream';
  'Cache-Control': string;
  'X-Request-ID': string;
  'X-Response-Time': string;
  'X-Model-Used'?: string;
  'X-Language-Detected'?: string;
}
```

---
**Generated**: 2025-09-27
**Status**: API Contracts Complete