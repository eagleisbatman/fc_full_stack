import { z } from 'zod';
import { tool } from 'ai';

export const getCurrentWeather = tool({
  description: 'Get current weather for the user\'s saved location',
  inputSchema: z.object({}),
  execute: async () => {
    // This will be called when user asks about weather without specifying location
    // The actual location will be passed via the system prompt
    return {
      message: 'Fetching weather for your location...',
    };
  },
});