import { 
  useVolumeTrend, 
  useOpenVsResolved, 
  useDelayedByCategory, 
  useEmailsByPriority, 
  useSlaDistribution 
} from "@/hooks/use-dashboard";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";
import { motion } from "framer-motion";

function ChartCard({ title, children, className = "" }: { title: string, children: React.ReactNode, className?: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className={`bg-card rounded-xl border border-border p-5 flex flex-col shadow-sm hover:shadow-md transition-shadow ${className}`}
    >
      <h3 className="text-base font-semibold text-foreground mb-4">{title}</h3>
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
  const { data: openVsResolvedData } = useOpenVsResolved();
  const { data: delayedData } = useDelayedByCategory();
  const { data: priorityData } = useEmailsByPriority();
  const { data: slaData } = useSlaDistribution();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Top Row: 2 Col Area Chart */}
      <ChartCard title="Email Volume Trend (14 Days)" className="lg:col-span-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={volumeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => val.substring(5)} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <RechartsTooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="total" name="Total Volume" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Top Row: 1 Col Pie Chart */}
      <ChartCard title="SLA Distribution" className="lg:col-span-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slaData}
              cx="50%"
              cy="45%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="count"
              stroke="none"
            >
              {slaData?.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Bottom Row: 1 Col Bar Chart */}
      <ChartCard title="Delayed by Category">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={delayedData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={true} vertical={false} />
            <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={100} />
            <RechartsTooltip content={<CustomTooltip />} />
            <Bar dataKey="count" name="Delayed Emails" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} barSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Bottom Row: 1 Col Bar Chart (Open vs Resolved Area used as bar for variety) */}
      <ChartCard title="Open vs Resolved">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={openVsResolvedData?.slice(-7)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => val.substring(5)} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="open" name="Open" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} stackId="a" />
            <Bar dataKey="resolved" name="Resolved" fill="hsl(140 70% 50%)" radius={[4, 4, 0, 0]} stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Bottom Row: 1 Col Pie Chart */}
      <ChartCard title="Emails by Priority">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={priorityData}
              cx="50%"
              cy="45%"
              outerRadius={80}
              dataKey="count"
              stroke="hsl(var(--card))"
              strokeWidth={2}
            >
              {priorityData?.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

    </div>
  );
}
