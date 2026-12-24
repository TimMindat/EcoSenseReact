export interface PollutantLimit {
  name: string;
  label: string;
  unit: string;
  max: number;
  who_guideline: number;
}

export const POLLUTANT_LIMITS: Record<string, PollutantLimit> = {
  'pm2_5': {
    name: 'PM2.5',
    label: 'PM2.5',
    unit: 'μg/m³',
    max: 500,
    who_guideline: 5
  },
  'pm10': {
    name: 'PM10',
    label: 'PM10',
    unit: 'μg/m³',
    max: 600,
    who_guideline: 15
  },
  'o3': {
    name: 'Ozone',
    label: 'Ozone',
    unit: 'μg/m³',
    max: 0.6,
    who_guideline: 0.1
  },
  'no2': {
    name: 'Nitrogen Dioxide',
    label: 'Nitrogen Dioxide',
    unit: 'μg/m³',
    max: 2000,
    who_guideline: 25
  },
  'so2': {
    name: 'Sulfur Dioxide',
    label: 'Sulfur Dioxide',
    unit: 'μg/m³',
    max: 1000,
    who_guideline: 40
  },
  'co': {
    name: 'Carbon Monoxide',
    label: 'Carbon Monoxide',
    unit: 'mg/m³',
    max: 50,
    who_guideline: 4
  }
};
