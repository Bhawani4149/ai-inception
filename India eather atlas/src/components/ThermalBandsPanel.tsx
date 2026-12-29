import {Play} from 'lucide-react';
import {
  formatTemperature,
  TemperatureUnit,
  THERMAL_BANDS,
  ThermalBandId,
} from '../utils/weatherBands';

interface ThermalBandsPanelProps {
  activeBandId: ThermalBandId | null;
  unit: TemperatureUnit;
  onPreviewBand: (sampleTempC: number, label: string) => void;
}

const PREVIEW_SAMPLES: Record<ThermalBandId, {tempC: number; label: string}> = {
  snow: {tempC: 2.5, label: 'Sample (< 5°C)'},
  fog: {tempC: 12.0, label: 'Sample (5°C–15°C)'},
  haze: {tempC: 17.5, label: 'Sample (> 15°C & < 20°C)'},
  sun: {tempC: 20.0, label: 'Boundary (≥ 20°C)'},
};

export function ThermalBandsPanel({
  activeBandId,
  unit,
  onPreviewBand,
}: ThermalBandsPanelProps) {
  return (
    <section
      id="thermal-bands"
      aria-label="Temperature visual effect boundary rules"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            5-Second Thermal Visual Rules
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Visual regimes evaluate against the canonical Celsius reading with mutually
            exclusive boundary thresholds at 5°C, 15°C, and 20°C.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
          Duration: 5.0s · GPU-composited
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {THERMAL_BANDS.map((band) => {
          const isActive = activeBandId === band.id;
          const preview = PREVIEW_SAMPLES[band.id];
          return (
            <div
              key={band.id}
              className={`rounded-lg border p-4 flex flex-col justify-between gap-4 transition-colors ${
                isActive
                  ? `${band.accentBgClass} ${band.accentBorderClass}`
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                    {band.rangeRule}
                  </span>
                  {isActive && (
                    <span className={`text-xs font-semibold ${band.accentTextClass}`}>
                      Active
                    </span>
                  )}
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {band.effectName}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {band.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onPreviewBand(preview.tempC, preview.label)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-slate-300 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Preview ({formatTemperature(preview.tempC, unit)})
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
        Boundary note: <span className="font-mono text-slate-700">&lt; 5°C</span> triggers
        snowflakes; <span className="font-mono text-slate-700">5°C</span> through{' '}
        <span className="font-mono text-slate-700">15°C</span> inclusive triggers the foggy
        animation; strictly between{' '}
        <span className="font-mono text-slate-700">&gt; 15°C</span> and{' '}
        <span className="font-mono text-slate-700">&lt; 20°C</span> triggers medium-sized
        haze and clouds; and <span className="font-mono text-slate-700">≥ 20°C</span>{' '}
        (including <span className="font-mono text-slate-700">20°C</span>) triggers sun
        elements.
      </p>
    </section>
  );
}
