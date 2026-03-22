import { ReactNode, useState, useEffect, useRef, useMemo } from "react";
import { useLocation } from "wouter";
import { 
  Search,
  Filter,
  Clock,
  LogOut,
  Users
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useFilters } from "@/contexts/FilterContext";
import { useAuth } from "@/contexts/AuthContext";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function AppLayout({ children, hideFilters }: { children: ReactNode; hideFilters?: boolean }) {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const { filters, setFilter, filterOptions, lastUpdated } = useFilters();
  const { user, logout } = useAuth();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setIsSearching(true);
      fetch(`/api/dashboard/emails/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then((r) => r.json())
        .then((data) => {
          setSearchResults(Array.isArray(data) ? data : []);
          setIsSearching(false);
        })
        .catch(() => {
          setSearchResults([]);
          setIsSearching(false);
        });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const formattedTime = lastUpdated.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  const categoryOptions = ["All Categories", ...filterOptions.categories.map((c) => c.name)];
  const priorityOptions = ["All Priorities", ...filterOptions.priorities.map((p) => p.name)];
  const statusOptions = ["All Statuses", ...filterOptions.statuses.map((s) => s.name)];
  const slaOptions = ["All SLAs", ...filterOptions.slaLevels.map((s) => s.name)];
  const sectionOptions = filterOptions.sections.map((s) => s.name);
  const teamOptions = ["All Teams", ...filterOptions.teams.map((t) => t.name)];

  const visibleTeams = useMemo(() => {
    const allTeamNames = filterOptions.teams.map((t) => t.name);
    if (!user || user.isAdmin) return allTeamNames;
    return allTeamNames.filter((t) => user.authorizedTeamNames.includes(t));
  }, [user, filterOptions.teams]);

  const filterDefs = [
    { label: "Date Range", key: "dateRange" as const, options: ["Today", "Last 7 Days", "Last 30 Days", "Special Period"] },
    { label: "Section", key: "department" as const, options: sectionOptions.length > 0 ? sectionOptions : ["CUSO"], locked: true },
    { label: "Team", key: "team" as const, options: ["All Teams", ...visibleTeams] },
    { label: "Category", key: "category" as const, options: categoryOptions.length > 1 ? categoryOptions : ["All Categories"] },
    { label: "Priority", key: "priority" as const, options: priorityOptions.length > 1 ? priorityOptions : ["All Priorities"] },
    { label: "Status", key: "status" as const, options: statusOptions.length > 1 ? statusOptions : ["All Statuses"] },
    { label: "SLA", key: "sla" as const, options: slaOptions.length > 1 ? slaOptions : ["All SLAs"] }
  ];

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden font-sans">
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 border-b border-border bg-card sticky top-0 z-40 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img 
              src={`${import.meta.env.BASE_URL}images/logo.png`} 
              alt="Saqer AI" 
              className="h-8 w-8 rounded-md shadow-lg shadow-black/20 cursor-pointer shrink-0"
              onClick={() => setLocation("/")}
            />
            <h1
              className="font-display font-bold text-lg text-foreground cursor-pointer hover:text-primary transition-colors hidden sm:block truncate"
              onClick={() => setLocation("/")}
            >Saqer AI Dashboard</h1>
            <div className="h-4 w-px bg-border hidden sm:block"></div>
            <span className="text-sm text-muted-foreground hidden sm:block whitespace-nowrap">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground border border-border rounded-full px-3 py-1.5 bg-muted/50">
              <Clock className="w-3.5 h-3.5" />
              <span>Last updated: {formattedTime}</span>
              <div className="h-3 w-px bg-border"></div>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brand-green" style={{ animation: 'pulse-dot 2s ease-in-out infinite' }} />
                Updates every 5 min
              </span>
            </div>
            <div className="relative" ref={searchRef}>
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search Email" 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => { if (searchQuery.trim()) setShowDropdown(true); }}
                className="w-40 sm:w-56 bg-muted border border-border rounded-full pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute top-full mt-2 right-0 sm:left-0 w-80 bg-card border border-border rounded-xl shadow-xl z-50 max-h-72 overflow-y-auto">
                  {searchResults.map((email: any) => (
                    <button
                      key={email.id}
                      className="w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors border-b border-border last:border-b-0 cursor-pointer"
                      onClick={() => {
                        setShowDropdown(false);
                        setSearchQuery("");
                        setLocation(`/email/${email.id}`);
                      }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-mono text-primary">{email.id}</span>
                        <span className={cn(
                          "text-xs px-2 py-0.5 rounded-full font-medium",
                          email.status === "Resolved" && "bg-brand-green/20 text-brand-green",
                          email.status === "Delayed" && "bg-destructive/20 text-destructive",
                          email.status === "In Progress" && "bg-brand-blue/20 text-brand-blue",
                          email.status === "Open" && "bg-brand-orange/20 text-brand-orange"
                        )}>{email.status}</span>
                      </div>
                      <p className="text-sm text-foreground truncate" dir="auto">{email.subject}</p>
                      <p className="text-xs text-muted-foreground mt-0.5" dir="auto">{email.mailbox}</p>
                    </button>
                  ))}
                </div>
              )}
              {showDropdown && searchQuery.trim() && !isSearching && searchResults.length === 0 && (
                <div className="absolute top-full mt-2 right-0 sm:left-0 w-80 bg-card border border-border rounded-xl shadow-xl z-50 p-4 text-center text-sm text-muted-foreground">
                  No emails found
                </div>
              )}
            </div>
            <span className="text-sm text-muted-foreground hidden sm:block">Hi {user?.fullName || "User"}</span>
            {(user?.isAdmin || user?.canManageUsers) && (
              <button
                onClick={() => setLocation("/users")}
                className="flex items-center gap-1.5 p-1.5 rounded-full text-sm font-medium text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                title="User Management"
              >
                <Users className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={async () => { await logout(); setLocation("/login"); }}
              className="flex items-center gap-1.5 p-1.5 rounded-full text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {!hideFilters && (
          <div className="px-4 sm:px-6 py-3 border-b border-border bg-muted/30 flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar shrink-0 flex-wrap">
            <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider shrink-0 mr-1 sm:mr-2">Filters</span>
            
            {filterDefs.map((filter) => (
              <select 
                key={filter.label}
                disabled={'locked' in filter && filter.locked}
                value={filters[filter.key]}
                onChange={(e) => setFilter(filter.key, e.target.value)}
                className={cn(
                  "bg-card border border-border text-xs rounded-full px-3 py-1.5 focus:ring-1 focus:ring-primary outline-none appearance-none hover:border-primary/50 transition-colors shrink-0 cursor-pointer text-foreground",
                  'locked' in filter && filter.locked && "bg-primary/10 border-primary/30 text-primary font-medium cursor-default"
                )}
              >
                {filter.options.map(opt => <option key={opt}>{opt}</option>)}
              </select>
            ))}

            {filters.dateRange === "Special Period" && (
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <label className="text-xs text-muted-foreground">From:</label>
                <input
                  type="datetime-local"
                  value={filters.fromDatetime}
                  onChange={(e) => setFilter("fromDatetime", e.target.value)}
                  step="3600"
                  className="bg-card border border-border text-xs rounded-full px-3 py-1.5 focus:ring-1 focus:ring-primary outline-none hover:border-primary/50 transition-colors text-foreground"
                />
                <label className="text-xs text-muted-foreground">To:</label>
                <input
                  type="datetime-local"
                  value={filters.toDatetime}
                  onChange={(e) => setFilter("toDatetime", e.target.value)}
                  step="3600"
                  className="bg-card border border-border text-xs rounded-full px-3 py-1.5 focus:ring-1 focus:ring-primary outline-none hover:border-primary/50 transition-colors text-foreground"
                />
              </div>
            )}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-smooth bg-background">
          <div className="max-w-[1600px] mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
