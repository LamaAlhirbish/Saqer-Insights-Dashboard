import { JourneyStep } from "@/lib/mock-data";
import { CheckCircle2, Clock, Loader2, AlertTriangle } from "lucide-react";

interface EmailJourneyProps {
  steps: JourneyStep[];
}

const statusConfig: Record<
  string,
  { icon: React.ElementType; color: string; bgColor: string; borderColor: string }
> = {
  Completed: {
    icon: CheckCircle2,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/30",
  },
  "In Progress": {
    icon: Loader2,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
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

export function EmailJourney({ steps }: EmailJourneyProps) {
  const maxTotalTime = Math.max(
    ...steps.map((s) => s.durationHours + s.pendingHours)
  );

  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Email Journey</h3>

      <div className="hidden md:block">
        <div className="flex items-start gap-0">
          {steps.map((step, i) => {
            const config = statusConfig[step.status] || statusConfig.Pending;
            const Icon = config.icon;
            const isBottleneck =
              step.durationHours + step.pendingHours === maxTotalTime &&
              maxTotalTime > 0;

            return (
              <div key={i} className="flex-1 flex flex-col items-center relative">
                {i < steps.length - 1 && (
                  <div className="absolute top-5 left-[50%] w-full h-0.5 bg-border z-0" />
                )}
                <div
                  className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 ${config.bgColor} ${config.borderColor} ${
                    isBottleneck ? "ring-2 ring-destructive/50 ring-offset-2 ring-offset-background" : ""
                  }`}
                >
                  <Icon className={`w-5 h-5 ${config.color}`} />
                </div>
                <div className="mt-3 text-center px-2">
                  <p className="text-xs font-semibold text-primary">{step.team}</p>
                  <p className="text-xs text-foreground mt-0.5">{step.action}</p>
                  <span className={`inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded font-medium ${config.bgColor} ${config.color}`}>
                    {step.status}
                  </span>
                  <div className="flex flex-col items-center gap-0.5 mt-1.5">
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
      </div>

      <div className="md:hidden space-y-0">
        {steps.map((step, i) => {
          const config = statusConfig[step.status] || statusConfig.Pending;
          const Icon = config.icon;
          const isBottleneck =
            step.durationHours + step.pendingHours === maxTotalTime && maxTotalTime > 0;

          return (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${config.bgColor} ${config.borderColor} ${
                    isBottleneck ? "ring-2 ring-destructive/50" : ""
                  }`}
                >
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                {i < steps.length - 1 && (
                  <div className="w-0.5 flex-1 bg-border min-h-[24px]" />
                )}
              </div>
              <div className="pb-4 flex-1">
                <p className="text-xs font-semibold text-primary">{step.team}</p>
                <p className="text-sm text-foreground">{step.action}</p>
                <div className="flex items-center gap-2 mt-1">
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
    </div>
  );
}
