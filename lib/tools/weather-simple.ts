import { z } from 'zod';
import { tool } from 'ai';

export const getWeather = tool({
  description: 'Get current weather and forecast for a location',
  inputSchema: z.object({
    location: z.string().optional().describe('City name to get weather for. Can be omitted if coordinates are provided'),
    latitude: z.number().optional().describe('Latitude coordinate'),
    longitude: z.number().optional().describe('Longitude coordinate'),
  }),
  execute: async ({ location, latitude, longitude }) => {
    if (!process.env.OPENWEATHERMAP_API_KEY) {
      return {
        error: 'Weather service not configured',
        location,
      };
    }

    try {
      let lat: number, lon: number;
      let locationName: string;

      // Use coordinates if provided
      if (latitude && longitude) {
        lat = latitude;
        lon = longitude;

        // Reverse geocode to get location name
        const reverseUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
        const reverseRes = await fetch(reverseUrl);
        const reverseData = await reverseRes.json();
        locationName = reverseData[0]?.name || 'Your location';
      }
      // Otherwise geocode the location string
      else if (location) {
        const geocodeUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(location)}&limit=1&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
        const geocodeRes = await fetch(geocodeUrl);
        const geocodeData = await geocodeRes.json();

        if (!geocodeData || geocodeData.length === 0) {
          return { error: 'Location not found', location };
        }

        lat = geocodeData[0].lat;
        lon = geocodeData[0].lon;
        locationName = geocodeData[0].name;
      } else {
        return { error: 'Please provide a location or enable location services', location: null };
      }

      // Get current weather
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
      const weatherRes = await fetch(weatherUrl);
      const weatherData = await weatherRes.json();

      // Get forecast
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&cnt=8&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
      const forecastRes = await fetch(forecastUrl);
      const forecastData = await forecastRes.json();

      // Calculate agricultural insights
      const temp = weatherData.main.temp;
      const humidity = weatherData.main.humidity;
      const rainfall = forecastData.list.slice(0, 8).reduce((total: number, item: any) =>
        total + (item.rain?.['3h'] || 0), 0);

      const insights = {
        irrigation: rainfall > 10 ? 'Heavy rain expected, postpone irrigation' :
                   rainfall > 2 ? 'Light rain expected, reduce irrigation' :
                   humidity < 40 ? 'Low humidity, increase irrigation' :
                   'Normal irrigation recommended',

        pestRisk: (temp > 25 && temp < 35 && humidity > 60) ? 'HIGH - Monitor closely' :
                  temp < 15 ? 'LOW - Cool temps reduce pest activity' :
                  'MODERATE - Regular monitoring',

        diseaseRisk: (humidity > 80 && temp > 20 && temp < 30) ? 'HIGH - Apply fungicides' :
                     humidity > 70 ? 'MODERATE - Watch for infections' :
                     'LOW - Conditions unfavorable for disease',

        planting: (temp > 15 && temp < 30 && humidity > 50 && humidity < 80) ? 'EXCELLENT' :
                  (temp < 10 || temp > 35) ? 'POOR - Temperature extremes' :
                  'MODERATE - Proceed with caution',
      };

      return {
        location: locationName,
        country: weatherData.sys.country,
        current: {
          temp: Math.round(temp),
          feelsLike: Math.round(weatherData.main.feels_like),
          humidity,
          description: weatherData.weather[0].description,
          windSpeed: weatherData.wind.speed,
          pressure: weatherData.main.pressure,
        },
        forecast: {
          next24Hours: {
            expectedRainfall: Math.round(rainfall),
            minTemp: Math.round(Math.min(...forecastData.list.slice(0, 8).map((i: any) => i.main.temp_min))),
            maxTemp: Math.round(Math.max(...forecastData.list.slice(0, 8).map((i: any) => i.main.temp_max))),
          }
        },
        agricultural: insights,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Weather API error:', error);
      return { error: 'Failed to fetch weather data', location };
    }
  },
});