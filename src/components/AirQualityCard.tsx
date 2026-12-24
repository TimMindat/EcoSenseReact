import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { getAirQualityData } from '../lib/api/airQuality';
import { EGYPT_GOVERNORATES } from '../lib/config/locations';
import { AQICalculator } from '../lib/aqi/calculator';
import type { AirQualityData } from '../lib/types/airQuality';
import { motion } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';
import { RefreshCw, AlertTriangle, MapPin } from 'lucide-react';

interface Governorate {
  name: string;
  coordinates: { lat: number; lon: number };
}

interface ProcessedAQI {
  aqi: number;
  category: string;
  dominantPollutant: string;
}

interface CardData {
  raw: AirQualityData;
  processed: ProcessedAQI;
  allComponents: Record<string, number>;
  /** Server measurement time (seconds since epoch) reported by the API. */
  measuredAt: number;
}

// US EPA criteria pollutants that have defined AQI breakpoints. NO and NH3 are
// reported by the API but are not part of the AQI, so they must be excluded to
// avoid skewing (or breaking) the calculation.
const CRITERIA_POLLUTANTS = ['pm2_5', 'pm10', 'o3', 'no2', 'so2', 'co'] as const;

// OpenWeatherMap refreshes its air pollution product about once an hour.
const REFRESH_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
// Flag data as potentially outdated past this age.
const STALE_THRESHOLD_MINUTES = 180; // 3 hours

export default function AirQualityCard() {
  const [cardData, setCardData] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [selectedGovernorate, setSelectedGovernorate] = useState<Governorate>(EGYPT_GOVERNORATES[0]);

  const fetchData = useCallback(
    async (governorate: Governorate, mode: 'initial' | 'refresh' = 'refresh') => {
      if (mode === 'initial') {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      try {
        const data = await getAirQualityData(governorate);

        if (!data?.list?.[0]) {
          throw new Error('Invalid air quality data received');
        }

        const measurement = data.list[0];
        const components = measurement.components;

        // Only feed criteria pollutants to the AQI calculator.
        const criteria: Record<string, number> = {};
        for (const pollutant of CRITERIA_POLLUTANTS) {
          const value = components[pollutant];
          if (typeof value === 'number' && !isNaN(value)) {
            criteria[pollutant] = value;
          }
        }

        const processed = AQICalculator.calculate(criteria) as ProcessedAQI | null;
        if (!processed || typeof processed.aqi !== 'number') {
          throw new Error('Failed to calculate AQI from pollutant data');
        }

        setCardData({
          raw: data,
          processed,
          allComponents: components,
          measuredAt: measurement.dt
        });
        setError(null);
        setRefreshError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error loading air quality data';
        console.error('Error fetching air quality data:', err);
        if (mode === 'initial') {
          setError(message);
        } else {
          // Keep showing the last good reading; surface a non-blocking notice.
          setRefreshError(message);
        }
      } finally {
        if (mode === 'initial') {
          setLoading(false);
        } else {
          setRefreshing(false);
        }
      }
    },
    []
  );

  // Initial load + re-fetch when the governorate changes.
  useEffect(() => {
    fetchData(selectedGovernorate, 'initial');
  }, [selectedGovernorate, fetchData]);

  // Keep the data up to date: poll on an interval and refresh whenever the tab
  // regains focus / becomes visible again.
  useEffect(() => {
    const interval = setInterval(() => fetchData(selectedGovernorate, 'refresh'), REFRESH_INTERVAL_MS);
    const onFocus = () => fetchData(selectedGovernorate, 'refresh');
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchData(selectedGovernorate, 'refresh');
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [selectedGovernorate, fetchData]);

  const handleRefresh = () => {
    fetchData(selectedGovernorate, cardData ? 'refresh' : 'initial');
  };

  const handleGovernorateChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const selected = EGYPT_GOVERNORATES.find((gov) => gov.name === e.target.value);
    if (selected) {
      setSelectedGovernorate(selected);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 h-full flex items-center justify-center">
        <div className="flex flex-col items-center" role="status" aria-live="polite">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
          <p className="mt-4 text-gray-600">Loading air quality data for {selectedGovernorate.name}...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 h-full">
        <div className="text-center" role="alert">
          <AlertTriangle className="h-12 w-12 mx-auto text-red-500 mb-4" aria-hidden="true" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">Unable to Load Air Quality Data</h3>
          <p className="text-gray-600">{error}</p>
          <button
            onClick={handleRefresh}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!cardData) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 h-full">
        <div className="text-center">
          <p className="text-gray-600">No air quality data available</p>
        </div>
      </div>
    );
  }

  const { processed, allComponents, measuredAt } = cardData;
  const aqiColor = AQICalculator.getAQIColor(processed.aqi);

  const measuredAtMs = measuredAt * 1000;
  const measuredAgo = formatDistanceToNow(measuredAtMs, { addSuffix: true });
  const ageMinutes = (Date.now() - measuredAtMs) / 60000;
  const isStale = ageMinutes > STALE_THRESHOLD_MINUTES;

  const dominantName = formatPollutantName(processed.dominantPollutant);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 h-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <h2 className="text-2xl font-bold">Air Quality in Egypt</h2>

        <div className="mt-3 md:mt-0">
          <label htmlFor="governorate-select" className="sr-only">
            Select governorate
          </label>
          <select
            id="governorate-select"
            value={selectedGovernorate.name}
            onChange={handleGovernorateChange}
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm rounded-md"
          >
            {EGYPT_GOVERNORATES.map((governorate) => (
              <option key={governorate.name} value={governorate.name}>
                {governorate.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {refreshError && (
        <div
          className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
          role="status"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>Couldn&apos;t refresh just now ({refreshError}). Showing the most recent available reading.</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 bg-gray-50 p-4 rounded-lg">
        <div className="flex items-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex items-center justify-center rounded-full w-20 h-20 mr-4"
            style={{ backgroundColor: `${aqiColor}20`, border: `3px solid ${aqiColor}` }}
          >
            <span className="text-3xl font-bold" style={{ color: aqiColor }} aria-hidden="true">
              {processed.aqi}
            </span>
          </motion.div>
          <div role="status" aria-live="polite">
            <div className="text-xl font-semibold" style={{ color: aqiColor }}>
              {processed.category}
            </div>
            <div className="text-sm text-gray-600">
              AQI {processed.aqi} &middot; Main pollutant: {dominantName}
            </div>
            <div className="text-sm text-gray-600 flex items-center gap-1 mt-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Measured {measuredAgo}
              {isStale && (
                <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">
                  may be outdated
                </span>
              )}
            </div>
            <div className="text-xs text-gray-400 mt-0.5">
              {format(measuredAtMs, 'MMM d, yyyy HH:mm')}
            </div>
          </div>
        </div>

        <div className="mt-4 md:mt-0">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>
      </div>

      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">All Pollutant Levels</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(allComponents)
            .filter(([name]) => name !== 'no') // NO has no guideline and is not part of the AQI
            .map(([name, value]) => {
              const whoGuideline = AQICalculator.getWHOGuideline(name);
              const exceedsGuideline = whoGuideline !== null && value > whoGuideline;
              const percentOfGuideline = whoGuideline ? Math.min((value / whoGuideline) * 100, 200) : 100;
              const barColor = getBarColor(percentOfGuideline);
              const isDominant = name === processed.dominantPollutant;

              // For NH3 (no WHO guideline) use a sensible reference level.
              const displayGuideline = name === 'nh3' && !whoGuideline ? 100 : whoGuideline;
              const displayPercent =
                name === 'nh3' && !whoGuideline ? Math.min((value / 100) * 100, 200) : percentOfGuideline;

              return (
                <div
                  key={name}
                  className={`bg-gray-50 p-4 rounded-lg ${isDominant ? 'ring-2 ring-green-500' : ''}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <div className="font-medium flex items-center gap-1">
                      {formatPollutantName(name)}
                      {isDominant && (
                        <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-green-700">
                          Main
                        </span>
                      )}
                    </div>
                    <div className="flex items-center">
                      <span className="text-lg font-semibold mr-1">{value.toFixed(2)}</span>
                      <span className="text-xs text-gray-500">{getPollutantUnit(name)}</span>
                    </div>
                  </div>

                  <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${displayPercent}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className="absolute top-0 left-0 h-full rounded-full"
                      style={{ backgroundColor: barColor }}
                    />
                    {displayGuideline !== null && (
                      <div
                        className="absolute top-0 h-full w-px bg-gray-800"
                        style={{ left: '100%', transform: 'translateX(-100%)' }}
                      />
                    )}
                  </div>

                  <div className="flex justify-between mt-1">
                    {displayGuideline !== null ? (
                      <div className="text-xs text-gray-600">
                        {name === 'nh3' && !whoGuideline ? 'Reference Level:' : 'WHO Guideline:'}{' '}
                        <span className="font-semibold">
                          {displayGuideline} {getPollutantUnit(name)}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-600">No guideline available</div>
                    )}
                    {exceedsGuideline && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse' }}
                        className="text-xs text-red-500 font-semibold"
                      >
                        Exceeded
                      </motion.span>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      <div className="text-xs text-gray-500 mt-6 border-t pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            AQI computed from measured pollutant concentrations (US EPA scale). Data provided by OpenWeather Air
            Pollution API.
          </span>
          <a
            href="https://openweathermap.org/api/air-pollution"
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-600 hover:text-green-800 hover:underline shrink-0"
          >
            API Documentation
          </a>
        </div>
      </div>
    </div>
  );
}

const POLLUTANT_LONG_NAMES: Record<string, string> = {
  co: 'Carbon Monoxide (CO)',
  no: 'Nitric Oxide (NO)',
  no2: 'Nitrogen Dioxide (NO₂)',
  o3: 'Ozone (O₃)',
  so2: 'Sulfur Dioxide (SO₂)',
  pm2_5: 'Fine Particles (PM2.5)',
  pm10: 'Coarse Particles (PM10)',
  nh3: 'Ammonia (NH₃)'
};

function formatPollutantName(name: string): string {
  return POLLUTANT_LONG_NAMES[name] ?? name;
}

function getPollutantUnit(name: string): string {
  return name === 'co' ? 'mg/m³' : 'μg/m³';
}

function getBarColor(percentOfGuideline: number): string {
  if (percentOfGuideline <= 50) return '#00e400'; // Good
  if (percentOfGuideline <= 100) return '#ffff00'; // Moderate
  if (percentOfGuideline <= 150) return '#ff7e00'; // Unhealthy for Sensitive Groups
  if (percentOfGuideline <= 200) return '#ff0000'; // Unhealthy
  return '#99004c'; // Very Unhealthy or Hazardous
}
