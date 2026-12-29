import React, {useMemo} from 'react';
import {usePrefersReducedMotion} from '../hooks/usePrefersReducedMotion';
import {
  formatTemperature,
  resolveThermalBand,
  TemperatureUnit,
  ThermalBandId,
} from '../utils/weatherBands';

export interface ActiveEffectPayload {
  id: number;
  temperatureC: number;
  label: string;
  isPreview?: boolean;
}

interface TemperatureEffectOverlayProps {
  effect: ActiveEffectPayload | null;
  unit: TemperatureUnit;
  remainingSeconds: number;
}

interface ParticleSpec {
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delaySec: number;
  durationSec: number;
  swayX: string;
  startX: string;
  endX: string;
  driftY: string;
  maxOpacity: number;
}

function buildParticles(bandId: ThermalBandId, count: number): ParticleSpec[] {
  const items: ParticleSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i * 37 + 13) % 100;
    const lanePct = ((i + 0.5) / count) * 92 + 4;
    const jitterPct = ((seed % 11) - 5) * 0.8;
    const leftPct = Math.max(3, Math.min(95, lanePct + jitterPct));

    if (bandId === 'fog') {
      // Layered translucent fog ribbons spanning across horizontal elevation bands
      const bandRow = i % 5;
      const topPct = 6 + bandRow * 18 + (seed % 5);
      const direction = i % 2 === 0 ? 1 : -1;
      items.push({
        id: i,
        leftPct: (i * 19) % 68,
        topPct,
        sizePx: 260 + (seed % 120),
        delaySec: (i % 4) * 0.12,
        durationSec: 4.6 + (seed % 4) * 0.1,
        swayX: '0px',
        startX: `${direction * (-14 - (seed % 8))}vw`,
        endX: `${direction * (16 + (seed % 12))}vw`,
        driftY: `${(i % 2 === 0 ? 1 : -1) * (6 + (seed % 10))}px`,
        maxOpacity: 0.72 + (seed % 18) / 100,
      });
    } else if (bandId === 'haze') {
      // Medium-sized haze/clouds with gentle horizontal drift and fade-out at 5s
      const bandRow = i % 4;
      const topPct = 10 + bandRow * 19 + (seed % 7);
      items.push({
        id: i,
        leftPct: (i * 17) % 80,
        topPct,
        sizePx: 112 + (seed % 48),
        delaySec: (i % 5) * 0.14,
        durationSec: 4.5 + (seed % 4) * 0.1,
        swayX: '0px',
        startX: `${-8 - (seed % 10)}vw`,
        endX: `${14 + (seed % 16)}vw`,
        driftY: `${(i % 2 === 0 ? 1 : -1) * (4 + (seed % 8))}px`,
        maxOpacity: 0.68 + (seed % 18) / 100,
      });
    } else {
      const baseSize = bandId === 'snow' ? 30 + (seed % 14) : 34 + (seed % 14);
      items.push({
        id: i,
        leftPct,
        topPct: -10,
        sizePx: baseSize,
        delaySec: ((i * 7) % 10) * 0.11,
        durationSec: 3.7 + (seed % 6) * 0.14,
        swayX: `${(i % 2 === 0 ? 1 : -1) * (14 + (seed % 20))}px`,
        startX: '0vw',
        endX: '0vw',
        driftY: '0px',
        maxOpacity: 0.92,
      });
    }
  }
  return items;
}

function SnowflakeGraphic({size}: {size: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-xs"
    >
      <g stroke="#0284C7" strokeWidth="2.1" strokeLinecap="round">
        <line x1="18" y1="3" x2="18" y2="33" />
        <line x1="5" y1="10.5" x2="31" y2="25.5" />
        <line x1="31" y1="10.5" x2="5" y2="25.5" />
        <polyline points="14,7 18,11 22,7" />
        <polyline points="14,29 18,25 22,29" />
        <polyline points="8.5,14.5 12.5,14.8 11.2,10.8" />
        <polyline points="27.5,21.5 23.5,21.2 24.8,25.2" />
        <polyline points="24.8,10.8 23.5,14.8 27.5,14.5" />
        <polyline points="11.2,25.2 12.5,21.2 8.5,21.5" />
      </g>
      <circle cx="18" cy="18" r="2.6" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
    </svg>
  );
}

function FogBankGraphic({width, id}: {width: number; id: number}) {
  const height = Math.round(width * 0.34);
  const gradId = `fog-grad-${id}`;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 280 96"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="280" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0" />
          <stop offset="25%" stopColor="#CBD5E1" stopOpacity="0.62" />
          <stop offset="50%" stopColor="#E2E8F0" stopOpacity="0.78" />
          <stop offset="75%" stopColor="#CBD5E1" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="8" y="16" width="240" height="26" rx="13" fill={`url(#${gradId})`} />
      <rect x="32" y="38" width="240" height="28" rx="14" fill={`url(#${gradId})`} />
      <rect x="18" y="64" width="210" height="20" rx="10" fill={`url(#${gradId})`} />
    </svg>
  );
}

function HazeCloudGraphic({width}: {width: number}) {
  const height = Math.round(width * 0.46);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 160 74"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 58H128C141.255 58 152 47.7025 152 35C152 22.8497 142.172 12.9056 129.662 12.062C124.228 4.74957 115.495 0 105.6 0C92.5487 0 81.4847 8.33245 77.6743 19.8698C74.0846 17.4192 69.7405 16 65.0667 16C52.6955 16 42.6667 25.6706 42.6667 37.6C42.6667 38.2827 42.7003 38.9577 42.7662 39.6238C30.4845 40.3237 20.8 50.1072 20.8 62.1333"
        fill="#CBD5E1"
        fillOpacity="0.72"
      />
      <rect x="8" y="48" width="144" height="14" rx="7" fill="#E2E8F0" fillOpacity="0.86" />
      <rect x="26" y="61" width="108" height="7" rx="3.5" fill="#94A3B8" fillOpacity="0.45" />
    </svg>
  );
}

function SunGraphic({size}: {size: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-xs"
    >
      <g stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round">
        <line x1="20" y1="2.5" x2="20" y2="7" />
        <line x1="20" y1="33" x2="20" y2="37.5" />
        <line x1="2.5" y1="20" x2="7" y2="20" />
        <line x1="33" y1="20" x2="37.5" y2="20" />
        <line x1="7.6" y1="7.6" x2="10.8" y2="10.8" />
        <line x1="29.2" y1="29.2" x2="32.4" y2="32.4" />
        <line x1="32.4" y1="7.6" x2="29.2" y2="10.8" />
        <line x1="10.8" y1="29.2" x2="7.6" y2="32.4" />
      </g>
      <circle cx="20" cy="20" r="9.5" fill="#FBBF24" stroke="#D97706" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="5.5" fill="#FDE68A" />
    </svg>
  );
}

export function TemperatureEffectOverlay({
  effect,
  unit,
  remainingSeconds,
}: TemperatureEffectOverlayProps) {
  const reducedMotion = usePrefersReducedMotion();

  const band = useMemo(
    () => (effect ? resolveThermalBand(effect.temperatureC) : null),
    [effect]
  );

  // Capped particle count for smooth 60fps mobile and desktop rendering
  const particles = useMemo(() => {
    if (!band) return [];
    const count = band.id === 'fog' ? 10 : band.id === 'haze' ? 12 : 18;
    return buildParticles(band.id, count);
  }, [band]);

  if (!effect || !band) {
    return null;
  }

  const bandAmbientTint =
    band.id === 'snow'
      ? 'bg-sky-500/[0.04]'
      : band.id === 'fog'
        ? 'bg-slate-400/[0.12] backdrop-blur-[1px]'
        : band.id === 'haze'
          ? 'bg-indigo-400/[0.05]'
          : 'bg-amber-400/[0.05]';

  return (
    <div
      key={effect.id}
      aria-hidden="true"
      className={`fixed inset-0 z-40 pointer-events-none overflow-hidden overlay-window ${bandAmbientTint}`}
    >
      {/* Animated GPU-composited particles (skipped motion when prefers-reduced-motion is set) */}
      {!reducedMotion &&
        particles.map((p) => {
          const style: React.CSSProperties & Record<string, string | number> = {
            left: `${p.leftPct}%`,
            top: `${p.topPct}%`,
            '--duration': `${p.durationSec}s`,
            '--delay': `${p.delaySec}s`,
            '--sway-x': p.swayX,
            '--start-x': p.startX,
            '--end-x': p.endX,
            '--drift-y': p.driftY,
            '--max-opacity': p.maxOpacity,
          };

          const animClass =
            band.id === 'snow'
              ? 'particle-snow'
              : band.id === 'fog'
                ? 'particle-fog'
                : band.id === 'haze'
                  ? 'particle-haze'
                  : 'particle-sun';

          return (
            <div key={p.id} style={style} className={`absolute ${animClass}`}>
              {band.id === 'snow' && <SnowflakeGraphic size={p.sizePx} />}
              {band.id === 'fog' && <FogBankGraphic width={p.sizePx} id={p.id} />}
              {band.id === 'haze' && <HazeCloudGraphic width={p.sizePx} />}
              {band.id === 'sun' && <SunGraphic size={p.sizePx} />}
            </div>
          );
        })}

      {/* Non-blocking temperature indicator shown during the 5-second visual overlay */}
      <div className="fixed bottom-5 right-5 z-50 pointer-events-none">
        <div
          className={`bg-white/95 backdrop-blur-xs border ${band.accentBorderClass} rounded-xl px-4 py-3 shadow-md flex items-center gap-4`}
        >
          <div className="flex items-center gap-2.5">
            {band.id === 'snow' && <SnowflakeGraphic size={26} />}
            {band.id === 'fog' && <FogBankGraphic width={44} id={999} />}
            {band.id === 'haze' && <HazeCloudGraphic width={38} />}
            {band.id === 'sun' && <SunGraphic size={28} />}
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {formatTemperature(effect.temperatureC, unit)}
                </span>
                <span className={`text-xs font-semibold ${band.accentTextClass}`}>
                  {band.effectName}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                {effect.label}
                {effect.isPreview ? ' · Boundary preview' : ''}
                {' · '}
                <span className="font-mono tabular-nums">{remainingSeconds}s</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
