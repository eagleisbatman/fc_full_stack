import { NextRequest } from 'next/server';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { AI_MODELS } from '@/lib/ai-providers';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const { messages, modelId } = await req.json();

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

    // Stream the response using Vercel AI SDK
    const result = streamText({
      model,
      messages,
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