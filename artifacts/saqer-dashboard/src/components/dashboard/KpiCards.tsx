import { useDashboardKpis } from "@/hooks/use-dashboard";
import { ArrowUpRight, ArrowDownRight, Activity } from "lucide-react";
import { motion } from "framer-motion";

export function KpiCards() {
  const { data, isLoading } = useDashboardKpis();

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl bg-card border border-border animate-pulse" />
        ))}
      </div>
    );
  }

  const kpis = [
    { label: "Total Emails Today", value: data.totalEmailsToday, change: data.totalEmailsTodayChange, invert: false },
    { label: "Open Emails", value: data.openEmails, change: data.openEmailsChange, invert: true },
    { label: "Delayed Emails", value: data.delayedEmails, change: data.delayedEmailsChange, invert: true },
    { label: "High Priority", value: data.highPriorityEmails, change: data.highPriorityEmailsChange, invert: true },
    { label: "At SLA Risk", value: data.emailsAtSlaRisk, change: data.emailsAtSlaRiskChange, invert: true },
    { label: "Resolved Today", value: data.resolvedToday, change: data.resolvedTodayChange, invert: false },
    { label: "Escalated Cases", value: data.escalatedCases, change: data.escalatedCasesChange, invert: true },
    { label: "Avg Response (hrs)", value: data.avgResponseTimeHours, change: data.avgResponseTimeChange, invert: true },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {kpis.map((kpi, index) => {
        // If invert is true, an increase is bad (red) and decrease is good (green).
        // If invert is false, an increase is good (green) and decrease is bad (red).
        const isPositiveChange = kpi.change > 0;
        const isGood = kpi.invert ? !isPositiveChange : isPositiveChange;
        const colorClass = isGood ? "text-emerald-400" : "text-destructive";
        const Icon = isPositiveChange ? ArrowUpRight : ArrowDownRight;

        return (
          <motion.div 
            key={kpi.label} 
            variants={item}
            className="group relative bg-card rounded-xl border border-border p-5 hover:shadow-lg hover:border-primary/40 transition-all duration-300 overflow-hidden"
          >
            {/* Subtle glow effect on hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            
            <div className="flex justify-between items-start mb-2 relative z-10">
              <span className="text-sm font-medium text-muted-foreground">{kpi.label}</span>
              <div className="p-1.5 bg-muted rounded-md text-muted-foreground group-hover:text-primary transition-colors">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            
            <div className="flex items-end gap-3 relative z-10">
              <span className="text-3xl font-display font-bold text-foreground">
                {typeof kpi.value === 'number' && kpi.value % 1 !== 0 ? kpi.value.toFixed(1) : kpi.value}
              </span>
              <div className={`flex items-center text-sm font-medium ${colorClass} mb-1 bg-background/50 px-1.5 py-0.5 rounded`}>
                <Icon className="w-3.5 h-3.5 mr-0.5" />
                {Math.abs(kpi.change)}%
              </div>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
