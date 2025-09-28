import { z } from 'zod';
import { tool } from 'ai';

export const getWeatherTest = tool({
  description: 'Get weather for a location',
  inputSchema: z.object({
    location: z.string().describe('The city name'),
  }),
  execute: async ({ location }) => {
    console.log('Weather tool called for:', location);

    // Return mock data for testing
    return {
      location,
      temperature: 25,
      conditions: 'Partly cloudy',
      humidity: 65,
      message: `Weather in ${location}: 25°C, Partly cloudy, 65% humidity`
    };
  },
});