import { Router, type IRouter } from "express";
import {
  GetDashboardKpisResponse,
  GetEmailVolumeTrendResponse,
  GetOpenVsResolvedTrendResponse,
  GetDelayedByCategoryResponse,
  GetEmailsByPriorityResponse,
  GetEmailsByTeamResponse,
  GetSlaDistributionResponse,
  GetTopIssueCategoriesResponse,
  GetRootCauseDistributionResponse,
  GetEmailRecordsResponse,
  GetAiInsightsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getDateSliceCount(dateRange: unknown, totalDays: number): number {
  if (dateRange === "Last 7 Days") return 7;
  if (dateRange === "Last 30 Days") return totalDays;
  if (dateRange === "Special Period") return totalDays;
  return 1;
}

function isSubDayPeriod(dateRange: unknown, fromDatetime: unknown, toDatetime: unknown): boolean {
  if (dateRange === "Special Period" && fromDatetime && toDatetime) {
    const from = new Date(fromDatetime as string);
    const to = new Date(toDatetime as string);
    const diffMs = to.getTime() - from.getTime();
    return diffMs > 0 && diffMs < 24 * 60 * 60 * 1000;
  }
  return false;
}

router.get("/kpis", (req, res) => {
  const { dateRange } = req.query;
  let scale = 1.0;
  if (dateRange === "Last 7 Days") scale = 7;
  else if (dateRange === "Last 30 Days") scale = 30;
  else if (dateRange === "Special Period") scale = 3;

  const data = GetDashboardKpisResponse.parse({
    totalEmailsToday: Math.round(347 * scale),
    openEmails: Math.round(128 * (scale > 1 ? scale * 0.6 : 1)),
    delayedEmails: Math.round(43 * (scale > 1 ? scale * 0.5 : 1)),
    highPriorityEmails: Math.round(31 * (scale > 1 ? scale * 0.4 : 1)),
    emailsAtSlaRisk: Math.round(19 * (scale > 1 ? scale * 0.3 : 1)),
    resolvedToday: Math.round(204 * scale),
    escalatedCases: Math.round(7 * (scale > 1 ? scale * 0.2 : 1)),
    avgResponseTimeHours: +(3.4 * (scale > 1 ? 1.1 : 1)).toFixed(1),
    totalEmailsTodayChange: 12.4,
    openEmailsChange: -5.2,
    delayedEmailsChange: 8.7,
    highPriorityEmailsChange: -3.1,
    emailsAtSlaRiskChange: 14.5,
    resolvedTodayChange: 6.8,
    escalatedCasesChange: -28.6,
    avgResponseTimeChange: -11.2,
  });
  res.json(data);
});

router.get("/email-volume-trend", (req, res) => {
  const { dateRange, fromDatetime, toDatetime } = req.query;

  if (isSubDayPeriod(dateRange, fromDatetime, toDatetime)) {
    const hours = Array.from({ length: 24 }, (_, i) =>
      `${String(i).padStart(2, "0")}:00`
    );
    const totals = [12, 8, 5, 3, 2, 4, 11, 28, 45, 52, 48, 41, 38, 44, 50, 47, 39, 32, 25, 20, 18, 15, 14, 13];
    const supports = [8, 5, 3, 2, 1, 3, 7, 19, 32, 38, 35, 29, 26, 31, 36, 33, 27, 22, 17, 14, 12, 10, 9, 9];

    const data = GetEmailVolumeTrendResponse.parse(
      hours.map((date, i) => ({
        date,
        total: totals[i],
        support: supports[i],
        nonSupport: totals[i] - supports[i],
      }))
    );
    return res.json(data);
  }

  const dates = [
    "Mar 01", "Mar 02", "Mar 03", "Mar 04", "Mar 05", "Mar 06", "Mar 07",
    "Mar 08", "Mar 09", "Mar 10", "Mar 11", "Mar 12", "Mar 13", "Mar 14",
  ];
  const totals = [298, 312, 287, 341, 325, 295, 189, 208, 334, 358, 319, 347, 361, 347];
  const supports = [201, 218, 194, 247, 231, 198, 123, 145, 238, 264, 227, 251, 268, 247];

  const sliceCount = getDateSliceCount(dateRange, dates.length);

  const data = GetEmailVolumeTrendResponse.parse(
    dates.slice(-sliceCount).map((date, i) => {
      const idx = dates.length - sliceCount + i;
      return {
        date,
        total: totals[idx],
        support: supports[idx],
        nonSupport: totals[idx] - supports[idx],
      };
    })
  );
  res.json(data);
});

router.get("/open-vs-resolved", (req, res) => {
  const { dateRange } = req.query;
  const dates = [
    "Mar 01", "Mar 02", "Mar 03", "Mar 04", "Mar 05", "Mar 06", "Mar 07",
    "Mar 08", "Mar 09", "Mar 10", "Mar 11", "Mar 12", "Mar 13", "Mar 14",
  ];
  const opens = [142, 151, 138, 167, 155, 143, 98, 112, 158, 172, 148, 161, 175, 128];
  const resolved = [156, 161, 149, 174, 170, 152, 91, 133, 176, 186, 171, 190, 186, 219];

  const sliceCount = getDateSliceCount(dateRange, dates.length);

  const data = GetOpenVsResolvedTrendResponse.parse(
    dates.slice(-sliceCount).map((date, i) => {
      const idx = dates.length - sliceCount + i;
      return {
        date,
        open: opens[idx],
        resolved: resolved[idx],
      };
    })
  );
  res.json(data);
});

router.get("/delayed-by-category", (_req, res) => {
  const data = GetDelayedByCategoryResponse.parse([
    { category: "CRM Issue", count: 18 },
    { category: "Payment Issue", count: 14 },
    { category: "Order Failure", count: 12 },
    { category: "Complaint", count: 9 },
    { category: "Follow-up", count: 7 },
    { category: "Request", count: 5 },
    { category: "Other", count: 3 },
  ]);
  res.json(data);
});

router.get("/emails-by-priority", (_req, res) => {
  const data = GetEmailsByPriorityResponse.parse([
    { priority: "Critical", count: 12, color: "#ef4444" },
    { priority: "High", count: 31, color: "#f97316" },
    { priority: "Medium", count: 87, color: "#eab308" },
    { priority: "Low", count: 218, color: "#22c55e" },
  ]);
  res.json(data);
});

router.get("/emails-by-team", (_req, res) => {
  const data = GetEmailsByTeamResponse.parse([
    { team: "Operations", count: 89, resolved: 61 },
    { team: "Customer Support", count: 74, resolved: 58 },
    { team: "Technical", count: 62, resolved: 47 },
    { team: "Finance", count: 48, resolved: 39 },
    { team: "Logistics", count: 41, resolved: 32 },
    { team: "Sales", count: 33, resolved: 27 },
  ]);
  res.json(data);
});

router.get("/sla-distribution", (_req, res) => {
  const data = GetSlaDistributionResponse.parse([
    { status: "On Track", count: 189, color: "#22c55e" },
    { status: "Warning", count: 67, color: "#f97316" },
    { status: "At Risk", count: 43, color: "#ef4444" },
    { status: "Breached", count: 15, color: "#7f1d1d" },
    { status: "Resolved", count: 204, color: "#3b82f6" },
  ]);
  res.json(data);
});

router.get("/top-issue-categories", (_req, res) => {
  const data = GetTopIssueCategoriesResponse.parse([
    { category: "CRM Issue", count: 89 },
    { category: "Payment Issue", count: 74 },
    { category: "Order Failure", count: 62 },
    { category: "Complaint", count: 48 },
    { category: "Follow-up", count: 41 },
    { category: "Request", count: 33 },
  ]);
  res.json(data);
});

router.get("/root-cause-distribution", (_req, res) => {
  const data = GetRootCauseDistributionResponse.parse([
    { cause: "System Downtime", count: 67 },
    { cause: "Manual Error", count: 54 },
    { cause: "Integration Failure", count: 48 },
    { cause: "Staffing Gap", count: 39 },
    { cause: "Process Gap", count: 31 },
    { cause: "Third-party Delay", count: 28 },
    { cause: "Data Mismatch", count: 22 },
    { cause: "Unknown", count: 14 },
  ]);
  res.json(data);
});

router.get("/emails", (req, res) => {
  const emails = [
    {
      id: "EML-4821",
      subject: "Payment gateway failure blocking 300+ orders",
      aiSummary: "Customer reports complete payment gateway outage affecting all checkout transactions since 09:00. High business impact requiring immediate escalation.",
      category: "Payment Issue",
      type: "Request",
      priority: "Critical",
      owner: "Ahmed Al-Rashidi",
      team: "Technical",
      status: "In Progress",
      slaStatus: "At Risk",
      delayHours: 4.5,
      rootCause: "Integration Failure",
      createdTime: "2026-03-12T09:03:00Z",
      lastActionTime: "2026-03-12T12:47:00Z",
      mailbox: "support@ops.saqer.ai",
    },
    {
      id: "EML-4820",
      subject: "CRM sync failure: 1,200 customer records not updated",
      aiSummary: "Automated CRM synchronization has failed for the past 6 hours. Customer records from 1,200 accounts are out of sync with the main database.",
      category: "CRM Issue",
      type: "Information",
      priority: "High",
      owner: "Sara Al-Mansouri",
      team: "Operations",
      status: "Open",
      slaStatus: "Warning",
      delayHours: 6.2,
      rootCause: "System Downtime",
      createdTime: "2026-03-12T08:30:00Z",
      lastActionTime: "2026-03-12T11:15:00Z",
      mailbox: "crm@ops.saqer.ai",
    },
    {
      id: "EML-4819",
      subject: "Order #ORD-9921 stuck in processing for 18 hours",
      aiSummary: "Customer order stuck in processing state. Customer has sent 3 follow-up emails. Potential SLA breach within 2 hours if not resolved.",
      category: "Order Failure",
      type: "Request",
      priority: "High",
      owner: "Khalid Al-Zahrany",
      team: "Operations",
      status: "Delayed",
      slaStatus: "Breached",
      delayHours: 18.1,
      rootCause: "Manual Error",
      createdTime: "2026-03-11T17:45:00Z",
      lastActionTime: "2026-03-12T07:30:00Z",
      mailbox: "orders@ops.saqer.ai",
    },
    {
      id: "EML-4818",
      subject: "Complaint: Repeated billing error for premium account",
      aiSummary: "Premium enterprise customer reports third consecutive month of incorrect billing. Customer has threatened to escalate to management and contract review.",
      category: "Complaint",
      type: "Request",
      priority: "High",
      owner: "Noura Al-Otaibi",
      team: "Finance",
      status: "Open",
      slaStatus: "At Risk",
      delayHours: 9.3,
      rootCause: "Data Mismatch",
      createdTime: "2026-03-12T06:15:00Z",
      lastActionTime: "2026-03-12T10:00:00Z",
      mailbox: "billing@ops.saqer.ai",
    },
    {
      id: "EML-4817",
      subject: "Follow-up: API integration documentation request",
      aiSummary: "Partner requesting updated API documentation for v3.2 integration. Third follow-up on same request. Previous responses were incomplete.",
      category: "Follow-up",
      type: "Request",
      priority: "Medium",
      owner: "Faris Al-Ghamdi",
      team: "Technical",
      status: "In Progress",
      slaStatus: "Warning",
      delayHours: 2.8,
      rootCause: "Process Gap",
      createdTime: "2026-03-12T10:30:00Z",
      lastActionTime: "2026-03-12T12:15:00Z",
      mailbox: "partners@ops.saqer.ai",
    },
    {
      id: "EML-4816",
      subject: "Request: Account upgrade to Enterprise tier",
      aiSummary: "Existing business customer requesting upgrade to enterprise plan. High-value account with strong upsell potential. Requires sales team engagement.",
      category: "Request",
      type: "Request",
      priority: "Medium",
      owner: "Reem Al-Dosari",
      team: "Sales",
      status: "Open",
      slaStatus: "On Track",
      delayHours: 0.5,
      rootCause: "N/A",
      createdTime: "2026-03-12T11:00:00Z",
      lastActionTime: "2026-03-12T11:45:00Z",
      mailbox: "sales@ops.saqer.ai",
    },
    {
      id: "EML-4815",
      subject: "Logistics delay: Shipment #SHP-7782 overdue by 3 days",
      aiSummary: "Third-party logistics partner has failed to deliver shipment within agreed timeframe. Customer is premium tier and has expressed dissatisfaction.",
      category: "Order Failure",
      type: "Information",
      priority: "High",
      owner: "Tariq Al-Shehri",
      team: "Logistics",
      status: "Delayed",
      slaStatus: "Breached",
      delayHours: 72.0,
      rootCause: "Third-party Delay",
      createdTime: "2026-03-09T14:00:00Z",
      lastActionTime: "2026-03-12T09:00:00Z",
      mailbox: "logistics@ops.saqer.ai",
    },
    {
      id: "EML-4814",
      subject: "Customer complaint: App login issues on mobile",
      aiSummary: "Multiple customers reporting inability to log in through mobile app. Issue appears widespread and affecting iOS users on version 14+. Engineering escalation needed.",
      category: "CRM Issue",
      type: "Request",
      priority: "Critical",
      owner: "Ahmad Al-Harbi",
      team: "Technical",
      status: "In Progress",
      slaStatus: "At Risk",
      delayHours: 3.2,
      rootCause: "System Downtime",
      createdTime: "2026-03-12T09:45:00Z",
      lastActionTime: "2026-03-12T13:00:00Z",
      mailbox: "support@ops.saqer.ai",
    },
    {
      id: "EML-4813",
      subject: "Payment refund request: Transaction REF-4490 double charged",
      aiSummary: "Customer was double-charged for subscription renewal. Requesting immediate refund of duplicate payment. Account is in good standing with 3-year history.",
      category: "Payment Issue",
      type: "Request",
      priority: "Medium",
      owner: "Lena Al-Zahrani",
      team: "Finance",
      status: "Resolved",
      slaStatus: "On Track",
      delayHours: 0,
      rootCause: "Integration Failure",
      createdTime: "2026-03-12T08:00:00Z",
      lastActionTime: "2026-03-12T10:30:00Z",
      mailbox: "billing@ops.saqer.ai",
    },
    {
      id: "EML-4812",
      subject: "Request: Custom SLA configuration for enterprise client",
      aiSummary: "Enterprise client requesting custom SLA agreement with 2-hour response guarantee. Account value: SAR 480,000/year. Requires management approval.",
      category: "Request",
      type: "Request",
      priority: "Medium",
      owner: "Omar Al-Mutairi",
      team: "Sales",
      status: "Open",
      slaStatus: "On Track",
      delayHours: 1.1,
      rootCause: "N/A",
      createdTime: "2026-03-12T10:00:00Z",
      lastActionTime: "2026-03-12T11:30:00Z",
      mailbox: "enterprise@ops.saqer.ai",
    },
    {
      id: "EML-4811",
      subject: "CRM: Contact deduplication causing data loss",
      aiSummary: "Automated deduplication process merged incorrect contact records, resulting in potential data loss for 47 accounts. Requires immediate data audit and rollback.",
      category: "CRM Issue",
      type: "Information",
      priority: "Critical",
      owner: "Sara Al-Mansouri",
      team: "Operations",
      status: "In Progress",
      slaStatus: "Warning",
      delayHours: 1.8,
      rootCause: "System Downtime",
      createdTime: "2026-03-12T11:30:00Z",
      lastActionTime: "2026-03-12T13:10:00Z",
      mailbox: "crm@ops.saqer.ai",
    },
    {
      id: "EML-4810",
      subject: "Follow-up: Pending quotation for 500-seat license",
      aiSummary: "Prospect waiting for revised quotation submitted 5 days ago. High-value opportunity at risk. Competitor actively pursuing same account.",
      category: "Follow-up",
      type: "Request",
      priority: "High",
      owner: "Reem Al-Dosari",
      team: "Sales",
      status: "Delayed",
      slaStatus: "At Risk",
      delayHours: 12.5,
      rootCause: "Staffing Gap",
      createdTime: "2026-03-07T09:00:00Z",
      lastActionTime: "2026-03-11T16:00:00Z",
      mailbox: "sales@ops.saqer.ai",
    },
    {
      id: "EML-4809",
      subject: "System alert: Database replication lag exceeding 30 seconds",
      aiSummary: "Primary database replication to secondary instance has exceeded 30-second lag threshold for the past 45 minutes. Risk of data inconsistency during failover.",
      category: "CRM Issue",
      type: "Information",
      priority: "High",
      owner: "Faris Al-Ghamdi",
      team: "Technical",
      status: "Resolved",
      slaStatus: "On Track",
      delayHours: 0,
      rootCause: "System Downtime",
      createdTime: "2026-03-12T07:00:00Z",
      lastActionTime: "2026-03-12T09:45:00Z",
      mailbox: "alerts@ops.saqer.ai",
    },
    {
      id: "EML-4808",
      subject: "Complaint: Service desk unresponsive for 2 days",
      aiSummary: "Corporate client complaining that support tickets submitted 2 days ago have received no response. Multiple contacts attempted via email and phone.",
      category: "Complaint",
      type: "Request",
      priority: "High",
      owner: "Noura Al-Otaibi",
      team: "Customer Support",
      status: "Open",
      slaStatus: "Breached",
      delayHours: 48.0,
      rootCause: "Staffing Gap",
      createdTime: "2026-03-10T10:00:00Z",
      lastActionTime: "2026-03-12T08:00:00Z",
      mailbox: "support@ops.saqer.ai",
    },
    {
      id: "EML-4807",
      subject: "Request: Bulk data export for Q1 financial reporting",
      aiSummary: "Finance team requesting bulk data export with custom date range and specific field selections for Q1 audit reporting. Deadline: March 15.",
      category: "Request",
      type: "Request",
      priority: "Medium",
      owner: "Lena Al-Zahrani",
      team: "Finance",
      status: "In Progress",
      slaStatus: "On Track",
      delayHours: 0.3,
      rootCause: "N/A",
      createdTime: "2026-03-12T09:30:00Z",
      lastActionTime: "2026-03-12T12:00:00Z",
      mailbox: "finance@ops.saqer.ai",
    },
  ];

  let filtered = [...emails];

  const { category, priority, team, owner, status, slaStatus } = req.query;

  if (category && category !== "all") {
    filtered = filtered.filter((e) => e.category === category);
  }
  if (priority && priority !== "all") {
    filtered = filtered.filter((e) => e.priority === priority);
  }
  if (team && team !== "all") {
    filtered = filtered.filter((e) => e.team === team);
  }
  if (owner && owner !== "all") {
    filtered = filtered.filter((e) => e.owner === owner);
  }
  if (status && status !== "all") {
    filtered = filtered.filter((e) => e.status === status);
  }
  if (slaStatus && slaStatus !== "all") {
    filtered = filtered.filter((e) => e.slaStatus === slaStatus);
  }

  const data = GetEmailRecordsResponse.parse(filtered);
  res.json(data);
});

router.get("/ai-insights", (_req, res) => {
  const data = GetAiInsightsResponse.parse({
    mainBottleneck: "CRM integration failures are causing a cascade of delayed responses across 3 teams. The Operations and Technical teams are absorbing 62% of today's delayed email backlog due to an unresolved CRM sync issue that started at 08:30.",
    highDelayCategories: ["CRM Issue (avg 6.2h delay)", "Order Failure (avg 4.8h delay)", "Payment Issue (avg 4.1h delay)"],
    highBacklogTeams: ["Operations (28 open)", "Technical (21 open)", "Customer Support (18 open)"],
    likelyToEscalate: ["EML-4819: Order #ORD-9921 – SLA already breached, 18h delay", "EML-4808: Corporate complaint – 48h without response", "EML-4810: 500-seat license follow-up – competitor active"],
    suggestedFocusAreas: [
      "Prioritize CRM sync resolution to unblock 23 dependent tickets",
      "Reassign 8 unowned tickets in Customer Support to reduce Breached SLA count",
      "Assign dedicated owner to EML-4808 before client escalates to executive level",
      "Review Operations team capacity – current backlog 40% above weekly average",
    ],
    lastUpdated: new Date().toISOString(),
  });
  res.json(data);
});

export default router;
