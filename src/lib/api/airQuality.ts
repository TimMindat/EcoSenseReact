import axios from 'axios';
import { DEFAULT_LOCATION } from '../config/locations';
import { API_CONFIG } from './config';
import { AirQualityData, HistoricalDataPoint } from '../types/airQuality';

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

/**
 * Lightweight structural validation for an AirQualityData payload.
 */
export function validateAirQualityData(data: any): data is AirQualityData {
  if (!data || !Array.isArray(data.list) || data.list.length === 0) {
    return false;
  }
  const measurement = data.list[0];
  return typeof measurement?.main?.aqi === 'number' && Boolean(measurement?.components);
}

// Add a test function to verify API connectivity
export async function testApiConnection(): Promise<boolean> {
  try {
    const { lat, lon } = DEFAULT_LOCATION.coordinates;
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`;
    const response = await api.get(url);
    return Boolean(response.data?.list?.[0]);
  } catch (error) {
    console.error('API connection test failed:', error);
    return false;
  }
}

/**
 * Fetch historical air quality data for a date range.
 * OpenWeatherMap expects `start` and `end` as Unix timestamps (seconds).
 */
export async function getHistoricalData(
  startDate: Date,
  endDate: Date,
  location: Location = DEFAULT_LOCATION
): Promise<HistoricalDataPoint[]> {
  try {
    const { lat, lon } = location.coordinates;
    const start = Math.floor(startDate.getTime() / 1000);
    const end = Math.floor(endDate.getTime() / 1000);
    const url = `https://api.openweathermap.org/data/2.5/air_pollution/history?lat=${lat}&lon=${lon}&start=${start}&end=${end}&appid=${OPENWEATHER_API_KEY}`;

    const response = await api.get(url);
    const list = response.data?.list;
    if (!Array.isArray(list)) {
      return [];
    }

    return list.map((item: any): HistoricalDataPoint => {
      const components: Record<string, number> = {};
      const expectedPollutants = ['co', 'no', 'no2', 'o3', 'so2', 'pm2_5', 'pm10', 'nh3'];
      for (const pollutant of expectedPollutants) {
        const raw = item?.components?.[pollutant];
        components[pollutant] = typeof raw === 'number' && !isNaN(raw)
          ? (pollutant === 'co' ? raw / 1000 : raw)
          : 0;
      }
      return {
        timestamp: item?.dt ? item.dt * 1000 : Date.now(),
        components
      };
    });
  } catch (error) {
    console.error('Error fetching historical air quality data:', error);
    return [];
  }
}
