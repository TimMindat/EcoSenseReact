export interface AirQualityData {
  list: Array<{
    main: {
      aqi: number;
    };
    components: PollutantData;
    dt: number;
  }>;
  coord: {
    lat: number;
    lon: number;
  };
}

export interface PollutantData {
  /** Pollutant concentrations keyed by pollutant id (co, no, no2, o3, so2, pm2_5, pm10, nh3). */
  [key: string]: number;
}

export interface AirQualityStatus {
  label: string;
  color: string;
  bgColor: string;
  textColor: string;
  percentage: number;
}

export type {
  HistoricalDataPoint,
  DateRange,
  PollutantFilter,
  ChartConfig,
  PollutantChartConfigs
} from './airQualityHistory';