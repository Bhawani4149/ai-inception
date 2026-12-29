import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StateSelector} from './components/StateSelector';
import {
  ActiveEffectPayload,
  TemperatureEffectOverlay,
} from './components/TemperatureEffectOverlay';
import {ThermalBandsPanel} from './components/ThermalBandsPanel';
import {WeatherObservatoryCard} from './components/WeatherObservatoryCard';
import {WelcomeTypewriter} from './components/WelcomeTypewriter';
import {DEFAULT_STATE_ID, getRegionById} from './data/indianStates';
import {fetchRegionWeather, WeatherReading} from './services/weatherService';
import {resolveThermalBand, TemperatureUnit} from './utils/weatherBands';

const QUICK_STATION_IDS = [
  'karnataka',
  'ladakh',
  'himachal-pradesh',
  'sikkim',
  'delhi',
  'tamil-nadu',
];

const EFFECT_DURATION_MS = 5000;

export default function App() {
  const [selectedStateId, setSelectedStateId] = useState<string>(DEFAULT_STATE_ID);
  const [unit, setUnit] = useState<TemperatureUnit>(() => {
    try {
      const saved = localStorage.getItem('india_weather_unit');
      return saved === 'F' ? 'F' : 'C';
    } catch {
      return 'C';
    }
  });

  const [reading, setReading] = useState<WeatherReading | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchNonce, setFetchNonce] = useState<number>(0);
  const [replayToken, setReplayToken] = useState<number>(0);

  // 5-second visual overlay state
  const [activeEffect, setActiveEffect] = useState<ActiveEffectPayload | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(5);
  const effectTimeoutRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const effectIdCounterRef = useRef<number>(0);

  const selectedRegion = useMemo(
    () => getRegionById(selectedStateId),
    [selectedStateId]
  );

  const clearEffectTimers = useCallback(() => {
    if (effectTimeoutRef.current !== null) {
      window.clearTimeout(effectTimeoutRef.current);
      effectTimeoutRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  const triggerFiveSecondEffect = useCallback(
    (temperatureC: number, label: string, isPreview = false) => {
      clearEffectTimers();
      effectIdCounterRef.current += 1;
      const startedAt = Date.now();
      setRemainingSeconds(5);
      setActiveEffect({
        id: effectIdCounterRef.current,
        temperatureC,
        label,
        isPreview,
      });

      countdownIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const left = Math.max(1, Math.ceil((EFFECT_DURATION_MS - elapsed) / 1000));
        setRemainingSeconds(left);
      }, 250);

      effectTimeoutRef.current = window.setTimeout(() => {
        clearEffectTimers();
        setActiveEffect(null);
      }, EFFECT_DURATION_MS);
    },
    [clearEffectTimers]
  );

  // Cleanup effect timers on unmount
  useEffect(() => {
    return () => {
      clearEffectTimers();
    };
  }, [clearEffectTimers]);

  // Persist unit preference
  const handleUnitChange = useCallback((nextUnit: TemperatureUnit) => {
    setUnit(nextUnit);
    try {
      localStorage.setItem('india_weather_unit', nextUnit);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Fetch live Open-Meteo telemetry whenever selectedRegion or fetchNonce changes
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);

    fetchRegionWeather(selectedRegion, controller.signal)
      .then((nextReading) => {
        if (controller.signal.aborted) return;
        setReading(nextReading);
        setIsLoading(false);
        triggerFiveSecondEffect(
          nextReading.temperatureC,
          `${selectedRegion.capital}, ${selectedRegion.name}`,
          false
        );
      })
      .catch(() => {
        // AbortError on unmount or rapid state switch — safely ignored
      });

    return () => {
      controller.abort();
    };
  }, [selectedRegion, fetchNonce, triggerFiveSecondEffect]);

  const handleSelectRegion = useCallback((regionId: string) => {
    setSelectedStateId(regionId);
  }, []);

  const handleReplayEffect = useCallback(() => {
    if (!reading) return;
    setReplayToken((n) => n + 1);
    triggerFiveSecondEffect(
      reading.temperatureC,
      `${selectedRegion.capital}, ${selectedRegion.name}`,
      false
    );
  }, [reading, selectedRegion, triggerFiveSecondEffect]);

  const handleRefreshWeather = useCallback(() => {
    setFetchNonce((n) => n + 1);
  }, []);

  const handlePreviewBand = useCallback(
    (sampleTempC: number, label: string) => {
      triggerFiveSecondEffect(sampleTempC, label, true);
    },
    [triggerFiveSecondEffect]
  );

  const activeBandId = activeEffect
    ? resolveThermalBand(activeEffect.temperatureC).id
    : reading
      ? resolveThermalBand(reading.temperatureC).id
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#observatory"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-sm"
          >
            India Weather Atlas
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#observatory"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Observatory
            </a>
            <a
              href="#state-selector"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              State Selector
            </a>
            <a
              href="#thermal-bands"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Thermal Bands
            </a>
            <a
              href="#quick-stations"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Quick Stations
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReplayEffect}
              disabled={!reading}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
            >
              Replay 5s effect
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Searchable 36-State / UT Selector */}
          <div className="lg:col-span-4 lg:sticky lg:top-22">
            <StateSelector
              selectedId={selectedStateId}
              onSelect={handleSelectRegion}
            />
          </div>

          {/* Right Column: Welcome Typewriter + Live Weather Observatory + Quick Stations */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <WelcomeTypewriter
              region={selectedRegion}
              reading={reading}
              isLoading={isLoading}
              unit={unit}
              replayToken={replayToken}
            />

            <WeatherObservatoryCard
              region={selectedRegion}
              reading={reading}
              isLoading={isLoading}
              unit={unit}
              onUnitChange={handleUnitChange}
              onReplayEffect={handleReplayEffect}
              onRefreshWeather={handleRefreshWeather}
              effectActive={activeEffect !== null}
              remainingSeconds={remainingSeconds}
            />

            <ThermalBandsPanel
              activeBandId={activeBandId}
              unit={unit}
              onPreviewBand={handlePreviewBand}
            />

            {/* Quick-Jump Regional Stations Across Indian Climates */}
            <section
              id="quick-stations"
              aria-label="Quick-jump Indian climate stations"
              className="bg-white border border-slate-200 rounded-xl p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Quick Climate Stations
                </h2>
                <span className="text-xs text-slate-500">
                  Jump across elevation and coastal zones with live Open-Meteo data
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {QUICK_STATION_IDS.map((id) => {
                  const station = getRegionById(id);
                  const isCurrent = station.id === selectedStateId;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => handleSelectRegion(station.id)}
                      className={`text-left px-4 py-3 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                        isCurrent
                          ? 'bg-sky-50 border-sky-200 text-sky-950'
                          : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70 text-slate-800'
                      }`}
                    >
                      <div className="font-medium text-sm truncate">
                        {station.capital}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {station.name} ·{' '}
                        <span className="font-mono tabular-nums">
                          {station.elevationM}m
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>India Weather Atlas · All 28 States &amp; 8 Union Territories</span>
          <span>Live meteorological data via Open-Meteo Forecast API</span>
        </div>
      </footer>

      {/* Non-blocking 5-second Temperature Visual Effect Overlay */}
      <TemperatureEffectOverlay
        effect={activeEffect}
        unit={unit}
        remainingSeconds={remainingSeconds}
      />
    </div>
  );
}
