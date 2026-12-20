import { useMemo, useState, useEffect } from "react";
import { useI18n } from "../useI18n";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

/**
 * RepoPersonality — Generates a rich "personality card" for a GitHub repository
 * based on its metadata. Pure client-side computation from GitHub metadata.
 */

const ARCHETYPES = [
  {
    key: "pioneer",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l3.5 3.5L12 9l-3.5-3.5L12 2z"></path>
        <path d="M12 9v13"></path>
        <path d="M12 22l-4-4"></path>
        <path d="M12 22l4-4"></path>
      </svg>
    ),
    color: "#efb27f",
    gradient: "from-primary/20 to-accent/10",
  },
  {
    key: "guardian",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
      </svg>
    ),
    color: "#7edb95",
    gradient: "from-accent-green/20 to-primary/10",
  },
  {
    key: "architect",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="3" y1="9" x2="21" y2="9"></line>
        <line x1="9" y1="21" x2="9" y2="9"></line>
      </svg>
    ),
    color: "#66d6c4",
    gradient: "from-primary-light/20 to-accent/10",
  },
  {
    key: "sprinter",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
      </svg>
    ),
    color: "#ffbf5f",
    gradient: "from-warning/20 to-primary/10",
  },
  {
    key: "scholar",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
      </svg>
    ),
    color: "#98a5b3",
    gradient: "from-accent/20 to-accent-green/10",
  },
  {
    key: "community",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </svg>
    ),
    color: "#e8a7c4",
    gradient: "from-[#e8a7c4]/20 to-primary/10",
  },
];

const TRAIT_KEYS = [
  "polyglot", "monolith", "social", "solo", "ancient", "fresh",
  "documented", "mysterious", "popular", "niche", "active", "dormant",
  "licensed", "forkable",
];

const TRAIT_ICONS = {
  polyglot: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
  ),
  monolith: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
      <line x1="9" y1="22" x2="9" y2="2"></line>
      <line x1="15" y1="22" x2="15" y2="2"></line>
    </svg>
  ),
  social: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
      <circle cx="9" cy="7" r="4"></circle>
    </svg>
  ),
  solo: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
      <circle cx="12" cy="7" r="4"></circle>
    </svg>
  ),
  ancient: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  ),
  fresh: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    </svg>
  ),
  documented: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
      <polyline points="14 2 14 8 20 8"></polyline>
      <line x1="16" y1="13" x2="8" y2="13"></line>
      <line x1="16" y1="17" x2="8" y2="17"></line>
      <polyline points="10 9 9 9 8 9"></polyline>
    </svg>
  ),
  mysterious: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
      <line x1="12" y1="17" x2="12.01" y2="17"></line>
    </svg>
  ),
  popular: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>
  ),
  niche: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  ),
  active: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
    </svg>
  ),
  dormant: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20a10 10 0 1 0 20 0H2z"></path>
    </svg>
  ),
  licensed: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <line x1="3" y1="9" x2="21" y2="9"></line>
      <line x1="9" y1="21" x2="9" y2="9"></line>
    </svg>
  ),
  forkable: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3v12"></path>
      <circle cx="18" cy="6" r="3"></circle>
      <circle cx="6" cy="18" r="3"></circle>
      <path d="M18 9a9 9 0 0 1-9 9"></path>
    </svg>
  ),
};

// Personality dimensions for radar
const DIMENSION_KEYS = ["innovation", "stability", "community", "documentation", "activity"];
const DIMENSION_ICONS = { 
  innovation: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
    </svg>
  ), 
  stability: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <path d="M3 9h18"></path>
      <path d="M9 21V9"></path>
    </svg>
  ), 
  community: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
      <circle cx="9" cy="7" r="4"></circle>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
    </svg>
  ), 
  documentation: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
    </svg>
  ), 
  activity: (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  )
};

function computePersonality(repoData) {
  if (!repoData) return null;

  const stars = repoData.stargazers_count || 0;
  const forks = repoData.forks_count || 0;
  const issues = repoData.open_issues_count || 0;
  const watchers = repoData.subscribers_count || 0;
  const hasLicense = !!repoData.license;
  const hasDescription = !!repoData.description;
  const hasHomepage = !!repoData.homepage;
  const hasWiki = repoData.has_wiki;
  const topicCount = repoData.topics?.length || 0;
  const archived = repoData.archived;
  const size = repoData.size || 0;

  const daysSinceCreated = repoData.created_at
    ? (Date.now() - new Date(repoData.created_at).getTime()) / (1000 * 60 * 60 * 24)
    : 0;
  const daysSincePush = repoData.pushed_at
    ? (Date.now() - new Date(repoData.pushed_at).getTime()) / (1000 * 60 * 60 * 24)
    : 999;

  // Compute traits
  const traits = [];

  if (daysSinceCreated > 1095) traits.push("ancient");
  else if (daysSinceCreated < 90) traits.push("fresh");

  if (daysSincePush < 14 && !archived) traits.push("active");
  else if (daysSincePush > 180 || archived) traits.push("dormant");

  if (stars > 100) traits.push("popular");
  else if (stars < 10 && forks < 5) traits.push("niche");

  if (forks > 50 || issues > 20 || watchers > 50) traits.push("social");
  else if (forks < 3 && watchers < 5) traits.push("solo");

  if (hasDescription && hasLicense && (hasHomepage || topicCount > 2)) traits.push("documented");
  else if (!hasDescription && !hasLicense) traits.push("mysterious");

  if (hasLicense) traits.push("licensed");
  if (forks > 20) traits.push("forkable");

  // Archetype scoring
  const scores = {
    pioneer: 0, guardian: 0, architect: 0,
    sprinter: 0, scholar: 0, community: 0,
  };

  if (traits.includes("fresh")) scores.pioneer += 3;
  if (traits.includes("active")) scores.pioneer += 2;
  if (size < 5000) scores.pioneer += 1;

  if (traits.includes("licensed")) scores.guardian += 2;
  if (traits.includes("documented")) scores.guardian += 3;
  if (hasWiki) scores.guardian += 2;

  if (size > 50000) scores.architect += 3;
  if (topicCount > 5) scores.architect += 2;
  if (traits.includes("ancient")) scores.architect += 2;

  if (traits.includes("active") && daysSincePush < 3) scores.sprinter += 3;
  if (traits.includes("fresh")) scores.sprinter += 2;
  if (!traits.includes("documented")) scores.sprinter += 1;

  if (traits.includes("documented")) scores.scholar += 3;
  if (hasWiki) scores.scholar += 3;
  if (hasHomepage) scores.scholar += 2;

  if (traits.includes("social")) scores.community += 3;
  if (traits.includes("popular")) scores.community += 3;
  if (traits.includes("forkable")) scores.community += 2;
  if (issues > 10) scores.community += 1;

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const topArchetype = sorted[0][0];
  const archetype = ARCHETYPES.find((a) => a.key === topArchetype) || ARCHETYPES[0];

  const topScore = sorted[0][1];
  const totalScore = sorted.reduce((s, [, v]) => s + v, 0) || 1;
  const confidence = Math.min(100, Math.round((topScore / totalScore) * 100 + 20));

  // Compute radar dimensions (0-100)
  const dimensions = {
    innovation: Math.min(100, Math.round(
      (traits.includes("fresh") ? 30 : 0) +
      (traits.includes("active") ? 25 : 0) +
      (size < 10000 ? 15 : 5) +
      (topicCount > 0 ? 15 : 0) +
      Math.min(15, stars * 0.5)
    )),
    stability: Math.min(100, Math.round(
      (traits.includes("licensed") ? 25 : 0) +
      (traits.includes("documented") ? 25 : 0) +
      (hasWiki ? 15 : 0) +
      (daysSinceCreated > 365 ? 20 : Math.round(daysSinceCreated / 365 * 20)) +
      (traits.includes("ancient") ? 15 : 0)
    )),
    community: Math.min(100, Math.round(
      Math.min(30, stars * 0.3) +
      Math.min(25, forks * 1) +
      Math.min(20, issues * 0.5) +
      (topicCount > 2 ? 15 : topicCount * 5) +
      (traits.includes("social") ? 10 : 0)
    )),
    documentation: Math.min(100, Math.round(
      (hasDescription ? 20 : 0) +
      (hasLicense ? 20 : 0) +
      (hasHomepage ? 20 : 0) +
      (hasWiki ? 20 : 0) +
      Math.min(20, topicCount * 5)
    )),
    activity: Math.min(100, Math.round(
      (daysSincePush < 7 ? 40 : daysSincePush < 30 ? 25 : daysSincePush < 90 ? 10 : 0) +
      (!archived ? 20 : 0) +
      (traits.includes("active") ? 25 : 0) +
      Math.min(15, issues * 0.3)
    )),
  };

  // Compute "stats summary" data
  const ageMonths = Math.round(daysSinceCreated / 30);

  const sizeLabel = size > 100000
    ? `${(size / 1000).toFixed(0)}MB`
    : size > 1000
    ? `${(size / 1000).toFixed(1)}MB`
    : `${size}KB`;

  return { archetype, traits: traits.slice(0, 6), confidence, scores, dimensions, ageMonths, sizeLabel, daysSincePush };
}

function AnimatedRing({ progress, color, size = 64 }) {
  const r = (size - 8) / 2;
  const circumference = 2 * Math.PI * r;
  const dashLen = circumference * (progress / 100);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={4} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color}
        strokeWidth={4} strokeDasharray={`${dashLen} ${circumference - dashLen}`}
        strokeLinecap="round" className="transition-all duration-1000 ease-out"
      />
    </svg>
  );
}

// Mini radar chart for personality dimensions
function PersonalityRadar({ dimensions, animProgress, color }) {
  const { t } = useI18n();
  const size = 160;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 60;
  const dimKeys = DIMENSION_KEYS;

  // Compute polygon points
  const points = dimKeys.map((key, i) => {
    const angle = (2 * Math.PI * i) / dimKeys.length - Math.PI / 2;
    const val = (dimensions[key] / 100) * maxR * animProgress;
    return { x: cx + val * Math.cos(angle), y: cy + val * Math.sin(angle) };
  });

  const polygonPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") + " Z";
  
  // Grid rings
  const rings = [0.25, 0.5, 0.75, 1];
  const radarLabel = `${t("personality.radarAria")}: ${dimKeys
    .map((key) => `${t(`dim.${key}`)} ${Math.round(dimensions[key])}%`)
    .join(", ")}`;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={radarLabel}>
      {/* Grid rings */}
      {rings.map((r) => (
        <polygon
          key={r}
          points={dimKeys.map((_, i) => {
            const angle = (2 * Math.PI * i) / dimKeys.length - Math.PI / 2;
            return `${cx + maxR * r * Math.cos(angle)},${cy + maxR * r * Math.sin(angle)}`;
          }).join(" ")}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={0.5}
        />
      ))}

      {/* Axis lines */}
      {dimKeys.map((_, i) => {
        const angle = (2 * Math.PI * i) / dimKeys.length - Math.PI / 2;
        return (
          <line
            key={i}
            x1={cx} y1={cy}
            x2={cx + maxR * Math.cos(angle)}
            y2={cy + maxR * Math.sin(angle)}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={0.5}
          />
        );
      })}

      {/* Filled area */}
      <path
        d={polygonPath}
        fill={`${color}18`}
        stroke={color}
        strokeWidth={1.5}
        className="transition-all duration-1000 ease-out"
      />

      {/* Data points */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.x} cy={p.y} r={3}
          fill={color}
          stroke="#090c11"
          strokeWidth={1.5}
          className="transition-all duration-1000 ease-out"
        />
      ))}

      {/* Labels */}
      {dimKeys.map((key, i) => {
        const angle = (2 * Math.PI * i) / dimKeys.length - Math.PI / 2;
        const lx = cx + (maxR + 22) * Math.cos(angle);
        const ly = cy + (maxR + 22) * Math.sin(angle);
        return (
          <text
            key={key}
            x={lx} y={ly}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#98a5b3"
            fontSize={8}
            fontWeight="600"
            fontFamily="system-ui, sans-serif"
            className="uppercase tracking-tighter"
          >
            {t(`dim.${key}`).slice(0, 3).toUpperCase()}
          </text>
        );
      })}
    </svg>
  );
}

export default function RepoPersonality({ visible, repoData }) {
  const { t } = useI18n();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [animProgress, setAnimProgress] = useState(prefersReducedMotion ? 1 : 0);

  const personality = useMemo(() => computePersonality(repoData), [repoData]);

  useEffect(() => {
    if (!personality || !visible) return undefined;
    if (prefersReducedMotion) return undefined;

    let frame;
    let start = null;
    const duration = 1200;
    const animate = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimProgress(eased);
      if (p < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [personality, visible, prefersReducedMotion]);

  if (!visible || !personality) return null;

  const progress = prefersReducedMotion ? 1 : animProgress;
  const { archetype, traits, confidence, dimensions, ageMonths, sizeLabel, daysSincePush } = personality;
  const ageLabel = ageMonths >= 12
    ? `${Math.round(ageMonths / 12)} ${ageMonths >= 24 ? t("age.years") : t("age.year")}`
    : `${ageMonths} ${ageMonths === 1 ? t("age.month") : t("age.months")}`;
  const pushLabel = daysSincePush < 1 ? t("personality.today") : daysSincePush < 7 ? `${Math.round(daysSincePush)}${t("personality.dAgo")}` : daysSincePush < 30 ? `${Math.round(daysSincePush / 7)}${t("personality.wAgo")}` : `${Math.round(daysSincePush / 30)}${t("personality.mAgo")}`;

  return (
    <div className="animate-fade-in max-w-3xl mx-auto mb-8">
      <div className={`rounded-2xl border border-white/10 bg-gradient-to-br ${archetype.gradient} bg-surface-card/80 overflow-hidden`}>
        <div className="p-6">
          {/* Title row */}
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-primary-light" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-text">{t("personality.title")}</h3>
              <p className="text-[10px] text-text-muted">{t("personality.subtitle")}</p>
            </div>
          </div>

          {/* Main content: Two columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* LEFT: Archetype card + traits */}
            <div className="space-y-4">
              {/* Archetype badge */}
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <AnimatedRing progress={confidence * progress} color={archetype.color} size={80} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div style={{ color: archetype.color, filter: `drop-shadow(0 0 12px ${archetype.color}60)` }} aria-hidden="true">
                      {archetype.icon}
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-lg font-extrabold text-text">{t(`archetype.${archetype.key}.label`)}</h4>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0"
                      style={{
                        borderColor: `${archetype.color}40`,
                        backgroundColor: `${archetype.color}15`,
                        color: archetype.color,
                      }}
                    >
                      {Math.round(confidence * progress)}% {t("personality.matchLabel")}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mt-1 leading-relaxed">{t(`archetype.${archetype.key}.desc`)}</p>
                </div>
              </div>

              {/* Insight box */}
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-3">
                <div className="flex items-start gap-2">
                  <svg className="w-3.5 h-3.5 mt-0.5 text-primary-light/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  <p className="text-[11px] text-text-muted leading-relaxed italic">{t(`archetype.${archetype.key}.insight`)}</p>
                </div>
              </div>

              {/* Quick stats row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2 text-center">
                  <div className="text-[10px] text-text-muted">{t("personality.age")}</div>
                  <div className="text-sm font-bold text-text mt-0.5">{ageLabel}</div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2 text-center">
                  <div className="text-[10px] text-text-muted">{t("personality.size")}</div>
                  <div className="text-sm font-bold text-text mt-0.5">{sizeLabel}</div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2 text-center">
                  <div className="text-[10px] text-text-muted">{t("personality.lastPush")}</div>
                  <div className="text-sm font-bold text-text mt-0.5">{pushLabel}</div>
                </div>
              </div>

              {/* Traits */}
              {traits.length > 0 && (
                <div>
                  <h5 className="text-[10px] uppercase tracking-wider text-text-muted mb-2 font-semibold">{t("personality.traitsTitle")}</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {traits.map((traitKey) => {
                      const icon = TRAIT_ICONS[traitKey];
                      if (!icon) return null;
                      return (
                        <div
                          key={traitKey}
                          tabIndex={0}
                          aria-label={`${t(`trait.${traitKey}`)}: ${t(`trait.${traitKey}.desc`)}`}
                          className="group relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-text-muted hover:text-text hover:border-white/20 transition-all cursor-default"
                        >
                          <span aria-hidden="true">{icon}</span>
                          <span className="font-medium">{t(`trait.${traitKey}`)}</span>
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-lg bg-surface/95 border border-white/10 text-[10px] text-text-muted opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity pointer-events-none shadow-xl z-10 w-max max-w-[220px] whitespace-normal">
                            {t(`trait.${traitKey}.desc`)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Radar + Dimension breakdown */}
            <div className="space-y-4">
              {/* Radar chart */}
              <div className="flex justify-center">
                <PersonalityRadar dimensions={dimensions} animProgress={progress} color={archetype.color} />
              </div>

              {/* Dimension breakdown with bars */}
              <div className="space-y-2">
                <h5 className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">{t("personality.dimensionsTitle")}</h5>
                {DIMENSION_KEYS.map((dimKey) => {
                  const val = Math.round(dimensions[dimKey] * progress);
                  return (
                    <div
                      key={dimKey}
                      tabIndex={0}
                      aria-label={`${t(`dim.${dimKey}`)}: ${val}%. ${t(`dim.${dimKey}.desc`)}`}
                      className="group relative flex items-center gap-2"
                    >
                      <span className="text-[10px] font-bold w-5 text-center text-text-muted" aria-hidden="true">{t(`dim.${dimKey}`).slice(0, 3).toUpperCase()}</span>
                      <span className="text-[10px] text-text-muted w-20 truncate">{t(`dim.${dimKey}`)}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-1000 ease-out"
                          style={{
                            width: `${val}%`,
                            backgroundColor: val > 60 ? archetype.color : `${archetype.color}60`,
                          }}
                        />
                      </div>
                      <span className={`text-[10px] w-7 text-right font-mono ${val > 60 ? "text-text font-bold" : "text-text-muted"}`}>
                        {val}%
                      </span>
                      {/* Tooltip */}
                      <div className="absolute bottom-full left-0 mb-2 px-3 py-2 rounded-lg bg-surface/95 border border-white/10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity pointer-events-none shadow-xl z-20 w-52">
                        <div className="flex items-center gap-2 mb-1">
                          <span style={{ color: archetype.color }} aria-hidden="true">{DIMENSION_ICONS[dimKey]}</span>
                          <span className="text-xs font-bold text-text">{t(`dim.${dimKey}`)}</span>
                          <span className="text-[10px] font-bold" style={{ color: archetype.color }}>{val}%</span>
                        </div>
                        <p className="text-[10px] text-text-muted leading-relaxed">{t(`dim.${dimKey}.desc`)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom: Archetype comparison bars */}
          <div className="mt-5 pt-4 border-t border-white/[0.06]">
            <h5 className="text-[10px] uppercase tracking-wider text-text-muted font-semibold mb-2">{t("personality.comparisonTitle")}</h5>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
              {ARCHETYPES.map((arch) => {
                const score = personality.scores[arch.key] || 0;
                const maxScore = Math.max(...Object.values(personality.scores), 1);
                const pct = (score / maxScore) * 100;
                const isTop = arch.key === archetype.key;

                return (
                  <div
                    key={arch.key}
                    tabIndex={0}
                    aria-label={`${t(`archetype.${arch.key}.label`)}: ${t(`archetype.${arch.key}.desc`)} ${t("personality.scoreLabel")}: ${Math.round(score)} ${t("personality.pointsLabel")}`}
                    className="group relative flex items-center gap-2"
                  >
                    <span className="w-4 text-center cursor-help [&>svg]:w-4 [&>svg]:h-4" style={{ color: arch.color }} aria-hidden="true">
                      {arch.icon}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-1000 ease-out"
                        style={{
                          width: `${pct * progress}%`,
                          backgroundColor: isTop ? arch.color : `${arch.color}60`,
                        }}
                      />
                    </div>
                    <span className={`text-[10px] w-6 text-right ${isTop ? "text-text font-bold" : "text-text-muted"}`}>
                      {Math.round(score)}
                    </span>
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-0 mb-2 px-3 py-2 rounded-lg bg-surface/95 border border-white/10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity pointer-events-none shadow-xl z-20 w-48">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-4 h-4 [&>svg]:w-4 [&>svg]:h-4" style={{ color: arch.color }} aria-hidden="true">
                          {arch.icon}
                        </div>
                        <span className="text-xs font-bold text-text">{t(`archetype.${arch.key}.label`)}</span>
                        {isTop && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent-green/20 text-accent-green font-bold">{t("personality.top")}</span>}
                      </div>
                      <p className="text-[10px] text-text-muted leading-relaxed">{t(`archetype.${arch.key}.desc`)}</p>
                      <div className="mt-1.5 text-[10px] text-text-muted">
                        {t("personality.scoreLabel")}: <span className="font-bold text-text">{Math.round(score)}</span> {t("personality.pointsLabel")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
