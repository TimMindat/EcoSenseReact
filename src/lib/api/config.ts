// Single source of truth for the OpenWeather key. Prefer the environment
// variable so the key can be rotated without a code change; fall back to the
// known-working project key.
const OPENWEATHER_API_KEY =
  import.meta.env.VITE_OPENWEATHER_API_KEY || '9e50c77b0c52599821d203df482a5f95';

export const API_CONFIG = {
  OPENWEATHER_BASE_URL: 'https://api.openweathermap.org/data/2.5',
  OPENWEATHER_API_KEY,
  DEFAULT_LOCATION: {
    lat: 30.0444,  // Cairo latitude
    lon: 31.2357,  // Cairo longitude
    city: 'Cairo',
    country: 'Egypt'
  },
  // OpenWeatherMap updates the air pollution product roughly once per hour.
  // Poll every 10 minutes so the UI stays fresh without wasting quota.
  CACHE_TIME: 600000, // 10 minutes in milliseconds
  RETRY_COUNT: 3,
  RETRY_DELAY: 5000, // 5 seconds
};