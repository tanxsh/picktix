interface MeterProps {
  label: string;
  value: number;
  max: number;
  className?: string;
}

export default function Meter({ label, value, max, className = "" }: MeterProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={className}>
      <div
        className="h-1 w-full overflow-hidden rounded-sm bg-surface-3"
        role="img"
        aria-label={`${label}: ${value} of ${max}`}
      >
        <div
          className="h-full bg-accent transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="tracked-label mt-1.5">
        {label} · {value}/{max}
      </p>
    </div>
  );
}
