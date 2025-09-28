import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// T036: Weather integration endpoint
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const lat = searchParams.get('lat')
    const lon = searchParams.get('lon')
    const location = searchParams.get('location')

    // Validate input
    if (!lat || !lon) {
      if (!location) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Either coordinates (lat, lon) or location name is required' } },
          { status: 400 }
        )
      }
    }

    // Check for weather API key (OpenWeatherMap)
    if (!process.env.OPENWEATHERMAP_API_KEY) {
      return NextResponse.json(
        { error: { code: 'CONFIG_ERROR', message: 'Weather API key not configured' } },
        { status: 500 }
      )
    }

    let weatherData;
    let forecastData;

    try {
      // Get coordinates if location name is provided
      let latitude = lat
      let longitude = lon

      if (!latitude || !longitude) {
        // Geocode the location
        const geocodeUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(location!)}&limit=1&appid=${process.env.OPENWEATHERMAP_API_KEY}`
        const geocodeResponse = await fetch(geocodeUrl)

        if (!geocodeResponse.ok) {
          throw new Error('Failed to geocode location')
        }

        const geocodeData = await geocodeResponse.json()

        if (!geocodeData || geocodeData.length === 0) {
          return NextResponse.json(
            { error: { code: 'LOCATION_ERROR', message: 'Location not found' } },
            { status: 404 }
          )
        }

        latitude = geocodeData[0].lat
        longitude = geocodeData[0].lon
      }

      // Get current weather
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${process.env.OPENWEATHERMAP_API_KEY}`
      const weatherResponse = await fetch(weatherUrl)

      if (!weatherResponse.ok) {
        throw new Error('Failed to fetch weather data')
      }

      weatherData = await weatherResponse.json()

      // Get 5-day forecast
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${process.env.OPENWEATHERMAP_API_KEY}`
      const forecastResponse = await fetch(forecastUrl)

      if (!forecastResponse.ok) {
        throw new Error('Failed to fetch forecast data')
      }

      forecastData = await forecastResponse.json()

      // Format agricultural insights
      const agriculturalInsights = getAgriculturalInsights(weatherData, forecastData)

      return NextResponse.json({
        current: {
          location: weatherData.name,
          country: weatherData.sys.country,
          coordinates: {
            lat: weatherData.coord.lat,
            lon: weatherData.coord.lon
          },
          temperature: weatherData.main.temp,
          feelsLike: weatherData.main.feels_like,
          humidity: weatherData.main.humidity,
          pressure: weatherData.main.pressure,
          windSpeed: weatherData.wind.speed,
          windDirection: weatherData.wind.deg,
          cloudCover: weatherData.clouds.all,
          visibility: weatherData.visibility,
          description: weatherData.weather[0].description,
          icon: weatherData.weather[0].icon,
          sunrise: new Date(weatherData.sys.sunrise * 1000).toISOString(),
          sunset: new Date(weatherData.sys.sunset * 1000).toISOString()
        },
        forecast: formatForecast(forecastData),
        agricultural: agriculturalInsights
      })
    } catch (error) {
      console.error('Weather API error:', error)
      throw error
    }
  } catch (error) {
    console.error('Weather service error:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch weather data' } },
      { status: 500 }
    )
  }
}

function formatForecast(forecastData: any) {
  const dailyForecasts: any = {}

  // Group forecasts by date
  forecastData.list.forEach((item: any) => {
    const date = new Date(item.dt * 1000).toLocaleDateString()

    if (!dailyForecasts[date]) {
      dailyForecasts[date] = {
        date,
        temperatures: [],
        humidity: [],
        rainfall: 0,
        conditions: []
      }
    }

    dailyForecasts[date].temperatures.push(item.main.temp)
    dailyForecasts[date].humidity.push(item.main.humidity)
    dailyForecasts[date].rainfall += item.rain?.['3h'] || 0
    dailyForecasts[date].conditions.push(item.weather[0].main)
  })

  // Calculate daily summaries
  return Object.values(dailyForecasts).map((day: any) => ({
    date: day.date,
    tempMin: Math.min(...day.temperatures),
    tempMax: Math.max(...day.temperatures),
    avgHumidity: Math.round(day.humidity.reduce((a: number, b: number) => a + b, 0) / day.humidity.length),
    totalRainfall: day.rainfall,
    dominantCondition: mode(day.conditions)
  })).slice(0, 5) // Return 5-day forecast
}

function mode(arr: string[]) {
  const frequency: Record<string, number> = {}
  let maxFreq = 0
  let mode = arr[0]

  arr.forEach(item => {
    frequency[item] = (frequency[item] || 0) + 1
    if (frequency[item] > maxFreq) {
      maxFreq = frequency[item]
      mode = item
    }
  })

  return mode
}

function getAgriculturalInsights(current: any, forecast: any) {
  const insights = {
    irrigationAdvice: '',
    pestRisk: '',
    diseaseRisk: '',
    plantingConditions: '',
    harvestingConditions: '',
    recommendations: []
  }

  // Irrigation advice based on rainfall and humidity
  const upcomingRainfall = forecast.list
    .slice(0, 8) // Next 24 hours
    .reduce((total: number, item: any) => total + (item.rain?.['3h'] || 0), 0)

  if (upcomingRainfall > 10) {
    insights.irrigationAdvice = 'Heavy rainfall expected. Postpone irrigation and ensure proper drainage.'
  } else if (upcomingRainfall > 2) {
    insights.irrigationAdvice = 'Light to moderate rain expected. Reduce irrigation accordingly.'
  } else if (current.main.humidity < 40) {
    insights.irrigationAdvice = 'Low humidity detected. Increase irrigation frequency, preferably in early morning.'
  } else {
    insights.irrigationAdvice = 'Normal irrigation schedule recommended.'
  }

  // Pest and disease risk based on temperature and humidity
  const avgTemp = current.main.temp
  const humidity = current.main.humidity

  if (humidity > 80 && avgTemp > 20 && avgTemp < 30) {
    insights.diseaseRisk = 'HIGH - Warm and humid conditions favor fungal diseases.'
    insights.recommendations.push('Apply preventive fungicides')
    insights.recommendations.push('Ensure good air circulation in crops')
  } else if (humidity > 70) {
    insights.diseaseRisk = 'MODERATE - Monitor for early signs of fungal infections.'
  } else {
    insights.diseaseRisk = 'LOW - Conditions not favorable for disease spread.'
  }

  if (avgTemp > 25 && avgTemp < 35 && humidity > 60) {
    insights.pestRisk = 'HIGH - Ideal conditions for pest multiplication.'
    insights.recommendations.push('Increase pest monitoring frequency')
    insights.recommendations.push('Consider preventive organic pest control')
  } else if (avgTemp < 15) {
    insights.pestRisk = 'LOW - Cool temperatures reduce pest activity.'
  } else {
    insights.pestRisk = 'MODERATE - Regular monitoring recommended.'
  }

  // Planting and harvesting conditions
  if (avgTemp > 15 && avgTemp < 30 && humidity > 50 && humidity < 80) {
    insights.plantingConditions = 'EXCELLENT - Ideal conditions for seed germination.'
  } else if (avgTemp < 10 || avgTemp > 35) {
    insights.plantingConditions = 'POOR - Temperature extremes may affect germination.'
  } else {
    insights.plantingConditions = 'MODERATE - Proceed with caution.'
  }

  if (humidity < 60 && upcomingRainfall < 1) {
    insights.harvestingConditions = 'EXCELLENT - Dry conditions ideal for harvesting.'
    insights.recommendations.push('Good time for harvesting mature crops')
  } else if (upcomingRainfall > 5) {
    insights.harvestingConditions = 'POOR - Rain expected, postpone harvesting.'
    insights.recommendations.push('Cover harvested produce')
  } else {
    insights.harvestingConditions = 'MODERATE - Monitor weather closely.'
  }

  return insights
}