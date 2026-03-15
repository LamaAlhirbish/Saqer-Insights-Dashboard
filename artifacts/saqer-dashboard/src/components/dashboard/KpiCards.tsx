import { useDashboardKpis } from "@/hooks/use-dashboard";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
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
    { label: "Total Emails", value: data.totalEmailsToday, change: data.totalEmailsTodayChange, invert: false },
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
      {kpis.map((kpi) => {
        const isPositiveChange = kpi.change > 0;
        const isGood = kpi.invert ? !isPositiveChange : isPositiveChange;
        const colorClass = isGood ? "text-emerald-600" : "text-destructive";
        const Icon = isPositiveChange ? ArrowUpRight : ArrowDownRight;

        return (
          <motion.div 
            key={kpi.label} 
            variants={item}
            className="relative bg-card rounded-xl border border-border p-5 transition-all duration-300 overflow-hidden hover:shadow-lg hover:shadow-black/10 hover:-translate-y-0.5"
          >
            <div className="mb-2">
              <span className="text-sm font-medium text-muted-foreground">{kpi.label}</span>
            </div>
            
            <div className="flex items-end gap-3">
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
