"use client";

import { useEffect, useState } from "react";

type MatchScoreGaugeProps = {
  score: number | null;
  analyzing: boolean;
};

const RADIUS = 60;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const FILL_DURATION_MS = 900;
const TICK_COUNT = 20;
const TICK_RADIUS = RADIUS + 9;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    query.addEventListener("change", handler);
    return () => query.removeEventListener("change", handler);
  }, []);

  return reduced;
}

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}

function polarToCartesian(angleDeg: number, radius: number) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: round(60 + radius * Math.cos(angleRad)),
    y: round(60 + radius * Math.sin(angleRad)),
  };
}

export default function MatchScoreGauge({ score, analyzing }: MatchScoreGaugeProps) {
  const reducedMotion = useReducedMotion();
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (score === null) {
      setDisplayed(0);
      return;
    }

    if (reducedMotion) {
      setDisplayed(score);
      return;
    }

    let frame: number;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / FILL_DURATION_MS, 1);
      setDisplayed(Math.round(progress * score));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score, reducedMotion]);

  const pct = score === null ? 0 : displayed;
  const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
  const ticks = Array.from({ length: TICK_COUNT }, (_, i) => {
    const angle = (360 / TICK_COUNT) * i;
    const isMajor = i % (TICK_COUNT / 4) === 0;
    const inner = polarToCartesian(angle, TICK_RADIUS - (isMajor ? 5 : 2.5));
    const outer = polarToCartesian(angle, TICK_RADIUS);
    return { ...inner, x2: outer.x, y2: outer.y, isMajor, key: i };
  });

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative h-36 w-36">
        <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90">
          {ticks.map((t) => (
            <line
              key={t.key}
              x1={t.x}
              y1={t.y}
              x2={t.x2}
              y2={t.y2}
              strokeWidth={t.isMajor ? 1.5 : 0.75}
              className={t.isMajor ? "stroke-slate/50" : "stroke-slate/25"}
            />
          ))}
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-ink/10"
          />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={score === null ? CIRCUMFERENCE : offset}
            className={`text-brass transition-[stroke-dashoffset] duration-[900ms] ease-out motion-reduce:transition-none ${
              analyzing ? "animate-pulse motion-reduce:animate-none" : ""
            }`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-4xl tabular-nums text-ink">
            {score === null ? (analyzing ? "···" : "—") : displayed}
          </span>
          {score !== null && <span className="font-mono text-[10px] text-slate">/ 100</span>}
        </div>
      </div>
      <span className="font-mono text-xs uppercase tracking-widest2 text-slate">
        match score
      </span>
    </div>
  );
}
