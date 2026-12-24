export interface WeatherResponse {
  location: {
    name: string;
    region: string;
    country: string;
    lat: number;
    lon: number;
    localtime: string;
  };
  current: {
    temp_c: number;
    condition: {
      text: string;
      icon: string;
    };
    wind_kph: number;
    wind_dir: string;
    pressure_mb: number;
    precip_mm: number;
    humidity: number;
    feelslike_c: number;
    uv: number;
    last_updated: string;
  };
  forecast: {
    forecastday: Array<{
      date: string;
      day: {
        maxtemp_c: number;
        mintemp_c: number;
        avgtemp_c: number;
        condition: {
          text: string;
          icon: string;
        };
        daily_chance_of_rain: number;
      };
      hour: Array<{
        time: string;
        temp_c: number;
        condition: {
          text: string;
          icon: string;
        };
        wind_kph: number;
        humidity: number;
        feelslike_c: number;
      }>;
    }>;
  };
}

export type { Location } from './location';

export interface WeatherCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

/** Current weather as returned by the OpenWeatherMap `/weather` endpoint. */
export interface WeatherData {
  coord?: { lat: number; lon: number };
  weather: WeatherCondition[];
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  wind: { speed: number; deg: number };
  dt: number;
  name: string;
}

/** Forecast as returned by the OpenWeatherMap `/onecall` endpoint. */
export interface WeatherForecast {
  lat: number;
  lon: number;
  timezone: string;
  current?: WeatherData;
  hourly: Array<{
    dt: number;
    temp: number;
    humidity: number;
    wind_speed: number;
    weather: WeatherCondition[];
  }>;
  daily: Array<{
    dt: number;
    temp: { min: number; max: number; day: number };
    humidity: number;
    wind_speed: number;
    weather: WeatherCondition[];
  }>;
}

export interface HistoricalWeatherHour {
  dt: number;
  temp: number;
  humidity: number;
  wind_speed: number;
  weather: WeatherCondition[];
}

export interface HistoricalWeatherDay {
  dt: number;
  temp: { min: number; max: number };
  hourly: HistoricalWeatherHour[];
}

/** Historical weather assembled from the OpenWeatherMap time-machine endpoint. */
export interface HistoricalWeather {
  days: HistoricalWeatherDay[];
}

/** Forecast as returned by the WeatherAPI `/forecast.json` endpoint. */
export interface WeatherAPIForecast {
  location: {
    name: string;
    region: string;
    country: string;
    localtime: string;
  };
  current: {
    temp_c: number;
    humidity: number;
    wind_kph: number;
    condition: { text: string; icon: string };
  };
  forecast: {
    forecastday: Array<{
      date: string;
      day: {
        maxtemp_c: number;
        mintemp_c: number;
        avgtemp_c: number;
        condition: { text: string; icon: string };
      };
      hour: Array<{
        time: string;
        temp_c: number;
        condition: { text: string; icon: string };
      }>;
    }>;
  };
}

/** Daily high/low temperature bound to UI validity state. */
export interface TemperatureRange {
  high: number;
  low: number;
  isValid: boolean;
}