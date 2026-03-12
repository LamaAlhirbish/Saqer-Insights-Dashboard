import { 
  DashboardKpis, 
  EmailVolumeTrendPoint, 
  OpenVsResolvedPoint, 
  CategoryCount, 
  PriorityCount, 
  TeamCount, 
  SlaDistributionItem, 
  RootCauseItem, 
  EmailRecord, 
  AiInsights 
} from "@workspace/api-client-react";

export const MOCK_KPIS: DashboardKpis = {
  totalEmailsToday: 1452,
  openEmails: 342,
  delayedEmails: 64,
  highPriorityEmails: 128,
  emailsAtSlaRisk: 42,
  resolvedToday: 1110,
  escalatedCases: 14,
  avgResponseTimeHours: 1.8,
  totalEmailsTodayChange: 12.5,
  openEmailsChange: -5.2,
  delayedEmailsChange: -18.4,
  highPriorityEmailsChange: 4.1,
  emailsAtSlaRiskChange: -8.7,
  resolvedTodayChange: 15.3,
  escalatedCasesChange: -22.0,
  avgResponseTimeChange: -15.5
};

export const MOCK_VOLUME_TREND: EmailVolumeTrendPoint[] = Array.from({ length: 14 }).map((_, i) => ({
  date: new Date(Date.now() - (13 - i) * 86400000).toISOString().split('T')[0],
  total: Math.floor(Math.random() * 500) + 1000,
  support: Math.floor(Math.random() * 300) + 700,
  nonSupport: Math.floor(Math.random() * 200) + 300,
}));

export const MOCK_OPEN_VS_RESOLVED: OpenVsResolvedPoint[] = Array.from({ length: 14 }).map((_, i) => ({
  date: new Date(Date.now() - (13 - i) * 86400000).toISOString().split('T')[0],
  open: Math.floor(Math.random() * 200) + 200,
  resolved: Math.floor(Math.random() * 300) + 800,
}));

export const MOCK_DELAYED_BY_CATEGORY: CategoryCount[] = [
  { category: "CRM Integration", count: 28 },
  { category: "Payment Failed", count: 18 },
  { category: "Order Dispute", count: 12 },
  { category: "Account Access", count: 4 },
  { category: "General Request", count: 2 },
];

export const MOCK_PRIORITY: PriorityCount[] = [
  { priority: "Critical", count: 45, color: "hsl(0 84% 60%)" },
  { priority: "High", count: 83, color: "hsl(35 90% 55%)" },
  { priority: "Medium", count: 154, color: "hsl(217 91% 60%)" },
  { priority: "Low", count: 60, color: "hsl(140 70% 50%)" },
];

export const MOCK_TEAMS: TeamCount[] = [
  { team: "L1 Support", count: 450, resolved: 380 },
  { team: "L2 Support", count: 180, resolved: 140 },
  { team: "Billing", count: 120, resolved: 110 },
  { team: "Technical", count: 85, resolved: 65 },
  { team: "Account Mgmt", count: 60, resolved: 55 },
];

export const MOCK_SLA: SlaDistributionItem[] = [
  { status: "On Track", count: 215, color: "hsl(140 70% 50%)" },
  { status: "Warning", count: 85, color: "hsl(45 93% 55%)" },
  { status: "At Risk", count: 42, color: "hsl(0 84% 60%)" },
];

export const MOCK_ROOT_CAUSE: RootCauseItem[] = [
  { cause: "API Outage", count: 45 },
  { cause: "User Error", count: 32 },
  { cause: "Database Sync", count: 28 },
  { cause: "Payment Gateway", count: 15 },
];

export const MOCK_EMAILS: EmailRecord[] = [
  {
    id: "EM-9421",
    subject: "Urgent: Cannot access CRM dashboard after update",
    aiSummary: "User is locked out of CRM post-v2.4 update. Indicates critical operational block.",
    category: "CRM Integration",
    type: "Complaint",
    priority: "Critical",
    owner: "Sarah J.",
    team: "L2 Support",
    status: "Delayed",
    slaStatus: "At Risk",
    delayHours: 4.5,
    rootCause: "Database Sync",
    createdTime: "2024-05-14T08:22:00Z",
    lastActionTime: "2024-05-14T09:00:00Z",
    mailbox: "support@enterprise.com",
  },
  {
    id: "EM-9422",
    subject: "Payment failed multiple times for Invoice #9021",
    aiSummary: "Client attempted payment 3 times. Gateway rejected due to missing auth token.",
    category: "Payment Failed",
    type: "Issue",
    priority: "High",
    owner: "Michael T.",
    team: "Billing",
    status: "In Progress",
    slaStatus: "Warning",
    delayHours: 1.2,
    rootCause: "Payment Gateway",
    createdTime: "2024-05-14T09:15:00Z",
    lastActionTime: "2024-05-14T10:10:00Z",
    mailbox: "billing@enterprise.com",
  },
  {
    id: "EM-9423",
    subject: "Need bulk export of Q1 analytics",
    aiSummary: "Requesting manual export of Q1 data. Standard procedure, no blockages.",
    category: "General Request",
    type: "Request",
    priority: "Low",
    owner: "Unassigned",
    team: "L1 Support",
    status: "Open",
    slaStatus: "On Track",
    delayHours: 0,
    rootCause: "N/A",
    createdTime: "2024-05-14T10:05:00Z",
    lastActionTime: "2024-05-14T10:05:00Z",
    mailbox: "support@enterprise.com",
  },
  {
    id: "EM-9424",
    subject: "System extremely slow today",
    aiSummary: "General performance complaint matching recent API outage pattern.",
    category: "System Performance",
    type: "Issue",
    priority: "High",
    owner: "Alex W.",
    team: "Technical",
    status: "Resolved",
    slaStatus: "On Track",
    delayHours: 0,
    rootCause: "API Outage",
    createdTime: "2024-05-14T07:30:00Z",
    lastActionTime: "2024-05-14T08:15:00Z",
    mailbox: "support@enterprise.com",
  },
  {
    id: "EM-9425",
    subject: "Escalation: Account suspended without reason",
    aiSummary: "High profile client account suspended automatically. High risk of churn.",
    category: "Account Access",
    type: "Complaint",
    priority: "Critical",
    owner: "Elena M.",
    team: "Account Mgmt",
    status: "Delayed",
    slaStatus: "Breached",
    delayHours: 8.5,
    rootCause: "Automated Fraud Flag",
    createdTime: "2024-05-13T22:10:00Z",
    lastActionTime: "2024-05-14T01:00:00Z",
    mailbox: "vip-support@enterprise.com",
  }
];

export const MOCK_AI_INSIGHTS: AiInsights = {
  mainBottleneck: "CRM Integration queries assigned to L2 Support are experiencing a 4.5hr average delay due to an undocumented breaking change in the v2.4 update.",
  highDelayCategories: ["CRM Integration", "Account Access"],
  highBacklogTeams: ["L2 Support", "Technical"],
  likelyToEscalate: ["EM-9425 (VIP Account)", "EM-9421 (CRM Block)"],
  suggestedFocusAreas: [
    "Reassign 3 L1 agents to triage L2 CRM tickets",
    "Publish emergency hotfix documentation for v2.4",
    "Temporarily halt automated fraud suspensions"
  ],
  lastUpdated: new Date().toISOString()
};
