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

const REFETCH_INTERVAL = 5 * 60 * 1000;

export function useDashboardKpis() {
  return useGetDashboardKpis({ query: { placeholderData: MOCK_KPIS, refetchInterval: REFETCH_INTERVAL } });
}

export function useVolumeTrend() {
  return useGetEmailVolumeTrend({ query: { placeholderData: MOCK_VOLUME_TREND, refetchInterval: REFETCH_INTERVAL } });
}

export function useOpenVsResolved() {
  return useGetOpenVsResolvedTrend({ query: { placeholderData: MOCK_OPEN_VS_RESOLVED, refetchInterval: REFETCH_INTERVAL } });
}

export function useDelayedByCategory() {
  return useGetDelayedByCategory({ query: { placeholderData: MOCK_DELAYED_BY_CATEGORY, refetchInterval: REFETCH_INTERVAL } });
}

export function useEmailsByPriority() {
  return useGetEmailsByPriority({ query: { placeholderData: MOCK_PRIORITY, refetchInterval: REFETCH_INTERVAL } });
}

export function useEmailsByTeam() {
  return useGetEmailsByTeam({ query: { placeholderData: MOCK_TEAMS, refetchInterval: REFETCH_INTERVAL } });
}

export function useSlaDistribution() {
  return useGetSlaDistribution({ query: { placeholderData: MOCK_SLA, refetchInterval: REFETCH_INTERVAL } });
}

export function useTopIssueCategories() {
  return useGetTopIssueCategories({ query: { placeholderData: MOCK_DELAYED_BY_CATEGORY, refetchInterval: REFETCH_INTERVAL } });
}

export function useRootCauseDistribution() {
  return useGetRootCauseDistribution({ query: { placeholderData: MOCK_ROOT_CAUSE, refetchInterval: REFETCH_INTERVAL } });
}

export function useEmailRecords() {
  return useGetEmailRecords(undefined, { query: { placeholderData: MOCK_EMAILS, refetchInterval: REFETCH_INTERVAL } });
}

export function useAiInsightsData() {
  return useGetAiInsights({ query: { placeholderData: MOCK_AI_INSIGHTS, refetchInterval: REFETCH_INTERVAL } });
}
