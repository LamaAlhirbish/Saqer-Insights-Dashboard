import { useMemo } from "react";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { MOCK_TEAM_SUMMARIES, TeamSummary } from "@/lib/mock-data";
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

function computeCriticalityScore(team: TeamSummary): number {
  const delayRate = team.totalEmails > 0 ? team.delayedEmails / team.totalEmails : 0;
  const slaRiskRate = team.totalEmails > 0 ? team.emailsAtSlaRisk / team.totalEmails : 0;
  const escalationRate = team.totalEmails > 0 ? team.escalatedEmails / team.totalEmails : 0;
  return delayRate + slaRiskRate + escalationRate;
}

const slaHealthColors: Record<string, { bg: string; text: string; dot: string }> = {
  Good: { bg: "bg-emerald-500/10", text: "text-emerald-400", dot: "bg-emerald-500" },
  Warning: { bg: "bg-yellow-500/10", text: "text-yellow-400", dot: "bg-yellow-500" },
  Critical: { bg: "bg-red-500/10", text: "text-red-400", dot: "bg-red-500" },
};

const statusColors: Record<string, { bg: string; text: string }> = {
  Stable: { bg: "bg-emerald-500/10 border-emerald-500/20", text: "text-emerald-400" },
  "Needs Attention": { bg: "bg-yellow-500/10 border-yellow-500/20", text: "text-yellow-400" },
  Critical: { bg: "bg-red-500/10 border-red-500/20", text: "text-red-400" },
};

export default function Overview() {
  const [, setLocation] = useLocation();
  const { setFilter } = useFilters();
  const { user } = useAuth();

  const sortedTeams = useMemo(() => {
    let teams = [...MOCK_TEAM_SUMMARIES];
    if (user && !user.isAdmin) {
      teams = teams.filter((t) => user.authorizedTeamNames.includes(t.teamName));
    }
    return teams.sort((a, b) => computeCriticalityScore(b) - computeCriticalityScore(a));
  }, [user]);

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
        <p className="text-sm text-muted-foreground mt-1">
          Monitor all teams at a glance. Cards are sorted by criticality — most urgent first.
        </p>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {sortedTeams.map((team) => {
          const slaStyle = slaHealthColors[team.slaHealth] || slaHealthColors.Good;
          const statusStyle = statusColors[team.overallStatus] || statusColors.Stable;

          return (
            <motion.div
              key={team.teamName}
              variants={item}
              onClick={() => handleTeamClick(team.teamName)}
              className="bg-card border border-border rounded-xl p-6 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-black/10 hover:-translate-y-1 hover:border-primary/30 group"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <span className="text-lg font-bold text-primary">
                      {team.teamName.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-bold text-foreground">
                      {team.teamName}
                    </h3>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusStyle.bg} ${statusStyle.text}`}
                    >
                      {team.overallStatus}
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>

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
          warn ? "text-destructive" : good ? "text-emerald-500" : "text-muted-foreground"
        }`}
      />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground truncate">{label}</p>
        <p
          className={`text-sm font-semibold ${
            warn ? "text-destructive" : good ? "text-emerald-400" : "text-foreground"
          }`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
