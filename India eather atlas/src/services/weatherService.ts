import {IndianRegion} from '../data/indianStates';
import {describeWmoCode} from '../utils/weatherBands';

export type WeatherSource = 'live' | 'cached' | 'fallback';

export interface WeatherReading {
  stateId: string;
  temperatureC: number;
  apparentTemperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  weatherCode: number;
  conditionSummary: string;
  sentenceCondition: string;
  observedAtIso: string;
  source: WeatherSource;
  errorNote?: string;
}

const CACHE_KEY = 'india_weather_atlas_cache_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

interface CachedStore {
  [stateId: string]: WeatherReading;
}

function readCache(): CachedStore {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CachedStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCacheEntry(stateId: string, reading: WeatherReading): void {
  try {
    const store = readCache();
    store[stateId] = reading;
    localStorage.setItem(CACHE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedReading(stateId: string): WeatherReading | null {
  const store = readCache();
  const entry = store[stateId];
  if (!entry) return null;
  const ageMs = Date.now() - new Date(entry.observedAtIso).getTime();
  if (Number.isNaN(ageMs) || ageMs > CACHE_TTL_MS) {
    return null;
  }
  return entry;
}

export function buildFallbackReading(
  region: IndianRegion,
  errorNote: string
): WeatherReading {
  const cached = getCachedReading(region.id);
  if (cached) {
    return {
      ...cached,
      source: 'cached',
      errorNote,
    };
  }

  const {summary, sentenceCondition} = describeWmoCode(region.fallbackConditionCode);
  return {
    stateId: region.id,
    temperatureC: region.fallbackTempC,
    apparentTemperatureC: region.fallbackTempC,
    humidityPct: 58,
    windSpeedKmh: 11.4,
    weatherCode: region.fallbackConditionCode,
    conditionSummary: summary,
    sentenceCondition,
    observedAtIso: new Date().toISOString(),
    source: 'fallback',
    errorNote,
  };
}

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
}

export async function fetchRegionWeather(
  region: IndianRegion,
  signal: AbortSignal
): Promise<WeatherReading> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(region.latitude));
  url.searchParams.set('longitude', String(region.longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'
  );
  url.searchParams.set('timezone', 'Asia/Kolkata');

  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => timeoutController.abort(), 8000);

  const onParentAbort = () => timeoutController.abort();
  signal.addEventListener('abort', onParentAbort, {once: true});

  try {
    const response = await fetch(url.toString(), {
      signal: timeoutController.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Open-Meteo returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as OpenMeteoResponse;
    const current = data.current;
    if (!current || typeof current.temperature_2m !== 'number') {
      throw new Error('Incomplete weather payload from Open-Meteo');
    }

    const weatherCode =
      typeof current.weather_code === 'number' ? current.weather_code : 0;
    const {summary, sentenceCondition} = describeWmoCode(weatherCode);

    const reading: WeatherReading = {
      stateId: region.id,
      temperatureC: Math.round(current.temperature_2m * 10) / 10,
      apparentTemperatureC:
        typeof current.apparent_temperature === 'number'
          ? Math.round(current.apparent_temperature * 10) / 10
          : Math.round(current.temperature_2m * 10) / 10,
      humidityPct:
        typeof current.relative_humidity_2m === 'number'
          ? Math.round(current.relative_humidity_2m)
          : 55,
      windSpeedKmh:
        typeof current.wind_speed_10m === 'number'
          ? Math.round(current.wind_speed_10m * 10) / 10
          : 8.5,
      weatherCode,
      conditionSummary: summary,
      sentenceCondition,
      observedAtIso: new Date().toISOString(),
      source: 'live',
    };

    writeCacheEntry(region.id, reading);
    return reading;
  } catch (err) {
    if (signal.aborted) {
      throw err;
    }
    const reason =
      err instanceof Error && err.name === 'AbortError'
        ? 'Request timed out while contacting Open-Meteo.'
        : 'Unable to reach Open-Meteo live telemetry.';
    return buildFallbackReading(region, reason);
  } finally {
    window.clearTimeout(timeoutId);
    signal.removeEventListener('abort', onParentAbort);
  }
}
