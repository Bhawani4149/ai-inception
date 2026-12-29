import {
  AlertTriangle,
  Cloud,
  CloudFog,
  Droplets,
  Navigation,
  RefreshCw,
  RotateCcw,
  Snowflake,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import {IndianRegion} from '../data/indianStates';
import {WeatherReading} from '../services/weatherService';
import {
  celsiusToFahrenheit,
  formatTemperature,
  resolveThermalBand,
  TemperatureUnit,
} from '../utils/weatherBands';

interface WeatherObservatoryCardProps {
  region: IndianRegion;
  reading: WeatherReading | null;
  isLoading: boolean;
  unit: TemperatureUnit;
  onUnitChange: (unit: TemperatureUnit) => void;
  onReplayEffect: () => void;
  onRefreshWeather: () => void;
  effectActive: boolean;
  remainingSeconds: number;
}

export function WeatherObservatoryCard({
  region,
  reading,
  isLoading,
  unit,
  onUnitChange,
  onReplayEffect,
  onRefreshWeather,
  effectActive,
  remainingSeconds,
}: WeatherObservatoryCardProps) {
  const band = reading ? resolveThermalBand(reading.temperatureC) : null;

  const displayTempNumber = reading
    ? unit === 'C'
      ? reading.temperatureC
      : celsiusToFahrenheit(reading.temperatureC)
    : null;

  const formattedNumber =
    displayTempNumber !== null
      ? Number.isInteger(displayTempNumber)
        ? displayTempNumber.toFixed(0)
        : displayTempNumber.toFixed(1)
      : '--';

  const observedTime = reading
    ? new Date(reading.observedAtIso).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  const BandIcon =
    band?.id === 'snow'
      ? Snowflake
      : band?.id === 'fog'
        ? CloudFog
        : band?.id === 'haze'
          ? Cloud
          : Sun;

  return (
    <section
      id="observatory"
      aria-label="Live weather observatory reading"
      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-6"
    >
      {/* Card Header + Unit & Replay Toolbar */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span>{region.type}</span>
            <span aria-hidden="true">·</span>
            <span>{region.region} India</span>
            <span aria-hidden="true">·</span>
            <span>Capital: {region.capital}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Elev. {region.elevationM} m</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {region.name}
          </h1>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Temperature unit"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onUnitChange('C')}
              aria-pressed={unit === 'C'}
              className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                unit === 'C'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              °C
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('F')}
              aria-pressed={unit === 'F'}
              className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                unit === 'F'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              °F
            </button>
          </div>

          <button
            type="button"
            onClick={onRefreshWeather}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 hover:text-slate-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isLoading ? 'Updating' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={onReplayEffect}
            disabled={!reading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {effectActive
                ? `Playing (${remainingSeconds}s)`
                : 'Replay 5s effect'}
            </span>
          </button>
        </div>
      </div>

      {/* Explicit Offline / Cached Fallback Alert */}
      {reading && reading.source !== 'live' && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertTriangle
              className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              {reading.errorNote ?? 'Live Open-Meteo telemetry is currently unavailable.'}{' '}
              Showing{' '}
              {reading.source === 'cached'
                ? 'last cached station reading'
                : 'offline baseline reading'}{' '}
              so controls remain usable.
            </span>
          </div>
          <button
            type="button"
            onClick={onRefreshWeather}
            className="text-xs font-semibold text-amber-900 underline underline-offset-4 hover:text-amber-700 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Retry live fetch
          </button>
        </div>
      )}

      {/* Primary Temperature & Condition Focal Readout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 flex items-baseline gap-3">
          <span className="font-mono tabular-nums text-5xl sm:text-6xl font-bold tracking-tight text-slate-900">
            {isLoading && !reading ? '...' : formattedNumber}
          </span>
          <span className="font-mono text-2xl font-medium text-slate-400">
            °{unit}
          </span>
        </div>

        <div className="md:col-span-5 flex flex-col gap-2 md:border-l md:border-slate-100 md:pl-6">
          <div className="text-xs text-slate-500">Current Condition</div>
          <div className="font-display text-lg font-semibold text-slate-900">
            {reading ? reading.conditionSummary : 'Fetching Open-Meteo...'}
          </div>
          {band && (
            <div className="flex items-center gap-2 text-xs text-slate-600 mt-0.5">
              <BandIcon
                className={`w-4 h-4 shrink-0 ${band.accentTextClass}`}
                aria-hidden="true"
              />
              <span>
                Thermal band: <strong className="font-semibold text-slate-800">{band.effectName}</strong>{' '}
                <span className="font-mono text-slate-500">({band.rangeRule})</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Tabular Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-slate-100">
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Thermometer className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Feels Like</span>
          </div>
          <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
            {reading ? formatTemperature(reading.apparentTemperatureC, unit) : '--'}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Droplets className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Relative Humidity</span>
          </div>
          <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
            {reading ? `${reading.humidityPct}%` : '--'}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Wind className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Wind (10m)</span>
          </div>
          <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
            {reading ? `${reading.windSpeedKmh} km/h` : '--'}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Navigation className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Telemetry Source</span>
          </div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 truncate">
            {reading
              ? reading.source === 'live'
                ? `Open-Meteo · ${observedTime}`
                : reading.source === 'cached'
                  ? `Cached · ${observedTime}`
                  : 'Offline Fallback'
              : 'Connecting...'}
          </div>
        </div>
      </div>
    </section>
  );
}
