import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useFilters } from "@/contexts/FilterContext";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import {
  Mail,
  MailOpen,
  Clock,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  ArrowUpRight,
  Timer,
} from "lucide-react";

interface TeamOverviewData {
  teamName: string;
  totalEmails: number;
  openEmails: number;
  delayedEmails: number;
  highPriorityEmails: number;
  emailsAtSlaRisk: number;
  resolvedEmails: number;
  escalatedEmails: number;
  avgResponseTimeHours: number;
  slaHealth: string;
  overallStatus: string;
  highestEscalationLevel: string;
  highestEscalationCount: number;
}

function computeCriticalityScore(team: TeamOverviewData): number {
  const delayRate = team.totalEmails > 0 ? team.delayedEmails / team.totalEmails : 0;
  const slaRiskRate = team.totalEmails > 0 ? team.emailsAtSlaRisk / team.totalEmails : 0;
  const escalationRate = team.totalEmails > 0 ? team.escalatedEmails / team.totalEmails : 0;
  return delayRate + slaRiskRate + escalationRate;
}

const slaHealthColors: Record<string, { bg: string; text: string; dot: string }> = {
  Good: { bg: "bg-brand-green/10", text: "text-brand-green", dot: "bg-brand-green" },
  Warning: { bg: "bg-brand-orange/10", text: "text-brand-orange", dot: "bg-brand-orange" },
  Critical: { bg: "bg-destructive/10", text: "text-destructive", dot: "bg-destructive" },
};

const statusColors: Record<string, { bg: string; text: string }> = {
  Stable: { bg: "bg-brand-green/10 border-brand-green/20", text: "text-brand-green" },
  "Needs Attention": { bg: "bg-brand-orange/10 border-brand-orange/20", text: "text-brand-orange" },
  Critical: { bg: "bg-destructive/10 border-destructive/20", text: "text-destructive" },
};

export default function Overview() {
  const [, setLocation] = useLocation();
  const { filters, setFilter } = useFilters();
  const { user } = useAuth();
  const [teams, setTeams] = useState<TeamOverviewData[]>([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.dateRange) params.set("dateRange", filters.dateRange);
    if (filters.department) params.set("section", filters.department);
    if (filters.team && filters.team !== "All Teams") params.set("team", filters.team);
    if (filters.dateRange === "Special Period") {
      if (filters.fromDatetime) params.set("fromDatetime", filters.fromDatetime);
      if (filters.toDatetime) params.set("toDatetime", filters.toDatetime);
    }
    const qs = params.toString();
    fetch(`/api/dashboard/team-overview${qs ? `?${qs}` : ""}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setTeams(data);
      })
      .catch(() => {});
  }, [filters.dateRange, filters.department, filters.team, filters.fromDatetime, filters.toDatetime]);

  const sortedTeams = useMemo(() => {
    let filtered = [...teams];
    if (user && !user.isAdmin) {
      filtered = filtered.filter((t) => user.authorizedTeamNames.includes(t.teamName));
    }
    return filtered.sort((a, b) => computeCriticalityScore(b) - computeCriticalityScore(a));
  }, [teams, user]);

  const handleTeamClick = (teamName: string) => {
    setFilter("team", teamName);
    setLocation(`/dashboard?team=${encodeURIComponent(teamName)}`);
  };

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
  };

  return (
    <AppLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-display font-bold text-foreground">Team Overview</h2>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6"
      >
        {sortedTeams.map((team) => {
          const slaStyle = slaHealthColors[team.slaHealth] || slaHealthColors.Good;
          const statusStyle = statusColors[team.overallStatus] || statusColors.Stable;

          return (
            <motion.div
              key={team.teamName}
              variants={item}
              onClick={() => handleTeamClick(team.teamName)}
              className="bg-card border border-border rounded-xl p-5 sm:p-6 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-black/10 hover:-translate-y-1 hover:border-primary/30 group"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-lg font-bold text-primary">
                      {team.teamName.charAt(0)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-display font-bold text-foreground truncate">
                      {team.teamName}
                    </h3>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusStyle.bg} ${statusStyle.text}`}
                    >
                      {team.overallStatus}
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </div>

              {team.highestEscalationLevel && team.highestEscalationLevel !== "-" && (
                <div className="mb-4 px-3 py-2 rounded-lg bg-brand-orange/10 border border-brand-orange/20">
                  <span className="text-xs text-brand-orange font-medium">
                    Escalated to {team.highestEscalationLevel} ({team.highestEscalationCount} email{team.highestEscalationCount !== 1 ? "s" : ""})
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 mb-4">
                <KpiItem icon={Mail} label="Total Emails" value={team.totalEmails} />
                <KpiItem icon={MailOpen} label="Open" value={team.openEmails} />
                <KpiItem icon={Clock} label="Delayed" value={team.delayedEmails} warn={team.delayedEmails > 15} />
                <KpiItem icon={AlertTriangle} label="High Priority" value={team.highPriorityEmails} />
                <KpiItem icon={ShieldAlert} label="SLA Risk" value={team.emailsAtSlaRisk} warn={team.emailsAtSlaRisk > 10} />
                <KpiItem icon={CheckCircle2} label="Resolved" value={team.resolvedEmails} good />
                <KpiItem icon={ArrowUpRight} label="Escalated" value={team.escalatedEmails} warn={team.escalatedEmails > 5} />
                <KpiItem icon={Timer} label="Avg Response" value={`${team.avgResponseTimeHours}h`} />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="text-xs text-muted-foreground">SLA Health</span>
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${slaStyle.bg}`}>
                  <span className={`w-2 h-2 rounded-full ${slaStyle.dot}`} />
                  <span className={`text-xs font-medium ${slaStyle.text}`}>{team.slaHealth}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </AppLayout>
  );
}

function KpiItem({
  icon: Icon,
  label,
  value,
  warn,
  good,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  warn?: boolean;
  good?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon
        className={`w-4 h-4 shrink-0 ${
          warn ? "text-destructive" : good ? "text-brand-green" : "text-muted-foreground"
        }`}
      />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground truncate">{label}</p>
        <p
          className={`text-sm font-semibold ${
            warn ? "text-destructive" : good ? "text-brand-green" : "text-foreground"
          }`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
