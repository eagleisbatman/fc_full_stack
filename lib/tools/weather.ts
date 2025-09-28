import { tool } from 'ai';
import { z } from 'zod';

// T036: Weather tool for function calling
export const weatherTool = tool({
  description: 'Get current weather and agricultural insights for a location',
  parameters: z.object({
    location: z.string().describe('The location to get weather for (city name or coordinates)'),
    lat: z.number().optional().describe('Latitude (optional if location name provided)'),
    lon: z.number().optional().describe('Longitude (optional if location name provided)'),
  }),
  execute: async ({ location, lat, lon }) => {
    if (!process.env.OPENWEATHERMAP_API_KEY) {
      return {
        error: 'Weather API key not configured',
      };
    }

    try {
      let latitude = lat;
      let longitude = lon;

      // If coordinates not provided, geocode the location
      if (!latitude || !longitude) {
        const geocodeUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(location)}&limit=1&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
        const geocodeResponse = await fetch(geocodeUrl);

        if (!geocodeResponse.ok) {
          return { error: 'Failed to geocode location' };
        }

        const geocodeData = await geocodeResponse.json();
        if (!geocodeData || geocodeData.length === 0) {
          return { error: 'Location not found' };
        }

        latitude = geocodeData[0].lat;
        longitude = geocodeData[0].lon;
      }

      // Get current weather
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
      const weatherResponse = await fetch(weatherUrl);

      if (!weatherResponse.ok) {
        return { error: 'Failed to fetch weather data' };
      }

      const weatherData = await weatherResponse.json();

      // Get forecast
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
      const forecastResponse = await fetch(forecastUrl);

      if (!forecastResponse.ok) {
        return { error: 'Failed to fetch forecast data' };
      }

      const forecastData = await forecastResponse.json();

      // Calculate agricultural insights
      const insights = getAgriculturalInsights(weatherData, forecastData);

      return {
        location: weatherData.name,
        country: weatherData.sys.country,
        coordinates: {
          lat: weatherData.coord.lat,
          lon: weatherData.coord.lon,
        },
        current: {
          temperature: weatherData.main.temp,
          feelsLike: weatherData.main.feels_like,
          humidity: weatherData.main.humidity,
          pressure: weatherData.main.pressure,
          windSpeed: weatherData.wind.speed,
          description: weatherData.weather[0].description,
          icon: weatherData.weather[0].icon,
        },
        forecast: formatForecast(forecastData),
        agricultural: insights,
      };
    } catch (error) {
      console.error('Weather tool error:', error);
      return { error: 'Failed to fetch weather data' };
    }
  },
});

function formatForecast(forecastData: any) {
  const dailyForecasts: any = {};

  // Group forecasts by date
  forecastData.list.slice(0, 8).forEach((item: any) => {
    const date = new Date(item.dt * 1000).toLocaleDateString();

    if (!dailyForecasts[date]) {
      dailyForecasts[date] = {
        date,
        temperatures: [],
        humidity: [],
        rainfall: 0,
        conditions: [],
      };
    }

    dailyForecasts[date].temperatures.push(item.main.temp);
    dailyForecasts[date].humidity.push(item.main.humidity);
    dailyForecasts[date].rainfall += item.rain?.['3h'] || 0;
    dailyForecasts[date].conditions.push(item.weather[0].main);
  });

  // Calculate daily summaries
  return Object.values(dailyForecasts).map((day: any) => ({
    date: day.date,
    tempMin: Math.min(...day.temperatures),
    tempMax: Math.max(...day.temperatures),
    avgHumidity: Math.round(
      day.humidity.reduce((a: number, b: number) => a + b, 0) / day.humidity.length
    ),
    totalRainfall: day.rainfall,
    dominantCondition: mode(day.conditions),
  }));
}

function mode(arr: string[]) {
  const frequency: Record<string, number> = {};
  let maxFreq = 0;
  let mode = arr[0];

  arr.forEach((item) => {
    frequency[item] = (frequency[item] || 0) + 1;
    if (frequency[item] > maxFreq) {
      maxFreq = frequency[item];
      mode = item;
    }
  });

  return mode;
}

function getAgriculturalInsights(current: any, forecast: any) {
  const insights = {
    irrigationAdvice: '',
    pestRisk: '',
    diseaseRisk: '',
    plantingConditions: '',
    harvestingConditions: '',
    recommendations: [] as string[],
  };

  // Irrigation advice based on rainfall and humidity
  const upcomingRainfall = forecast.list
    .slice(0, 8) // Next 24 hours
    .reduce((total: number, item: any) => total + (item.rain?.['3h'] || 0), 0);

  if (upcomingRainfall > 10) {
    insights.irrigationAdvice = 'Heavy rainfall expected. Postpone irrigation and ensure proper drainage.';
  } else if (upcomingRainfall > 2) {
    insights.irrigationAdvice = 'Light to moderate rain expected. Reduce irrigation accordingly.';
  } else if (current.main.humidity < 40) {
    insights.irrigationAdvice = 'Low humidity detected. Increase irrigation frequency, preferably in early morning.';
  } else {
    insights.irrigationAdvice = 'Normal irrigation schedule recommended.';
  }

  // Pest and disease risk based on temperature and humidity
  const avgTemp = current.main.temp;
  const humidity = current.main.humidity;

  if (humidity > 80 && avgTemp > 20 && avgTemp < 30) {
    insights.diseaseRisk = 'HIGH - Warm and humid conditions favor fungal diseases.';
    insights.recommendations.push('Apply preventive fungicides');
    insights.recommendations.push('Ensure good air circulation in crops');
  } else if (humidity > 70) {
    insights.diseaseRisk = 'MODERATE - Monitor for early signs of fungal infections.';
  } else {
    insights.diseaseRisk = 'LOW - Conditions not favorable for disease spread.';
  }

  if (avgTemp > 25 && avgTemp < 35 && humidity > 60) {
    insights.pestRisk = 'HIGH - Ideal conditions for pest multiplication.';
    insights.recommendations.push('Increase pest monitoring frequency');
    insights.recommendations.push('Consider preventive organic pest control');
  } else if (avgTemp < 15) {
    insights.pestRisk = 'LOW - Cool temperatures reduce pest activity.';
  } else {
    insights.pestRisk = 'MODERATE - Regular monitoring recommended.';
  }

  // Planting and harvesting conditions
  if (avgTemp > 15 && avgTemp < 30 && humidity > 50 && humidity < 80) {
    insights.plantingConditions = 'EXCELLENT - Ideal conditions for seed germination.';
  } else if (avgTemp < 10 || avgTemp > 35) {
    insights.plantingConditions = 'POOR - Temperature extremes may affect germination.';
  } else {
    insights.plantingConditions = 'MODERATE - Proceed with caution.';
  }

  if (humidity < 60 && upcomingRainfall < 1) {
    insights.harvestingConditions = 'EXCELLENT - Dry conditions ideal for harvesting.';
    insights.recommendations.push('Good time for harvesting mature crops');
  } else if (upcomingRainfall > 5) {
    insights.harvestingConditions = 'POOR - Rain expected, postpone harvesting.';
    insights.recommendations.push('Cover harvested produce');
  } else {
    insights.harvestingConditions = 'MODERATE - Monitor weather closely.';
  }

  return insights;
}