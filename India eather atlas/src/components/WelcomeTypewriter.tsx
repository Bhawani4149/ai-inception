import {useEffect, useMemo, useRef, useState} from 'react';
import {IndianRegion} from '../data/indianStates';
import {usePrefersReducedMotion} from '../hooks/usePrefersReducedMotion';
import {WeatherReading} from '../services/weatherService';
import {formatTemperature, TemperatureUnit} from '../utils/weatherBands';

interface WelcomeTypewriterProps {
  region: IndianRegion;
  reading: WeatherReading | null;
  isLoading: boolean;
  unit: TemperatureUnit;
  replayToken: number;
}

type AnimationPhase =
  | 'typing-hello-welcome'
  | 'pausing-before-erase'
  | 'erasing-prefix'
  | 'typing-weather'
  | 'complete';

export function WelcomeTypewriter({
  region,
  reading,
  isLoading,
  unit,
  replayToken,
}: WelcomeTypewriterProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [displayedText, setDisplayedText] = useState<string>('');
  const [phase, setPhase] = useState<AnimationPhase>('typing-hello-welcome');
  const unitRef = useRef<TemperatureUnit>(unit);
  unitRef.current = unit;

  const weatherSentence = useMemo(() => {
    if (!reading) {
      return ` — Loading weather for ${region.name}...`;
    }
    const formattedTemp = formatTemperature(reading.temperatureC, unit);
    if (reading.source === 'fallback') {
      return ` — ${region.name} is ${formattedTemp} and ${reading.sentenceCondition} (offline baseline).`;
    }
    if (reading.source === 'cached') {
      return ` — ${region.name} is ${formattedTemp} and ${reading.sentenceCondition} (cached reading).`;
    }
    return ` — ${region.name} is ${formattedTemp} and ${reading.sentenceCondition}.`;
  }, [reading, region.name, unit]);

  // Keep a ref to the latest sentence so unit toggles don't restart the animation mid-run
  // and completed sentences reflect unit changes immediately.
  const latestSentenceRef = useRef<string>(weatherSentence);
  latestSentenceRef.current = weatherSentence;

  useEffect(() => {
    if (phase === 'complete') {
      setDisplayedText(`Welcome${weatherSentence}`);
    }
  }, [weatherSentence, phase]);

  // Reset and run the 3-step sequence whenever region, reading arrival, reducedMotion, or replayToken changes.
  //Wait: only start when reading is settled (not loading) so step 3 types the real live sentence cleanly.
  useEffect(() => {
    if (isLoading || !reading) {
      if (reducedMotion) {
        setDisplayedText(`Welcome — Fetching live telemetry for ${region.name}...`);
        setPhase('complete');
      } else {
        setDisplayedText('Welcome');
        setPhase('typing-hello-welcome');
      }
      return;
    }

    const finalSentence = ` — ${region.name} is ${formatTemperature(reading.temperatureC, unitRef.current)} and ${reading.sentenceCondition}${
      reading.source === 'fallback'
        ? ' (offline baseline).'
        : reading.source === 'cached'
          ? ' (cached reading).'
          : '.'
    }`;

    if (reducedMotion) {
      setDisplayedText(`Welcome${finalSentence}`);
      setPhase('complete');
      return;
    }

    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    async function runSequence() {
      const initialWord = 'HelloWelcome';
      const prefixLength = 5; // "Hello"

      setPhase('typing-hello-welcome');
      setDisplayedText('');

      // 1. Type "HelloWelcome" character by character
      for (let i = 1; i <= initialWord.length; i += 1) {
        if (cancelled) return;
        setDisplayedText(initialWord.slice(0, i));
        await wait(52);
      }

      if (cancelled) return;
      setPhase('pausing-before-erase');
      await wait(480);

      // 2. Prefix-erase "Hello" from the start so "Welcome" remains intact
      if (cancelled) return;
      setPhase('erasing-prefix');
      for (let cut = 1; cut <= prefixLength; cut += 1) {
        if (cancelled) return;
        setDisplayedText(initialWord.slice(cut));
        await wait(78);
      }

      if (cancelled) return;
      await wait(240);

      // 3. Type the live weather sentence appended to "Welcome"
      if (cancelled) return;
      setPhase('typing-weather');
      const sentenceToType = latestSentenceRef.current;
      for (let j = 1; j <= sentenceToType.length; j += 1) {
        if (cancelled) return;
        setDisplayedText(`Welcome${sentenceToType.slice(0, j)}`);
        await wait(26);
      }

      if (cancelled) return;
      setPhase('complete');
    }

    void runSequence();

    return () => {
      cancelled = true;
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [region.id, region.name, reading, isLoading, reducedMotion, replayToken]);

  const phaseLabel =
    phase === 'typing-hello-welcome'
      ? 'Greeting'
      : phase === 'pausing-before-erase' || phase === 'erasing-prefix'
        ? 'Refining greeting'
        : phase === 'typing-weather'
          ? 'Writing live weather'
          : 'Live summary';

  return (
    <section
      aria-label="Welcome weather announcement"
      className="bg-white border border-slate-200 rounded-xl px-6 py-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Station Dispatch</span>
          <span aria-hidden="true">·</span>
          <span>{region.capital}, {region.name}</span>
          <span aria-hidden="true">·</span>
          <span>{phaseLabel}</span>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400">
          {region.latitude.toFixed(2)}°N, {region.longitude.toFixed(2)}°E
        </span>
      </div>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="min-h-[3.25rem] flex items-center"
      >
        <p className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 leading-snug text-balance">
          <span>{displayedText}</span>
          <span
            aria-hidden="true"
            className={`inline-block w-[2.5px] h-[1.15em] ml-1 align-middle bg-sky-600 ${
              reducedMotion ? 'opacity-100' : 'animate-cursor-blink'
            }`}
          />
        </p>
      </div>
    </section>
  );
}
