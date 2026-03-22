import { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";

export interface FilterValues {
  dateRange: string;
  department: string;
  team: string;
  category: string;
  priority: string;
  status: string;
  sla: string;
  fromDatetime: string;
  toDatetime: string;
}

export type XAxisMode = "hours" | "dates";

interface FilterOption {
  id: number;
  name: string;
  color?: string;
}

interface FilterOptionsData {
  categories: FilterOption[];
  priorities: FilterOption[];
  statuses: FilterOption[];
  slaLevels: FilterOption[];
  teams: { id: number; name: string; sectionName: string; sectionId: number }[];
  sections: { id: number; name: string }[];
}

interface FilterContextType {
  filters: FilterValues;
  setFilter: (key: keyof FilterValues, value: string) => void;
  isSubDayPeriod: boolean;
  xAxisMode: XAxisMode;
  filterOptions: FilterOptionsData;
  lastUpdated: Date;
  refreshData: () => void;
}

const defaultFilters: FilterValues = {
  dateRange: "Today",
  department: "CUSO",
  team: "All Teams",
  category: "All Categories",
  priority: "All Priorities",
  status: "All Statuses",
  sla: "All SLAs",
  fromDatetime: "",
  toDatetime: "",
};

const defaultFilterOptions: FilterOptionsData = {
  categories: [],
  priorities: [],
  statuses: [],
  slaLevels: [],
  teams: [],
  sections: [],
};

const FilterContext = createContext<FilterContextType | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [filters, setFilters] = useState<FilterValues>(defaultFilters);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsData>(defaultFilterOptions);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchOptions = useCallback(() => {
    fetch("/api/filter-options")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((opts) => {
        setFilterOptions({
          categories: Array.isArray(opts.categories) ? opts.categories : [],
          priorities: Array.isArray(opts.priorities) ? opts.priorities : [],
          statuses: Array.isArray(opts.statuses) ? opts.statuses : [],
          slaLevels: Array.isArray(opts.slaLevels) ? opts.slaLevels : [],
          teams: Array.isArray(opts.teams) ? opts.teams : [],
          sections: Array.isArray(opts.sections) ? opts.sections : [],
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchOptions();
  }, [user, fetchOptions]);

  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey((k) => k + 1);
      setLastUpdated(new Date());
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const refreshData = () => {
    setRefreshKey((k) => k + 1);
    setLastUpdated(new Date());
  };

  const setFilter = (key: keyof FilterValues, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const isSubDayPeriod = useMemo(() => {
    if (filters.dateRange === "Special Period" && filters.fromDatetime && filters.toDatetime) {
      const from = new Date(filters.fromDatetime);
      const to = new Date(filters.toDatetime);
      const diffMs = to.getTime() - from.getTime();
      return diffMs > 0 && diffMs < 24 * 60 * 60 * 1000;
    }
    return false;
  }, [filters.dateRange, filters.fromDatetime, filters.toDatetime]);

  const xAxisMode: XAxisMode = useMemo(() => {
    if (filters.dateRange === "Today") return "hours";
    if (filters.dateRange === "Last 7 Days" || filters.dateRange === "Last 30 Days") return "dates";
    if (filters.dateRange === "Special Period" && filters.fromDatetime && filters.toDatetime) {
      const from = new Date(filters.fromDatetime);
      const to = new Date(filters.toDatetime);
      const diffMs = to.getTime() - from.getTime();
      return diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000 ? "hours" : "dates";
    }
    return "hours";
  }, [filters.dateRange, filters.fromDatetime, filters.toDatetime]);

  return (
    <FilterContext.Provider value={{ filters, setFilter, isSubDayPeriod, xAxisMode, filterOptions, lastUpdated, refreshData }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error("useFilters must be used within FilterProvider");
  return ctx;
}
