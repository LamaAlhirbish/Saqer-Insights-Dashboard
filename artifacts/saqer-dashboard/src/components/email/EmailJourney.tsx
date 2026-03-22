import { useState } from "react";
import { JourneyStep } from "@/lib/mock-data";
import { CheckCircle2, Clock, Loader2, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";

interface EmailJourneyProps {
  steps: JourneyStep[];
}

const statusConfig: Record<
  string,
  { icon: React.ElementType; color: string; bgColor: string; borderColor: string }
> = {
  Completed: {
    icon: CheckCircle2,
    color: "text-brand-green",
    bgColor: "bg-brand-green/10",
    borderColor: "border-brand-green/30",
  },
  "In Progress": {
    icon: Loader2,
    color: "text-brand-blue",
    bgColor: "bg-brand-blue/10",
    borderColor: "border-brand-blue/30",
  },
  Pending: {
    icon: Clock,
    color: "text-muted-foreground",
    bgColor: "bg-muted/50",
    borderColor: "border-border",
  },
  Delayed: {
    icon: AlertTriangle,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    borderColor: "border-destructive/30",
  },
};

const PAGE_SIZE = 10;

export function EmailJourney({ steps }: EmailJourneyProps) {
  const [expanded, setExpanded] = useState(false);

  const maxTotalTime = Math.max(
    ...steps.map((s) => s.durationHours + s.pendingHours)
  );

  const showPagination = steps.length > PAGE_SIZE;
  const visibleSteps = showPagination && !expanded ? steps.slice(0, PAGE_SIZE) : steps;

  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Email Journey</h3>
        <span className="text-xs text-muted-foreground">{steps.length} step{steps.length !== 1 ? "s" : ""}</span>
      </div>

      <div className="space-y-0 max-h-[600px] overflow-y-auto pr-1">
        {visibleSteps.map((step, i) => {
          const config = statusConfig[step.status] || statusConfig.Pending;
          const Icon = config.icon;
          const isBottleneck =
            step.durationHours + step.pendingHours === maxTotalTime && maxTotalTime > 0;
          const isLast = i === visibleSteps.length - 1 && (expanded || !showPagination);

          return (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 shrink-0 ${config.bgColor} ${config.borderColor} ${
                    isBottleneck ? "ring-2 ring-destructive/50" : ""
                  }`}
                >
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                {!isLast && (
                  <div className="w-0.5 flex-1 bg-border min-h-[24px]" />
                )}
              </div>
              <div className="pb-4 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-primary">{step.team}</span>
                  <span className="text-xs text-muted-foreground">Step {i + 1}</span>
                </div>
                <p className="text-sm text-foreground mt-0.5">{step.action}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${config.bgColor} ${config.color}`}>
                    {step.status}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {step.durationHours}h active
                  </span>
                  {step.pendingHours > 0 && (
                    <span
                      className={`text-xs ${
                        isBottleneck ? "text-destructive font-semibold" : "text-muted-foreground"
                      }`}
                    >
                      {step.pendingHours}h waiting
                      {isBottleneck && " ⚠"}
                    </span>
                  )}
                </div>
                {isBottleneck && (
                  <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-destructive/10 text-destructive font-medium">
                    Bottleneck
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showPagination && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full mt-3 flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 py-2 border-t border-border transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show less
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Show all {steps.length} steps ({steps.length - PAGE_SIZE} more)
            </>
          )}
        </button>
      )}
    </div>
  );
}
