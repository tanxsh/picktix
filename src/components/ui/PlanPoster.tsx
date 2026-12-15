import type { SeatingPlanId } from "@/lib/seatingPlans";

interface PlanPosterProps {
  plan: SeatingPlanId;
  className?: string;
}

const INK = "rgba(242, 239, 232, 0.28)";
const INK_FAINT = "rgba(242, 239, 232, 0.14)";
const GOLD = "#d9b66a";

function TheatrePoster() {
  return (
    <>
      {[26, 44, 62, 80, 98].map((y, row) => (
        <g key={y}>
          {Array.from({ length: 7 }, (_, i) => (
            <circle
              key={i}
              cx={22 + i * 12.6}
              cy={y}
              r="2.4"
              fill={row === 2 && i === 3 ? GOLD : INK}
              opacity={row === 2 && i === 3 ? 1 : 0.9}
            />
          ))}
        </g>
      ))}
      <path d="M18 110 H102" stroke={GOLD} strokeWidth="1.6" opacity="0.85" />
      <path d="M18 114 H102" stroke={INK_FAINT} strokeWidth="1" />
    </>
  );
}

function ArenaPoster() {
  return (
    <>
      {[14, 26, 38, 50].map((r, i) => (
        <circle
          key={r}
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={i === 2 ? GOLD : INK}
          strokeWidth={i === 2 ? 1.6 : 1}
          opacity={i === 2 ? 0.9 : 0.8}
        />
      ))}
      <rect x="56" y="56" width="8" height="8" fill={GOLD} opacity="0.9" />
    </>
  );
}

function ConcertHallPoster() {
  return (
    <>
      {[18, 34, 50, 66, 82].map((r, i) => (
        <path
          key={r}
          d={`M ${60 - r} 96 A ${r} ${r} 0 0 1 ${60 + r} 96`}
          fill="none"
          stroke={i === 3 ? GOLD : INK}
          strokeWidth={i === 3 ? 1.6 : 1}
          opacity={i === 3 ? 0.9 : 0.8}
        />
      ))}
      <path d="M42 108 H78" stroke={GOLD} strokeWidth="1.6" opacity="0.85" />
    </>
  );
}

const POSTERS: Record<SeatingPlanId, () => React.JSX.Element> = {
  THEATRE: TheatrePoster,
  ARENA: ArenaPoster,
  CONCERT_HALL: ConcertHallPoster,
};

export default function PlanPoster({ plan, className = "" }: PlanPosterProps) {
  const Poster = POSTERS[plan];
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <Poster />
    </svg>
  );
}
