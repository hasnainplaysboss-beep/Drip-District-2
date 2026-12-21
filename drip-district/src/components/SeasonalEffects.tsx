"use client";

type Theme = "christmas" | "eid-fitr" | "eid-adha" | "ramadan" | "diwali" | "halloween" | "valentines" | "easter" | "new-year" | "bonfire" | "summer" | "holi" | "lunar-new-year" | "black-friday";
const effects: Record<Theme, { symbols: string[]; count: number }> = {
  christmas: { symbols: ["❄", "❅", "❆"], count: 34 },
  "eid-fitr": { symbols: ["☾", "✦", "✨"], count: 18 },
  "eid-adha": { symbols: ["☾", "✧", "✨"], count: 18 },
  ramadan: { symbols: ["☾", "🪔", "✦"], count: 18 },
  diwali: { symbols: ["✦", "✨", "🪔"], count: 26 },
  halloween: { symbols: ["🦇", "✦", "🕸"], count: 18 },
  valentines: { symbols: ["♥", "♡", "💗"], count: 20 },
  easter: { symbols: ["🌸", "🐣", "✿"], count: 18 },
  "new-year": { symbols: ["✦", "✧", "✨"], count: 28 },
  bonfire: { symbols: ["✦", "✧", "🔥"], count: 22 },
  summer: { symbols: ["☀", "✦", "🌼"], count: 14 },
  holi: { symbols: ["●", "✦", "✿"], count: 24 },
  "lunar-new-year": { symbols: ["🏮", "✦", "✨"], count: 18 },
  "black-friday": { symbols: ["✦", "◆", "★"], count: 16 },
};

export default function SeasonalEffects({ theme }: { theme: string }) {
  const config = effects[theme as Theme];
  if (!config) return null;
  const particles = Array.from({ length: config.count }, (_, index) => ({
    id: index, left: (index * 37 + 11) % 100, delay: -((index * 1.73) % 18),
    duration: 10 + ((index * 7) % 13), size: 12 + ((index * 11) % 15),
    symbol: config.symbols[index % config.symbols.length],
  }));
  return (
    <div className={`seasonal-effects seasonal-${theme}`} aria-hidden="true">
      <div className="seasonal-particles">
        {particles.map((particle) => <span key={particle.id} style={{ left: `${particle.left}%`, animationDelay: `${particle.delay}s`, animationDuration: `${particle.duration}s`, fontSize: `${particle.size}px` }}>{particle.symbol}</span>)}
      </div>
      {theme === "christmas" && <div className="seasonal-santa">🎅 🛷</div>}
      {(theme === "eid-fitr" || theme === "eid-adha" || theme === "ramadan") && <div className="seasonal-moon">☾</div>}
      {theme === "diwali" && <div className="seasonal-diya">🪔　🪔　🪔</div>}
      <style jsx global>{`
        .seasonal-effects{position:fixed;inset:0;z-index:30;pointer-events:none;overflow:hidden}
        .seasonal-particles{position:absolute;inset:0}
        .seasonal-particles span{position:absolute;top:-8vh;opacity:.78;animation:seasonal-fall linear infinite;will-change:transform}
        @keyframes seasonal-fall{0%{transform:translate3d(0,-8vh,0) rotate(0deg);opacity:0}10%{opacity:.85}90%{opacity:.8}100%{transform:translate3d(5vw,110vh,0) rotate(300deg);opacity:0}}
        .seasonal-christmas .seasonal-particles span{color:#fff;text-shadow:0 0 8px rgba(255,255,255,.8)}
        .seasonal-santa{position:absolute;top:13%;left:-190px;font-size:clamp(27px,4vw,46px);white-space:nowrap;filter:drop-shadow(0 4px 8px #0008);animation:santa-glide 24s linear infinite}
        @keyframes santa-glide{0%{transform:translateX(-10vw) translateY(0)}45%{transform:translateX(65vw) translateY(-24px)}100%{transform:translateX(125vw) translateY(10px)}}
        .seasonal-eid-fitr .seasonal-particles span,.seasonal-eid-adha .seasonal-particles span,.seasonal-ramadan .seasonal-particles span{color:#f4d77b;text-shadow:0 0 12px #f5c95b}
        .seasonal-moon{position:absolute;top:14%;right:8%;font-size:clamp(54px,8vw,100px);color:#f6d77b;text-shadow:0 0 25px #d5a93e;opacity:.85}
        .seasonal-diya{position:absolute;bottom:8%;left:50%;transform:translateX(-50%);font-size:clamp(20px,3vw,34px);filter:drop-shadow(0 0 13px #ff9b32);white-space:nowrap}
        .seasonal-diwali .seasonal-particles span{color:#ffd36b;text-shadow:0 0 12px #ff8b27}
        .seasonal-halloween .seasonal-particles span{filter:drop-shadow(0 0 6px #9b5cff)}
        .seasonal-valentines .seasonal-particles span{color:#ff8ba8;text-shadow:0 0 10px #ff4778}
        .seasonal-easter .seasonal-particles span{color:#ffd5e4}
        .seasonal-new-year .seasonal-particles span,.seasonal-black-friday .seasonal-particles span{color:#f8d77a;text-shadow:0 0 12px #d6a63a}
        .seasonal-bonfire .seasonal-particles span{color:#ff9b42;text-shadow:0 0 12px #ff4b1f}
        .seasonal-summer .seasonal-particles span{color:#ffe48a;text-shadow:0 0 10px #ffc928}
        .seasonal-holi .seasonal-particles span{color:#ff8ec7;text-shadow:0 0 10px #8c5cff}
        .seasonal-lunar-new-year .seasonal-particles span{color:#ffcf75;text-shadow:0 0 12px #e33}
        @media(prefers-reduced-motion:reduce){.seasonal-particles span,.seasonal-santa{animation:none!important}.seasonal-particles span{opacity:.5;top:12%}}
      `}</style>
    </div>
  );
}
