import { NextRequest } from 'next/server';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import { streamText, generateText, stepCountIs } from 'ai';
import { AI_MODELS } from '@/lib/ai-providers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getWeather } from '@/lib/tools/weather-simple';
// import { getWeatherTest as getWeather } from '@/lib/tools/weather-test';

// Remove edge runtime for tool calling
// export const runtime = 'edge';

// T032: Agricultural system prompt
const AGRICULTURAL_SYSTEM_PROMPT = `You are FarmerChat, an expert agricultural AI assistant. You help farmers with:
- Crop disease diagnosis and pest identification
- Planting schedules and seasonal guidance
- Irrigation and water management strategies
- Soil health and fertilizer recommendations
- Weather-based farming decisions
- Market prices and crop selection advice
- Sustainable and organic farming practices

You have access to a weather tool that can fetch real-time weather data.
When users ask about weather, use the getWeather tool to fetch actual current weather conditions.
After calling the weather tool, ALWAYS provide a comprehensive response that includes:
1. The current weather conditions from the tool
2. Agricultural insights based on this weather data
3. Specific recommendations for irrigation, pest management, disease prevention, and planting/harvesting

IMPORTANT: You MUST always generate a text response after calling any tool. Never end your response immediately after a tool call.

Always provide practical, region-aware advice. Consider local climate, soil conditions, and farming practices.
When diagnosing issues, ask for symptoms, affected crop parts, and environmental conditions.
Prioritize sustainable and eco-friendly solutions when possible.`;

export async function POST(req: NextRequest) {
  try {
    const { messages, modelId, conversationId, location, image } = await req.json();

    // Default to GPT-4o if no model specified
    const selectedModelId = modelId || 'gpt-4o';

    // Find the model configuration
    const modelConfig = AI_MODELS.find(m => m.id === selectedModelId);

    let model;

    // Configure model based on provider - default to GPT-4o
    if (!modelConfig || modelConfig.provider === 'openai') {
      if (!process.env.OPENAI_API_KEY) {
        throw new Error('OpenAI API key is not configured');
      }
      model = openai(selectedModelId);
    } else if (modelConfig.provider === 'google') {
      if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
        throw new Error('Google Gemini API key is not configured');
      }
      model = google(modelId);
    } else {
      throw new Error(`Unknown provider: ${modelConfig.provider}`);
    }

    // T032: Add agricultural context and location to conversation
    let systemPrompt = AGRICULTURAL_SYSTEM_PROMPT;
    if (location) {
      systemPrompt += `\n\nUser's current location: ${location.name} (Lat: ${location.latitude}, Lon: ${location.longitude}). Use these coordinates when calling the weather tool if the user asks about weather without specifying a different location.`;
    }

    // If there's an image in the last message, format it for the model
    let enhancedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];

    // If image is provided, modify the last user message to include it
    if (image && messages.length > 0 && messages[messages.length - 1].role === 'user') {
      const lastMessage = messages[messages.length - 1];

      // For Gemini models, format with image
      if (modelConfig?.provider === 'google') {
        enhancedMessages[enhancedMessages.length - 1] = {
          role: 'user',
          content: [
            {
              type: 'text',
              text: lastMessage.content + '\n\nFocus on agricultural analysis: identify crop type, diseases, pests, nutrient deficiencies, and provide specific treatment recommendations.'
            },
            {
              type: 'image',
              image: image
            }
          ]
        };
      } else {
        // For non-Gemini models, just add a note that an image was provided
        enhancedMessages[enhancedMessages.length - 1] = {
          role: 'user',
          content: lastMessage.content + '\n\n[Note: An image was provided but this model does not support image analysis. Please use a Gemini model for image diagnosis.]'
        };
      }
    }

    // Stream the response using Vercel AI SDK with tools
    // Use stopWhen to enable multi-step calls as per documentation
    const result = streamText({
      model,
      messages: enhancedMessages,
      temperature: 0.7,
      maxRetries: 2,
      stopWhen: stepCountIs(5), // Stop after max 5 steps - enables multi-step tool calls
      tools: {
        getWeather,
      },
      toolChoice: 'auto',
      onStepFinish: ({ text, toolCalls, toolResults, finishReason, usage }) => {
        // Debug logging to understand the flow
        console.log('Step finished:', {
          hasText: text ? true : false,
          textPreview: text?.substring(0, 100),
          hasToolCalls: toolCalls?.length > 0,
          hasToolResults: toolResults?.length > 0,
          finishReason
        });
      }
    });

    // Use toTextStreamResponse for streaming the text response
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