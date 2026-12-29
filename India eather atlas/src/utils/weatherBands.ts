export type TemperatureUnit = 'C' | 'F';

export type ThermalBandId = 'snow' | 'fog' | 'haze' | 'sun';

export interface ThermalBandSpec {
  id: ThermalBandId;
  label: string;
  rangeRule: string;
  effectName: string;
  description: string;
  accentTextClass: string;
  accentBgClass: string;
  accentBorderClass: string;
}

export const THERMAL_BANDS: ThermalBandSpec[] = [
  {
    id: 'snow',
    label: 'Sub-Alpine Cold',
    rangeRule: '< 5°C',
    effectName: 'Snowfall',
    description: 'Medium snowflakes fall top-to-bottom for 5 seconds.',
    accentTextClass: 'text-sky-700',
    accentBgClass: 'bg-sky-50',
    accentBorderClass: 'border-sky-200',
  },
  {
    id: 'fog',
    label: 'Cool Winter Fog',
    rangeRule: '5°C – 15°C (inclusive)',
    effectName: 'Foggy Drift',
    description: 'Layered translucent fog banks drift across the viewport for 5 seconds.',
    accentTextClass: 'text-slate-700',
    accentBgClass: 'bg-slate-100',
    accentBorderClass: 'border-slate-300',
  },
  {
    id: 'haze',
    label: 'Mild Haze & Clouds',
    rangeRule: '> 15°C and < 20°C',
    effectName: 'Haze & Clouds',
    description: 'Medium haze and clouds drift gently and fade out at 5 seconds.',
    accentTextClass: 'text-indigo-700',
    accentBgClass: 'bg-indigo-50',
    accentBorderClass: 'border-indigo-200',
  },
  {
    id: 'sun',
    label: 'Warm & Bright',
    rangeRule: '≥ 20°C',
    effectName: 'Solar Cascade',
    description: 'Medium radiant sun emblems descend top-to-bottom for 5 seconds.',
    accentTextClass: 'text-amber-700',
    accentBgClass: 'bg-amber-50',
    accentBorderClass: 'border-amber-200',
  },
];

/**
 * Evaluates the strict, mutually exclusive thermal band in Celsius:
 * - tempC < 5: 'snow'
 * - 5 <= tempC <= 15: 'haze'
 * - 15 < tempC < 20: 'petals'
 * - tempC >= 20: 'sun'
 */
export function resolveThermalBand(tempC: number): ThermalBandSpec {
  if (tempC < 5) {
    return THERMAL_BANDS[0];
  }
  if (tempC <= 15) {
    return THERMAL_BANDS[1];
  }
  if (tempC < 20) {
    return THERMAL_BANDS[2];
  }
  return THERMAL_BANDS[3];
}

export function celsiusToFahrenheit(tempC: number): number {
  return Math.round(((tempC * 9) / 5 + 32) * 10) / 10;
}

export function formatTemperature(tempC: number, unit: TemperatureUnit): string {
  const value = unit === 'C' ? Math.round(tempC * 10) / 10 : celsiusToFahrenheit(tempC);
  const formatted = Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1);
  return `${formatted}°${unit}`;
}

export function describeWmoCode(code: number): {
  summary: string;
  sentenceCondition: string;
} {
  if (code === 0) {
    return {summary: 'Clear Sky', sentenceCondition: 'clear'};
  }
  if (code === 1) {
    return {summary: 'Mainly Clear', sentenceCondition: 'mostly clear'};
  }
  if (code === 2) {
    return {summary: 'Partly Cloudy', sentenceCondition: 'partly cloudy'};
  }
  if (code === 3) {
    return {summary: 'Overcast', sentenceCondition: 'overcast'};
  }
  if (code === 45 || code === 48) {
    return {summary: 'Fog & Mist', sentenceCondition: 'misty'};
  }
  if (code >= 51 && code <= 57) {
    return {summary: 'Light Drizzle', sentenceCondition: 'drizzly'};
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return {summary: 'Rain Showers', sentenceCondition: 'rainy'};
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {summary: 'Snowfall', sentenceCondition: 'snowy'};
  }
  if (code >= 95 && code <= 99) {
    return {summary: 'Thunderstorm', sentenceCondition: 'stormy'};
  }
  return {summary: 'Variable Skies', sentenceCondition: 'changeable'};
}
