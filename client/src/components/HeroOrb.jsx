/**
 * HeroOrb — decorative CSS-only atmospheric background for the hero section.
 * Uses restrained brand blue/teal glows and no heavy shadows.
 * Animations are disabled by the global prefers-reduced-motion rules in index.css.
 */
export default function HeroOrb() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Brand blue orb */}
      <div
        className="absolute rounded-full opacity-[0.06]"
        style={{
          width: "700px", height: "700px",
          background: "radial-gradient(circle, var(--accent-primary) 0%, transparent 68%)",
          top: "-250px", left: "50%", transform: "translateX(-50%)",
          animation: "orbFloat 10s ease-in-out infinite",
        }}
      />
      {/* Teal topology orb */}
      <div
        className="absolute rounded-full opacity-[0.05]"
        style={{
          width: "450px", height: "450px",
          background: "radial-gradient(circle, var(--accent-struct) 0%, transparent 68%)",
          bottom: "-120px", right: "-80px",
          animation: "orbFloat 12s ease-in-out infinite reverse",
        }}
      />
      {/* Neutral slate orb */}
      <div
        className="absolute rounded-full opacity-[0.04]"
        style={{
          width: "350px", height: "350px",
          background: "radial-gradient(circle, var(--text-muted) 0%, transparent 68%)",
          bottom: "80px", left: "-60px",
          animation: "orbFloat 14s ease-in-out infinite 3s",
        }}
      />
      {/* Floating particles */}
      <div className="absolute inset-0" style={{ opacity: 0.2 }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${1 + (i % 3) * 0.5}px`,
              height: `${1 + (i % 3) * 0.5}px`,
              background: i % 3 === 0
                ? "var(--accent-primary)"
                : i % 3 === 1
                  ? "var(--accent-struct)"
                  : "var(--text-muted)",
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
