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
  useGetAiInsights,
  type EmailVolumeTrendPoint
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
  MOCK_AI_INSIGHTS,
  MOCK_ESCALATION,
  type EscalationItem
} from "@/lib/mock-data";

import { useFilters } from "@/contexts/FilterContext";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

const REFETCH_INTERVAL = 5 * 60 * 1000;

function useFilterQueryString() {
  const { filters } = useFilters();

  return useMemo(() => {
    const params = new URLSearchParams();
    if (filters.dateRange) params.set("dateRange", filters.dateRange);
    if (filters.department && filters.department !== "All Sections") params.set("section", filters.department);
    if (filters.team && filters.team !== "All Teams") params.set("team", filters.team);
    if (filters.category && filters.category !== "All Categories") params.set("category", filters.category);
    if (filters.priority && filters.priority !== "All Priorities") params.set("priority", filters.priority);
    if (filters.status && filters.status !== "All Statuses") params.set("status", filters.status);
    if (filters.sla && filters.sla !== "All SLAs") params.set("slaStatus", filters.sla);
    if (filters.dateRange === "Special Period") {
      if (filters.fromDatetime) params.set("fromDatetime", filters.fromDatetime);
      if (filters.toDatetime) params.set("toDatetime", filters.toDatetime);
    }
    return params.toString();
  }, [filters]);
}

function appendQuery(baseUrl: string, qs: string): string {
  if (!qs) return baseUrl;
  return `${baseUrl}?${qs}`;
}

function authFetch(url: string, opts?: RequestInit) {
  return fetch(url, { ...opts, credentials: "include" });
}

export function useDashboardKpis() {
  const qs = useFilterQueryString();
  return useGetDashboardKpis({
    query: {
      placeholderData: MOCK_KPIS,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["dashboard-kpis", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/kpis", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useVolumeTrend() {
  const qs = useFilterQueryString();
  return useGetEmailVolumeTrend({
    query: {
      placeholderData: MOCK_VOLUME_TREND,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["volume-trend", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/email-volume-trend", qs), { signal })
          .then((r) => r.json())
          .then((points: EmailVolumeTrendPoint[]) =>
            points.map((p) => ({
              ...p,
              open: (p as Record<string, unknown>).open ?? p.nonSupport ?? 0,
              resolved: (p as Record<string, unknown>).resolved ?? p.support ?? 0,
            }))
          ),
    },
  });
}

export function useOpenVsResolved() {
  const qs = useFilterQueryString();
  return useGetOpenVsResolvedTrend({
    query: {
      placeholderData: MOCK_OPEN_VS_RESOLVED,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["open-vs-resolved", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/open-vs-resolved", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useDelayedByCategory() {
  const qs = useFilterQueryString();
  return useGetDelayedByCategory({
    query: {
      placeholderData: MOCK_DELAYED_BY_CATEGORY,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["delayed-by-category", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/delayed-by-category", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useEmailsByPriority() {
  const qs = useFilterQueryString();
  return useGetEmailsByPriority({
    query: {
      placeholderData: MOCK_PRIORITY,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["emails-by-priority", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/emails-by-priority", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useEmailsByTeam() {
  const qs = useFilterQueryString();
  return useGetEmailsByTeam({
    query: {
      placeholderData: MOCK_TEAMS,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["emails-by-team", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/emails-by-team", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useSlaDistribution() {
  const qs = useFilterQueryString();
  return useGetSlaDistribution({
    query: {
      placeholderData: MOCK_SLA,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["sla-distribution", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/sla-distribution", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useTopIssueCategories() {
  const qs = useFilterQueryString();
  return useGetTopIssueCategories({
    query: {
      placeholderData: MOCK_DELAYED_BY_CATEGORY,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["top-issue-categories", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/top-issue-categories", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useRootCauseDistribution() {
  const qs = useFilterQueryString();
  return useGetRootCauseDistribution({
    query: {
      placeholderData: MOCK_ROOT_CAUSE,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["root-cause-distribution", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/root-cause-distribution", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useEmailRecords() {
  const qs = useFilterQueryString();
  return useGetEmailRecords(undefined, {
    query: {
      placeholderData: MOCK_EMAILS,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["email-records", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/emails", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useAiInsightsData() {
  const qs = useFilterQueryString();
  return useGetAiInsights({
    query: {
      placeholderData: MOCK_AI_INSIGHTS,
      refetchInterval: REFETCH_INTERVAL,
      queryKey: ["ai-insights", qs],
      queryFn: ({ signal }) =>
        authFetch(appendQuery("/api/dashboard/ai-insights", qs), { signal }).then((r) => r.json()),
    },
  });
}

export function useEmailsByEscalation() {
  const qs = useFilterQueryString();
  return useQuery<EscalationItem[]>({
    placeholderData: MOCK_ESCALATION,
    refetchInterval: REFETCH_INTERVAL,
    queryKey: ["emails-by-escalation", qs],
    queryFn: ({ signal }) =>
      authFetch(appendQuery("/api/dashboard/emails-by-escalation", qs), { signal }).then((r) => r.json()),
  });
}
