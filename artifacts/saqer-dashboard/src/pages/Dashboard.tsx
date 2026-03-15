import { useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { OperationsTable } from "@/components/dashboard/OperationsTable";
import { AiInsightsPanel } from "@/components/dashboard/AiInsightsPanel";
import { useFilters } from "@/contexts/FilterContext";

export default function Dashboard() {
  const { setFilter } = useFilters();

  useEffect(() => {
    const searchString = window.location.search;
    const params = new URLSearchParams(searchString);
    const team = params.get("team");
    if (team) {
      setFilter("team", team);
    }
  }, []);

  return (
    <AppLayout>
      <KpiCards />
      <DashboardCharts />
      <OperationsTable />
      <AiInsightsPanel />
    </AppLayout>
  );
}
