import {
  useGetDashboardKpis,
  useGetEmailVolumeTrend,
  useGetOpenVsResolvedTrend,
  useGetDelayedByCategory,
  useGetEmailsByPriority,
  useGetEmailsByTeam,
  useGetSlaDistribution,
  useGetTopIssueCategories,
  useGetRootCauseDistribution,
  useGetEmailRecords,
  useGetAiInsights
} from "@workspace/api-client-react";

import {
  MOCK_KPIS,
  MOCK_VOLUME_TREND,
  MOCK_OPEN_VS_RESOLVED,
  MOCK_DELAYED_BY_CATEGORY,
  MOCK_PRIORITY,
  MOCK_TEAMS,
  MOCK_SLA,
  MOCK_ROOT_CAUSE,
  MOCK_EMAILS,
  MOCK_AI_INSIGHTS
} from "@/lib/mock-data";

// Wrapping generated hooks to inject placeholder data.
// This ensures the dashboard prototype always looks stunning while keeping the real API wiring intact.

export function useDashboardKpis() {
  return useGetDashboardKpis({ query: { placeholderData: MOCK_KPIS } });
}

export function useVolumeTrend() {
  return useGetEmailVolumeTrend({ query: { placeholderData: MOCK_VOLUME_TREND } });
}

export function useOpenVsResolved() {
  return useGetOpenVsResolvedTrend({ query: { placeholderData: MOCK_OPEN_VS_RESOLVED } });
}

export function useDelayedByCategory() {
  return useGetDelayedByCategory({ query: { placeholderData: MOCK_DELAYED_BY_CATEGORY } });
}

export function useEmailsByPriority() {
  return useGetEmailsByPriority({ query: { placeholderData: MOCK_PRIORITY } });
}

export function useEmailsByTeam() {
  return useGetEmailsByTeam({ query: { placeholderData: MOCK_TEAMS } });
}

export function useSlaDistribution() {
  return useGetSlaDistribution({ query: { placeholderData: MOCK_SLA } });
}

export function useTopIssueCategories() {
  return useGetTopIssueCategories({ query: { placeholderData: MOCK_DELAYED_BY_CATEGORY } }); // Using same mock for prototype
}

export function useRootCauseDistribution() {
  return useGetRootCauseDistribution({ query: { placeholderData: MOCK_ROOT_CAUSE } });
}

export function useEmailRecords() {
  return useGetEmailRecords(undefined, { query: { placeholderData: MOCK_EMAILS } });
}

export function useAiInsightsData() {
  return useGetAiInsights({ query: { placeholderData: MOCK_AI_INSIGHTS } });
}
