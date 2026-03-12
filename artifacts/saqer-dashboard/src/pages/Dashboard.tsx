import { AppLayout } from "@/components/layout/AppLayout";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { OperationsTable } from "@/components/dashboard/OperationsTable";
import { AiInsightsPanel } from "@/components/dashboard/AiInsightsPanel";

export default function Dashboard() {
  return (
    <AppLayout>
      <KpiCards />
      <DashboardCharts />
      <OperationsTable />
      <AiInsightsPanel />
    </AppLayout>
  );
}
