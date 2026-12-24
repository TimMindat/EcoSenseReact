import axios from 'axios';
import { DEFAULT_LOCATION } from '../config/locations';
import { API_CONFIG } from './config';
import { AirQualityData } from '../types/airQuality';

const OPENWEATHER_API_KEY = API_CONFIG.OPENWEATHER_API_KEY;
const API_TIMEOUT = 10000; // 10 seconds

type Location = {
  name: string;
  coordinates: { lat: number; lon: number };
};

const api = axios.create({
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json'
  }
});

export async function getAirQualityData(location: Location = DEFAULT_LOCATION): Promise<AirQualityData | null> {
  try {
    const { lat, lon } = location.coordinates;
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`;

    const response = await api.get(url);

    if (!response.data || !response.data.list || !response.data.list[0]) {
      console.error('Invalid API response structure:', response.data);
      throw new Error('Invalid API response structure');
    }

    const result = validateAndTransformData(response.data, location);
    if (!result) {
      throw new Error('Air quality data failed validation');
    }
    return result;
  } catch (error) {
    // Improved error handling
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED') {
        console.error('API request timed out');
        throw new Error('Connection to weather service timed out. Please try again.');
      } else if (error.response) {
        console.error('API error response:', error.response.status, error.response.data);
        throw new Error(`Weather service error (${error.response.status}): ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        console.error('No API response received');
        throw new Error('No response from weather service. Please check your internet connection.');
      }
    }
    console.error('Air quality API error:', error);
    throw error instanceof Error ? error : new Error('Failed to fetch air quality data');
  }
}

/**
 * OpenWeatherMap's air pollution endpoint always reports concentrations in
 * µg/m³. The app's AQI breakpoints and the UI treat CO in mg/m³, so CO must
 * be converted unconditionally (1 mg/m³ = 1000 µg/m³). A conditional
 * conversion based on magnitude is unreliable for clean-air readings.
 */
function validateAndTransformData(data: any, location: Location): AirQualityData | null {
  try {
    if (!data || !data.list || !data.list[0]) {
      console.error('Invalid API response structure');
      return null;
    }

    const measurement = data.list[0];

    // Validate required fields
    if (typeof measurement.main?.aqi !== 'number' || !measurement.components) {
      console.error('Missing required fields in API response');
      return null;
    }

    const components = measurement.components;
    const validatedComponents: Record<string, number> = {};

    // OpenWeatherMap API returns these specific pollutants
    const expectedPollutants = ['co', 'no', 'no2', 'o3', 'so2', 'pm2_5', 'pm10', 'nh3'];

    for (const pollutant of expectedPollutants) {
      const raw = components[pollutant];
      if (typeof raw === 'number' && !isNaN(raw)) {
        validatedComponents[pollutant] = pollutant === 'co' ? raw / 1000 : raw;
      } else {
        console.warn(`Missing or invalid value for ${pollutant}, defaulting to 0`);
        validatedComponents[pollutant] = 0;
      }
    }

    // Create the validated data structure
    const result: AirQualityData = {
      list: [{
        main: {
          aqi: Number(measurement.main.aqi)
        },
        components: validatedComponents,
        dt: measurement.dt
      }],
      coord: {
        lat: data.coord?.lat ?? location.coordinates.lat,
        lon: data.coord?.lon ?? location.coordinates.lon
      }
    };

    return result;
  } catch (error) {
    console.error('Error validating API data:', error);
    return null;
  }
}

// Add a test function to verify API connectivity
export async function testApiConnection(): Promise<boolean> {
  try {
    const { lat, lon } = DEFAULT_LOCATION.coordinates;
    const response = await api.get(
      `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`
    );
    return response.status === 200;
  } catch (error) {
    console.error('API connection test failed:', error);
    return false;
  }
}
