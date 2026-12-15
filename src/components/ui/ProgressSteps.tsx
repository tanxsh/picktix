interface ProgressStepsProps {
  steps: string[];
  current: number;
  className?: string;
}

export default function ProgressSteps({ steps, current, className = "" }: ProgressStepsProps) {
  return (
    <ol className={`flex items-center gap-2 ${className}`}>
      {steps.map((step, index) => {
        const state = index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li key={step} className="flex items-center gap-2">
            {index > 0 ? (
              <span
                aria-hidden="true"
                className={`h-px w-6 ${state === "todo" ? "bg-edge" : "bg-edge-strong"}`}
              />
            ) : null}
            <span
              aria-current={state === "current" ? "step" : undefined}
              className={`text-[11px] font-medium uppercase tracking-[0.16em] ${
                state === "current"
                  ? "text-accent"
                  : state === "done"
                    ? "text-foreground"
                    : "text-muted/60"
              }`}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
