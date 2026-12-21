"use client";

import { useMemo } from "react";

type Theme = "default" | "christmas" | "halloween" | "valentines" | "easter" | "summer";

const themeItems: Record<Exclude<Theme, "default">, string[]> = {
  christmas: ["❄", "❅", "❆", "✧"],
  halloween: ["🦇", "✦", "🦇", "✧"],
  valentines: ["♥", "♡", "♥", "♡"],
  easter: ["🐰", "🥚", "🌷", "✿"],
  summer: ["✦", "☀", "✧", "✦"],
};

export default function StoreThemeEffects({ theme }: { theme: string }) {
  const activeTheme = (["default", "christmas", "halloween", "valentines", "easter", "summer"].includes(theme)
    ? theme
    : "default") as Theme;
  const particles = useMemo(() => Array.from({ length: 30 }, (_, index) => ({
    left: (index * 37 + 11) % 100,
    delay: -((index * 1.7) % 18),
    duration: 10 + ((index * 13) % 12),
    size: 12 + ((index * 7) % 15),
    symbol: activeTheme === "default" ? "" : themeItems[activeTheme as Exclude<Theme, "default">][index % 4],
  })), [activeTheme]);

  if (activeTheme === "default") return null;

  return (
    <div className={`seasonal-effects seasonal-${activeTheme}`} aria-hidden="true">
      {particles.map((particle, index) => (
        <span
          className="seasonal-particle"
          key={index}
          style={{
            left: `${particle.left}%`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
            fontSize: `${particle.size}px`,
          }}
        >
          {particle.symbol}
        </span>
      ))}
      {activeTheme === "christmas" && <div className="seasonal-santa">🦌　🎅🛷</div>}
      {activeTheme === "halloween" && <div className="seasonal-banner">🎃　HAPPY HALLOWEEN　👻</div>}
      {activeTheme === "valentines" && <div className="seasonal-banner">♥　MADE WITH LOVE　♥</div>}
      {activeTheme === "easter" && <div className="seasonal-banner">🐣　HAPPY EASTER　🌷</div>}
      {activeTheme === "summer" && <div className="seasonal-sun">☀</div>}
    </div>
  );
}
