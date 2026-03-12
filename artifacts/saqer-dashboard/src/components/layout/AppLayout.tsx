import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Mail, 
  BarChart3, 
  BrainCircuit, 
  Settings, 
  LogOut,
  Bell,
  Search,
  Filter
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const NAV_ITEMS = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Emails", href: "/emails", icon: Mail },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "AI Insights", href: "/insights", icon: BrainCircuit },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar flex flex-col justify-between hidden md:flex shrink-0">
        <div>
          <div className="h-16 flex items-center px-6 border-b border-border/50">
            <img 
              src={`${import.meta.env.BASE_URL}images/logo.png`} 
              alt="Saqer AI" 
              className="h-8 w-8 rounded-md mr-3 shadow-lg shadow-primary/20"
            />
            <span className="font-display font-bold text-xl tracking-tight text-white">Saqer AI</span>
          </div>
          <nav className="p-4 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = location === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group font-medium text-sm",
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5 transition-colors",
                    isActive ? "text-primary" : "group-hover:text-sidebar-accent-foreground"
                  )} />
                  {item.label}
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-border/50">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sidebar-accent transition-colors cursor-pointer group">
            <img 
              src={`${import.meta.env.BASE_URL}images/avatar.png`}
              alt="Avatar"
              className="w-9 h-9 rounded-full border border-border"
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">Sarah Jenkins</span>
              <span className="text-xs text-muted-foreground">Operations Lead</span>
            </div>
            <LogOut className="w-4 h-4 ml-auto text-muted-foreground group-hover:text-destructive transition-colors" />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-border/50 glass-panel sticky top-0 z-40 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="font-display font-semibold text-lg text-foreground">Operations Dashboard</h1>
            <div className="h-4 w-px bg-border hidden sm:block"></div>
            <span className="text-sm text-muted-foreground hidden sm:block">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search mailboxes..." 
                className="w-64 bg-input border border-border rounded-full pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
            <button className="p-2 rounded-full hover:bg-accent/20 text-muted-foreground hover:text-accent transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full border border-background"></span>
            </button>
          </div>
        </header>

        {/* Global Filter Bar */}
        <div className="px-6 py-3 border-b border-border bg-card/30 flex items-center gap-3 overflow-x-auto no-scrollbar shrink-0">
          <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider shrink-0 mr-2">Filters</span>
          
          {[
            { label: "Date Range", options: ["Today", "Last 7 Days", "Last 30 Days"] },
            { label: "Category", options: ["All Categories", "CRM Integration", "Payment", "Account"] },
            { label: "Priority", options: ["All Priorities", "Critical", "High", "Medium", "Low"] },
            { label: "Team", options: ["All Teams", "L1 Support", "L2 Support", "Billing"] },
            { label: "Status", options: ["All Statuses", "Open", "Delayed", "Resolved"] },
            { label: "SLA", options: ["All SLAs", "At Risk", "Breached", "On Track"] }
          ].map((filter) => (
            <select 
              key={filter.label}
              className="bg-background border border-border text-xs rounded-full px-3 py-1.5 focus:ring-1 focus:ring-primary outline-none appearance-none hover:border-primary/50 transition-colors shrink-0 cursor-pointer"
            >
              {filter.options.map(opt => <option key={opt}>{opt}</option>)}
            </select>
          ))}
        </div>

        {/* Scrollable Page Content */}
        <main className="flex-1 overflow-y-auto p-6 scroll-smooth bg-background">
          <div className="max-w-[1600px] mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
