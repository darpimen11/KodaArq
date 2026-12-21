/**
 * HeroOrb — Animated CSS-only floating gradient orbs.
 * Creates a mesmerizing warm atmospheric background for the hero section.
 * Zero dependencies, pure CSS animations with React.
 * Animations are disabled by the global prefers-reduced-motion rules in index.css.
 */
export default function HeroOrb() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Primary warm orb — the radial gradient already fades to transparent;
          avoiding a large CSS blur keeps paint cost low on mobile. */}
      <div
        className="absolute rounded-full opacity-[0.07]"
        style={{
          width: "700px", height: "700px",
          background: "radial-gradient(circle, #efb27f 0%, #a85a2a 22%, transparent 68%)",
          top: "-250px", left: "50%", transform: "translateX(-50%)",
          animation: "orbFloat 10s ease-in-out infinite",
        }}
      />
      {/* Cyan accent orb */}
      <div
        className="absolute rounded-full opacity-[0.05]"
        style={{
          width: "450px", height: "450px",
          background: "radial-gradient(circle, #66d6c4 0%, transparent 68%)",
          bottom: "-120px", right: "-80px",
          animation: "orbFloat 12s ease-in-out infinite reverse",
        }}
      />
      {/* Soft bronze orb */}
      <div
        className="absolute rounded-full opacity-[0.04]"
        style={{
          width: "350px", height: "350px",
          background: "radial-gradient(circle, #a85a2a 0%, transparent 68%)",
          bottom: "80px", left: "-60px",
          animation: "orbFloat 14s ease-in-out infinite 3s",
        }}
      />
      {/* Floating particles — warm-tinted star field */}
      <div className="absolute inset-0" style={{ opacity: 0.25 }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${1 + (i % 3) * 0.5}px`,
              height: `${1 + (i % 3) * 0.5}px`,
              background: i % 3 === 0 ? '#efb27f' : i % 3 === 1 ? '#66d6c4' : '#f2eadf',
              left: `${(i * 17 + 10) % 100}%`,
              top: `${(i * 23 + 5) % 100}%`,
              opacity: 0.08 + (i % 4) * 0.04,
              animation: `dotPulse ${3 + (i % 4)}s ease-in-out infinite ${i * 0.4}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
