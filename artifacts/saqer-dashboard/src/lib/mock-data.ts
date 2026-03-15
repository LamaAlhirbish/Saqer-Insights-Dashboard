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

export interface JourneyStep {
  team: string;
  action: string;
  durationHours: number;
  pendingHours: number;
  status: "Completed" | "In Progress" | "Pending" | "Delayed";
}

export interface ExtendedEmailRecord extends EmailRecord {
  escalationLevel: "GM" | "Director" | "VP" | "Section Manager";
  journey: JourneyStep[];
}

export interface TeamSummary {
  teamName: string;
  totalEmails: number;
  openEmails: number;
  delayedEmails: number;
  highPriorityEmails: number;
  emailsAtSlaRisk: number;
  resolvedEmails: number;
  escalatedEmails: number;
  avgResponseTimeHours: number;
  slaHealth: "Good" | "Warning" | "Critical";
  overallStatus: "Stable" | "Needs Attention" | "Critical";
}

export const MOCK_TEAM_SUMMARIES: TeamSummary[] = [
  {
    teamName: "CRM",
    totalEmails: 487,
    openEmails: 124,
    delayedEmails: 32,
    highPriorityEmails: 56,
    emailsAtSlaRisk: 18,
    resolvedEmails: 363,
    escalatedEmails: 7,
    avgResponseTimeHours: 2.4,
    slaHealth: "Warning",
    overallStatus: "Needs Attention",
  },
  {
    teamName: "APIM",
    totalEmails: 523,
    openEmails: 98,
    delayedEmails: 12,
    highPriorityEmails: 34,
    emailsAtSlaRisk: 8,
    resolvedEmails: 425,
    escalatedEmails: 3,
    avgResponseTimeHours: 1.2,
    slaHealth: "Good",
    overallStatus: "Stable",
  },
  {
    teamName: "ePayment",
    totalEmails: 442,
    openEmails: 120,
    delayedEmails: 20,
    highPriorityEmails: 38,
    emailsAtSlaRisk: 16,
    resolvedEmails: 322,
    escalatedEmails: 4,
    avgResponseTimeHours: 1.9,
    slaHealth: "Warning",
    overallStatus: "Needs Attention",
  },
];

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

export const MOCK_VOLUME_TREND: EmailVolumeTrendPoint[] = Array.from({ length: 12 }).map((_, i) => {
  const resolved = Math.floor(Math.random() * 60) + 40;
  const open = Math.floor(Math.random() * 30) + 10;
  const hour = 8 + i;
  const label = `${hour % 12 || 12}:00 ${hour < 12 ? "AM" : "PM"}`;
  return {
    date: label,
    total: resolved + open,
    support: resolved,
    nonSupport: open,
    open,
    resolved,
  };
});

export interface EscalationItem {
  name: string;
  count: number;
  color: string;
}

export const MOCK_ESCALATION: EscalationItem[] = [
  { name: "Normal", count: 820, color: "hsl(217 91% 60%)" },
  { name: "Section Manager", count: 245, color: "hsl(45 93% 55%)" },
  { name: "Director", count: 98, color: "hsl(35 90% 55%)" },
  { name: "GM", count: 42, color: "hsl(0 84% 60%)" },
  { name: "VP", count: 14, color: "hsl(280 70% 55%)" },
];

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
  { team: "CRM", count: 487, resolved: 363 },
  { team: "APIM", count: 523, resolved: 425 },
  { team: "ePayment", count: 442, resolved: 322 },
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

export const MOCK_EMAILS: ExtendedEmailRecord[] = [
  {
    id: "EM-9421",
    subject: "Urgent: Cannot access CRM dashboard after update",
    aiSummary: "User is locked out of CRM post-v2.4 update. Indicates critical operational block.",
    category: "CRM Integration",
    type: "Complaint",
    priority: "Critical",
    owner: "Sarah J.",
    team: "CRM",
    status: "Delayed",
    slaStatus: "At Risk",
    delayHours: 4.5,
    rootCause: "Database Sync",
    createdTime: "2024-05-14T08:22:00Z",
    lastActionTime: "2024-05-14T09:00:00Z",
    mailbox: "support@enterprise.com",
    escalationLevel: "VP",
    journey: [
      { team: "CRM", action: "Received & triaged", durationHours: 0.3, pendingHours: 0, status: "Completed" },
      { team: "CRM", action: "Initial investigation", durationHours: 1.0, pendingHours: 0.5, status: "Completed" },
      { team: "APIM", action: "API diagnostics escalated", durationHours: 1.5, pendingHours: 2.0, status: "Delayed" },
      { team: "CRM", action: "Awaiting fix deployment", durationHours: 0, pendingHours: 0.7, status: "In Progress" },
    ],
  },
  {
    id: "EM-9422",
    subject: "Payment failed multiple times for Invoice #9021",
    aiSummary: "Client attempted payment 3 times. Gateway rejected due to missing auth token.",
    category: "Payment Failed",
    type: "Issue",
    priority: "High",
    owner: "Michael T.",
    team: "ePayment",
    status: "In Progress",
    slaStatus: "Warning",
    delayHours: 1.2,
    rootCause: "Payment Gateway",
    createdTime: "2024-05-14T09:15:00Z",
    lastActionTime: "2024-05-14T10:10:00Z",
    mailbox: "billing@enterprise.com",
    escalationLevel: "Section Manager",
    journey: [
      { team: "ePayment", action: "Received & classified", durationHours: 0.2, pendingHours: 0, status: "Completed" },
      { team: "ePayment", action: "Gateway token validation", durationHours: 0.8, pendingHours: 0.3, status: "Completed" },
      { team: "APIM", action: "Auth service review", durationHours: 0.5, pendingHours: 0, status: "In Progress" },
    ],
  },
  {
    id: "EM-9423",
    subject: "طلب تصدير بيانات الربع الأول",
    aiSummary: "طلب تصدير يدوي لبيانات الربع الأول. إجراء قياسي، بدون عوائق.",
    category: "General Request",
    type: "Request",
    priority: "Low",
    owner: "Unassigned",
    team: "CRM",
    status: "Open",
    slaStatus: "On Track",
    delayHours: 0,
    rootCause: "N/A",
    createdTime: "2024-05-14T10:05:00Z",
    lastActionTime: "2024-05-14T10:05:00Z",
    mailbox: "support@enterprise.com",
    escalationLevel: "Section Manager",
    journey: [
      { team: "CRM", action: "Received & queued", durationHours: 0.1, pendingHours: 0, status: "Completed" },
      { team: "CRM", action: "Awaiting assignment", durationHours: 0, pendingHours: 0, status: "Pending" },
    ],
  },
  {
    id: "EM-9424",
    subject: "النظام بطيء جداً اليوم",
    aiSummary: "شكوى أداء عامة تتطابق مع نمط انقطاع API الأخير.",
    category: "System Performance",
    type: "Issue",
    priority: "High",
    owner: "Alex W.",
    team: "APIM",
    status: "Resolved",
    slaStatus: "On Track",
    delayHours: 0,
    rootCause: "API Outage",
    createdTime: "2024-05-14T07:30:00Z",
    lastActionTime: "2024-05-14T08:15:00Z",
    mailbox: "support@enterprise.com",
    escalationLevel: "Director",
    journey: [
      { team: "APIM", action: "Auto-classified by AI", durationHours: 0.1, pendingHours: 0, status: "Completed" },
      { team: "APIM", action: "Root cause identified", durationHours: 0.3, pendingHours: 0, status: "Completed" },
      { team: "APIM", action: "Fix applied & verified", durationHours: 0.4, pendingHours: 0, status: "Completed" },
    ],
  },
  {
    id: "EM-9425",
    subject: "تصعيد: تم تعليق الحساب بدون سبب",
    aiSummary: "تم تعليق حساب عميل رفيع المستوى تلقائياً. خطر كبير لفقدان العميل.",
    category: "Account Access",
    type: "Complaint",
    priority: "Critical",
    owner: "Elena M.",
    team: "ePayment",
    status: "Delayed",
    slaStatus: "Breached",
    delayHours: 8.5,
    rootCause: "Automated Fraud Flag",
    createdTime: "2024-05-13T22:10:00Z",
    lastActionTime: "2024-05-14T01:00:00Z",
    mailbox: "vip-support@enterprise.com",
    escalationLevel: "GM",
    journey: [
      { team: "ePayment", action: "Fraud alert triggered", durationHours: 0.1, pendingHours: 0, status: "Completed" },
      { team: "ePayment", action: "Account review", durationHours: 1.0, pendingHours: 3.0, status: "Completed" },
      { team: "CRM", action: "VIP client escalation", durationHours: 0.5, pendingHours: 4.0, status: "Delayed" },
      { team: "ePayment", action: "Awaiting GM approval", durationHours: 0, pendingHours: 0, status: "Pending" },
    ],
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
