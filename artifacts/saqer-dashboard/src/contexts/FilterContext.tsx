import { createContext, useContext, useState, ReactNode, useMemo } from "react";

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

interface FilterContextType {
  filters: FilterValues;
  setFilter: (key: keyof FilterValues, value: string) => void;
  isSubDayPeriod: boolean;
  xAxisMode: XAxisMode;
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

const FilterContext = createContext<FilterContextType | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<FilterValues>(defaultFilters);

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
    <FilterContext.Provider value={{ filters, setFilter, isSubDayPeriod, xAxisMode }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error("useFilters must be used within FilterProvider");
  return ctx;
}
