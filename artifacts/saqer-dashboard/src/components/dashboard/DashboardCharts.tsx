import { 
  useVolumeTrend, 
  useDelayedByCategory, 
  useEmailsByEscalation
} from "@/hooks/use-dashboard";
import { useFilters } from "@/contexts/FilterContext";
import type { EscalationItem } from "@/lib/mock-data";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";
import { motion } from "framer-motion";
import { Download } from "lucide-react";
import * as XLSX from "xlsx";

function ChartCard({ title, children, className = "", actions }: { title: string, children: React.ReactNode, className?: string, actions?: React.ReactNode }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className={`bg-card rounded-xl border border-border p-5 flex flex-col shadow-sm transition-all duration-300 hover:shadow-lg hover:shadow-black/10 hover:-translate-y-0.5 ${className}`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {actions}
      </div>
      <div className="flex-1 min-h-[250px] w-full">
        {children}
      </div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border p-3 rounded-lg shadow-xl text-sm">
        <p className="font-semibold text-foreground mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium text-foreground">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function DashboardCharts() {
  const { data: volumeData } = useVolumeTrend();
  const { data: delayedData } = useDelayedByCategory();
  const { data: escalationData } = useEmailsByEscalation();
  const { xAxisMode } = useFilters();

  const volumeTickFormatter = (val: string) => {
    if (xAxisMode === "hours") {
      return val;
    }
    const parts = val.split(" ");
    if (parts.length === 2) {
      return `${parts[1]} ${parts[0]}`;
    }
    return val;
  };

  const handleExportVolume = () => {
    if (!volumeData || volumeData.length === 0) return;
    const rows = volumeData.map((d: any) => ({
      Date: d.date,
      Open: d.open ?? d.nonSupport ?? 0,
      Resolved: d.resolved ?? d.support ?? 0,
      Total: d.total ?? 0,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Email Volume Trend");
    XLSX.writeFile(wb, "email_volume_trend.xlsx");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      <ChartCard 
        title="Email Volume Trend" 
        className="lg:col-span-1"
        actions={
          <button
            onClick={handleExportVolume}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary bg-muted/50 hover:bg-primary/10 border border-border hover:border-primary/30 rounded-full px-3 py-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={volumeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorOpen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(140 70% 50%)" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="hsl(140 70% 50%)" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={volumeTickFormatter} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <RechartsTooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="open" name="Open" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorOpen)" />
            <Area type="monotone" dataKey="resolved" name="Resolved" stroke="hsl(140 70% 50%)" strokeWidth={2} fillOpacity={1} fill="url(#colorResolved)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Emails by Escalation" className="lg:col-span-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={escalationData}
              cx="50%"
              cy="45%"
              outerRadius={80}
              innerRadius={40}
              dataKey="count"
              nameKey="name"
              stroke="hsl(var(--card))"
              strokeWidth={2}
              paddingAngle={2}
            >
              {escalationData?.map((entry: EscalationItem, index: number) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Delayed by Category" className="lg:col-span-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={delayedData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={true} vertical={false} />
            <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={120} />
            <RechartsTooltip content={<CustomTooltip />} />
            <Bar dataKey="count" name="Delayed Emails" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} barSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

    </div>
  );
}
