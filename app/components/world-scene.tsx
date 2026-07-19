"use client";

import Image from "next/image";
import { CSSProperties, memo, useEffect, useMemo, useState } from "react";
import type { WeatherKind, WorldScene } from "../page";

type ParticleStyle = CSSProperties & Record<`--${string}`, string>;

const WeatherParticles = memo(function WeatherParticles({ weatherKind, weatherSize, weatherDensity, weatherSpeed, lowPerformance }: {
  weatherKind: WeatherKind;
  weatherSize: number;
  weatherDensity: number;
  weatherSpeed: number;
  lowPerformance: boolean;
}) {
  const particles = useMemo(() => {
    const count = weatherKind === "off" ? 0 : Math.min(weatherDensity, lowPerformance ? 12 : 80);
    return Array.from({ length: count }, (_, index) => {
      const duration = (11 - weatherSpeed) * (weatherKind === "rain" ? 0.42 : 1.18) * (0.82 + (index % 7) * 0.045);
      return {
        id: index,
        style: {
          "--particle-left": `${(index * 37 + 11) % 101}%`,
          "--particle-size": `${weatherSize * (0.72 + (index % 5) * 0.11)}px`,
          "--particle-rain-width": `${Math.max(1, weatherSize * .18)}px`,
          "--particle-rain-length": `${weatherSize * 5.5}px`,
          "--particle-delay": `${-((index * 0.67) % Math.max(duration, 1))}s`,
          "--particle-duration": `${Math.max(weatherKind === "rain" ? .55 : 2.2, duration)}s`,
          "--particle-drift": `${((index * 29) % 82) - 41}px`,
          "--particle-opacity": `${0.38 + (index % 6) * 0.075}`,
        } as ParticleStyle,
      };
    });
  }, [weatherKind, weatherSize, weatherDensity, weatherSpeed, lowPerformance]);

  return (
    <div className={`weather-layer ${weatherKind}`} aria-hidden="true">
      {particles.map((particle) => <i key={particle.id} style={particle.style} />)}
    </div>
  );
});

function WorldSceneBackdrop({ scene, sceneImage, sceneAlt, sceneLabel, worldTime, weatherKind, weatherSize, weatherDensity, weatherSpeed, lowPerformance, onBackdropReady }: {
  scene: WorldScene;
  sceneImage: string | null;
  sceneAlt: string;
  sceneLabel: string;
  worldTime: "day" | "night";
  weatherKind: WeatherKind;
  weatherSize: number;
  weatherDensity: number;
  weatherSpeed: number;
  lowPerformance: boolean;
  onBackdropReady: () => void;
}) {
  // Only the active time-of-day backdrop is eagerly loaded; the other one is
  // deferred until the browser has been idle for a moment (or becomes active).
  const [preloadIdle, setPreloadIdle] = useState(false);
  useEffect(() => {
    if (scene !== "grounds" || preloadIdle) return;
    const timer = window.setTimeout(() => setPreloadIdle(true), 1600);
    return () => window.clearTimeout(timer);
  }, [scene, preloadIdle]);

  const showDay = scene === "grounds" && (worldTime === "day" || preloadIdle);
  const showNight = scene === "grounds" && (worldTime === "night" || preloadIdle);

  return (
    <div className="world-scene" aria-label={`${sceneLabel}场景`}>
      <div
        className="world-backdrop poster-layer"
        aria-hidden="true"
        style={sceneImage ? { backgroundImage: `linear-gradient(rgba(8,14,18,.1),rgba(8,14,18,.1)),url('${sceneImage}')` } : undefined}
      />
      {scene === "grounds" ? (
        <>
          {showDay && (
            <Image
              className="world-backdrop day-backdrop"
              src="/assets/themes/magic-academy/images/castle-day.avif"
              alt="湖畔英伦魔法学院与晴空远山"
              fill
              priority={worldTime === "day"}
              unoptimized
              sizes="100vw"
              onLoad={worldTime === "day" ? onBackdropReady : undefined}
              onError={worldTime === "day" ? onBackdropReady : undefined}
            />
          )}
          {showNight && (
            <Image
              className="world-backdrop night-backdrop"
              src="/assets/themes/magic-academy/images/castle-night.avif"
              alt="有飞行学员、灯船和魔法光迹的湖畔学院夜景"
              fill
              priority={worldTime === "night"}
              unoptimized
              sizes="100vw"
              onLoad={worldTime === "night" ? onBackdropReady : undefined}
              onError={worldTime === "night" ? onBackdropReady : undefined}
            />
          )}
        </>
      ) : sceneImage ? (
        <Image
          key={scene}
          className="world-backdrop interior-backdrop"
          src={sceneImage}
          alt={sceneAlt}
          fill
          unoptimized
          sizes="100vw"
        />
      ) : null}
      <div className="sky-grade" aria-hidden="true" />
      <div className="moon-orb" aria-hidden="true" />
      <div className="cloud-bank cloud-bank-far" aria-hidden="true" />
      <div className="cloud-bank cloud-bank-near" aria-hidden="true" />
      <div className="castle-window-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
      <div className="lake-haze" aria-hidden="true" />
      <div className="star-field" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} />)}</div>
      <WeatherParticles weatherKind={weatherKind} weatherSize={weatherSize} weatherDensity={weatherDensity} weatherSpeed={weatherSpeed} lowPerformance={lowPerformance} />
      <div className="foreground-trees foreground-left" aria-hidden="true" />
      <div className="foreground-trees foreground-right" aria-hidden="true" />
      <div className="stone-balustrade" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    </div>
  );
}

export const WorldSceneView = memo(WorldSceneBackdrop);
