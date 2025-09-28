import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    console.log('Location POST - Session:', session?.user?.email);

    // Check if user is authenticated
    if (!session?.user?.email) {
      console.log('Location POST - No session, returning error');
      return Response.json({ error: 'Please sign in to save location' }, { status: 401 });
    }

    const { latitude, longitude } = await req.json();

    if (!latitude || !longitude) {
      return Response.json({ error: 'Latitude and longitude are required' }, { status: 400 });
    }

    // Check if OpenWeather API key is configured
    if (!process.env.OPENWEATHERMAP_API_KEY) {
      // If no API key, save coordinates with a generic name
      const locationName = `Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;

      // Save to database
      await prisma.user.update({
        where: { email: session.user.email },
        data: {
          lastKnownLocation: locationName,
          lastKnownLatitude: latitude,
          lastKnownLongitude: longitude,
        },
      });

      return Response.json({
        success: true,
        location: {
          name: locationName,
          city: 'Unknown',
          state: '',
          country: '',
          latitude,
          longitude,
        },
      });
    }

    // Reverse geocode to get location name
    const reverseGeocodeUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${process.env.OPENWEATHERMAP_API_KEY}`;
    const geocodeRes = await fetch(reverseGeocodeUrl);
    const geocodeData = await geocodeRes.json();

    let locationName: string;
    let city = 'Unknown';
    let state = '';
    let country = '';

    if (geocodeData && geocodeData.length > 0) {
      const locationData = geocodeData[0];
      city = locationData.name || 'Unknown';
      state = locationData.state || '';
      country = locationData.country || '';
      locationName = `${city}${state ? `, ${state}` : ''}${country ? `, ${country}` : ''}`;
    } else {
      // Fallback to coordinates if reverse geocoding fails
      locationName = `Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
    }

    // Save location to user profile
    await prisma.user.update({
      where: { email: session.user.email },
      data: {
        lastKnownLocation: locationName,
        lastKnownLatitude: latitude,
        lastKnownLongitude: longitude,
      },
    });

    return Response.json({
      success: true,
      location: {
        name: locationName,
        city,
        state,
        country,
        latitude,
        longitude,
      },
    });
  } catch (error) {
    console.error('Location API error:', error);
    return Response.json({ error: 'Failed to save location' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        lastKnownLocation: true,
        lastKnownLatitude: true,
        lastKnownLongitude: true,
      },
    });

    if (!user?.lastKnownLocation) {
      return Response.json({ hasLocation: false });
    }

    return Response.json({
      hasLocation: true,
      location: {
        name: user.lastKnownLocation,
        latitude: user.lastKnownLatitude,
        longitude: user.lastKnownLongitude,
      },
    });
  } catch (error) {
    console.error('Location GET error:', error);
    return Response.json({ error: 'Failed to retrieve location' }, { status: 500 });
  }
}