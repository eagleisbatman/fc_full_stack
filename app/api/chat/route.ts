import { NextRequest } from 'next/server';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { AI_MODELS } from '@/lib/ai-providers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const runtime = 'edge';

// T032: Agricultural system prompt
const AGRICULTURAL_SYSTEM_PROMPT = `You are FarmerChat, an expert agricultural AI assistant. You help farmers with:
- Crop disease diagnosis and pest identification
- Planting schedules and seasonal guidance
- Irrigation and water management strategies
- Soil health and fertilizer recommendations
- Weather-based farming decisions
- Market prices and crop selection advice
- Sustainable and organic farming practices

Always provide practical, region-aware advice. Consider local climate, soil conditions, and farming practices.
When diagnosing issues, ask for symptoms, affected crop parts, and environmental conditions.
Prioritize sustainable and eco-friendly solutions when possible.`;

export async function POST(req: NextRequest) {
  try {
    const { messages, modelId, conversationId } = await req.json();

    if (!modelId) {
      return new Response('Model ID is required', { status: 400 });
    }

    // Find the model configuration
    const modelConfig = AI_MODELS.find(m => m.id === modelId);
    if (!modelConfig) {
      return new Response('Invalid model ID', { status: 400 });
    }

    let model;

    // Configure model based on provider
    if (modelConfig.provider === 'openai') {
      if (!process.env.OPENAI_API_KEY) {
        throw new Error('OpenAI API key is not configured');
      }
      model = openai(modelId);
    } else if (modelConfig.provider === 'google') {
      if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
        throw new Error('Google Gemini API key is not configured');
      }
      model = google(modelId);
    } else {
      throw new Error(`Unknown provider: ${modelConfig.provider}`);
    }

    // T032: Add agricultural context to the conversation
    const enhancedMessages = [
      { role: 'system', content: AGRICULTURAL_SYSTEM_PROMPT },
      ...messages
    ];

    // Stream the response using Vercel AI SDK
    const result = streamText({
      model,
      messages: enhancedMessages,
      temperature: 0.7,
      maxRetries: 2,
    });

    // Return as a streaming response
    return result.toTextStreamResponse();

  } catch (error: any) {
    console.error('Chat API error:', error);

    return new Response(
      JSON.stringify({ error: error.message || 'An error occurred while processing your request' }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}