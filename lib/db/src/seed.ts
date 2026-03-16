import { db, pool } from "./index.js";
import {
  sections,
  teams,
  escalationLevels,
  emailStatuses,
  priorities,
  slaLevels,
  categories,
  users,
  emailRecords,
} from "./schema/index.js";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  const [cuso] = await db
    .insert(sections)
    .values([{ name: "CUSO" }])
    .returning();

  const [crm, apim, ePayment] = await db
    .insert(teams)
    .values([
      {
        name: "CRM",
        sectionId: cuso.id,
        mailboxEmail: "crm@ops.saqer.ai",
      },
      {
        name: "APIM",
        sectionId: cuso.id,
        mailboxEmail: "apim@ops.saqer.ai",
      },
      {
        name: "ePayment",
        sectionId: cuso.id,
        mailboxEmail: "epayment@ops.saqer.ai",
      },
    ])
    .returning();

  const escalationRows = await db.insert(escalationLevels).values([
    { name: "Section Manager", level: 1 },
    { name: "Director", level: 2 },
    { name: "GM", level: 3 },
    { name: "VP", level: 4 },
  ]).returning();
  const escalationMap = Object.fromEntries(escalationRows.map((e) => [e.name, e.id]));

  const statusRows = await db
    .insert(emailStatuses)
    .values([
      { name: "Open" },
      { name: "In Progress" },
      { name: "Delayed" },
      { name: "Resolved" },
      { name: "Closed" },
    ])
    .returning();
  const statusMap = Object.fromEntries(statusRows.map((s) => [s.name, s.id]));

  const priorityRows = await db
    .insert(priorities)
    .values([
      { name: "Critical", color: "#ef4444", level: 4 },
      { name: "High", color: "#f97316", level: 3 },
      { name: "Medium", color: "#eab308", level: 2 },
      { name: "Low", color: "#22c55e", level: 1 },
    ])
    .returning();
  const priorityMap = Object.fromEntries(
    priorityRows.map((p) => [p.name, p.id])
  );

  const slaRows = await db
    .insert(slaLevels)
    .values([
      { name: "On Track", color: "#22c55e", maxResponseHours: "24" },
      { name: "Warning", color: "#f97316", maxResponseHours: "12" },
      { name: "At Risk", color: "#ef4444", maxResponseHours: "6" },
      { name: "Breached", color: "#7f1d1d", maxResponseHours: "2" },
      { name: "Resolved", color: "#3b82f6", maxResponseHours: null },
    ])
    .returning();
  const slaMap = Object.fromEntries(slaRows.map((s) => [s.name, s.id]));

  const categoryRows = await db
    .insert(categories)
    .values([
      { name: "CRM Issue" },
      { name: "Payment Issue" },
      { name: "Order Failure" },
      { name: "Complaint" },
      { name: "Follow-up" },
      { name: "Request" },
      { name: "Other" },
    ])
    .returning();
  const categoryMap = Object.fromEntries(
    categoryRows.map((c) => [c.name, c.id])
  );

  const adminPassword = process.env["ADMIN_SEED_PASSWORD"];
  if (!adminPassword) {
    throw new Error("ADMIN_SEED_PASSWORD environment variable is required for seeding.");
  }
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await db.insert(users).values([
    {
      username: "admin",
      email: "admin@saqer.ai",
      passwordHash,
      fullName: "System Admin",
      role: "admin",
      isActive: true,
    },
  ]);

  const emailData = [
    {
      refCode: "EML-4821",
      subject: "Payment gateway failure blocking 300+ orders",
      aiSummary:
        "Customer reports complete payment gateway outage affecting all checkout transactions since 09:00. High business impact requiring immediate escalation.",
      categoryId: categoryMap["Payment Issue"],
      type: "Request",
      priorityId: priorityMap["Critical"],
      owner: "Ahmed Al-Rashidi",
      teamId: ePayment.id,
      statusId: statusMap["In Progress"],
      slaLevelId: slaMap["At Risk"],
      escalationLevelId: escalationMap["Director"],
      delayHours: "4.5",
      rootCause: "Integration Failure",
      mailbox: "epayment@ops.saqer.ai",
      createdAt: new Date("2026-03-12T09:03:00Z"),
      lastActionAt: new Date("2026-03-12T12:47:00Z"),
    },
    {
      refCode: "EML-4820",
      subject: "CRM sync failure: 1,200 customer records not updated",
      aiSummary:
        "Automated CRM synchronization has failed for the past 6 hours. Customer records from 1,200 accounts are out of sync with the main database.",
      categoryId: categoryMap["CRM Issue"],
      type: "Information",
      priorityId: priorityMap["High"],
      owner: "Sara Al-Mansouri",
      teamId: crm.id,
      statusId: statusMap["Open"],
      slaLevelId: slaMap["Warning"],
      escalationLevelId: escalationMap["Section Manager"],
      delayHours: "6.2",
      rootCause: "System Downtime",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-12T08:30:00Z"),
      lastActionAt: new Date("2026-03-12T11:15:00Z"),
    },
    {
      refCode: "EML-4819",
      subject: "Order #ORD-9921 stuck in processing for 18 hours",
      aiSummary:
        "Customer order stuck in processing state. Customer has sent 3 follow-up emails. Potential SLA breach within 2 hours if not resolved.",
      categoryId: categoryMap["Order Failure"],
      type: "Request",
      priorityId: priorityMap["High"],
      owner: "Khalid Al-Zahrany",
      teamId: crm.id,
      statusId: statusMap["Delayed"],
      slaLevelId: slaMap["Breached"],
      escalationLevelId: escalationMap["GM"],
      delayHours: "18.1",
      rootCause: "Manual Error",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-11T17:45:00Z"),
      lastActionAt: new Date("2026-03-12T07:30:00Z"),
    },
    {
      refCode: "EML-4818",
      subject: "Complaint: Repeated billing error for premium account",
      aiSummary:
        "Premium enterprise customer reports third consecutive month of incorrect billing. Customer has threatened to escalate to management and contract review.",
      categoryId: categoryMap["Complaint"],
      type: "Request",
      priorityId: priorityMap["High"],
      owner: "Noura Al-Otaibi",
      teamId: ePayment.id,
      statusId: statusMap["Open"],
      slaLevelId: slaMap["At Risk"],
      escalationLevelId: escalationMap["Section Manager"],
      delayHours: "9.3",
      rootCause: "Data Mismatch",
      mailbox: "epayment@ops.saqer.ai",
      createdAt: new Date("2026-03-12T06:15:00Z"),
      lastActionAt: new Date("2026-03-12T10:00:00Z"),
    },
    {
      refCode: "EML-4817",
      subject: "Follow-up: API integration documentation request",
      aiSummary:
        "Partner requesting updated API documentation for v3.2 integration. Third follow-up on same request. Previous responses were incomplete.",
      categoryId: categoryMap["Follow-up"],
      type: "Request",
      priorityId: priorityMap["Medium"],
      owner: "Faris Al-Ghamdi",
      teamId: apim.id,
      statusId: statusMap["In Progress"],
      slaLevelId: slaMap["Warning"],
      delayHours: "2.8",
      rootCause: "Process Gap",
      mailbox: "apim@ops.saqer.ai",
      createdAt: new Date("2026-03-12T10:30:00Z"),
      lastActionAt: new Date("2026-03-12T12:15:00Z"),
    },
    {
      refCode: "EML-4816",
      subject: "Request: Account upgrade to Enterprise tier",
      aiSummary:
        "Existing business customer requesting upgrade to enterprise plan. High-value account with strong upsell potential. Requires sales team engagement.",
      categoryId: categoryMap["Request"],
      type: "Request",
      priorityId: priorityMap["Medium"],
      owner: "Reem Al-Dosari",
      teamId: crm.id,
      statusId: statusMap["Open"],
      slaLevelId: slaMap["On Track"],
      delayHours: "0.5",
      rootCause: "N/A",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-12T11:00:00Z"),
      lastActionAt: new Date("2026-03-12T11:45:00Z"),
    },
    {
      refCode: "EML-4815",
      subject: "Logistics delay: Shipment #SHP-7782 overdue by 3 days",
      aiSummary:
        "Third-party logistics partner has failed to deliver shipment within agreed timeframe. Customer is premium tier and has expressed dissatisfaction.",
      categoryId: categoryMap["Order Failure"],
      type: "Information",
      priorityId: priorityMap["High"],
      owner: "Tariq Al-Shehri",
      teamId: apim.id,
      statusId: statusMap["Delayed"],
      slaLevelId: slaMap["Breached"],
      escalationLevelId: escalationMap["VP"],
      delayHours: "72.0",
      rootCause: "Third-party Delay",
      mailbox: "apim@ops.saqer.ai",
      createdAt: new Date("2026-03-09T14:00:00Z"),
      lastActionAt: new Date("2026-03-12T09:00:00Z"),
    },
    {
      refCode: "EML-4814",
      subject: "Customer complaint: App login issues on mobile",
      aiSummary:
        "Multiple customers reporting inability to log in through mobile app. Issue appears widespread and affecting iOS users on version 14+. Engineering escalation needed.",
      categoryId: categoryMap["CRM Issue"],
      type: "Request",
      priorityId: priorityMap["Critical"],
      owner: "Ahmad Al-Harbi",
      teamId: crm.id,
      statusId: statusMap["In Progress"],
      slaLevelId: slaMap["At Risk"],
      escalationLevelId: escalationMap["Director"],
      delayHours: "3.2",
      rootCause: "System Downtime",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-12T09:45:00Z"),
      lastActionAt: new Date("2026-03-12T13:00:00Z"),
    },
    {
      refCode: "EML-4813",
      subject: "Payment refund request: Transaction REF-4490 double charged",
      aiSummary:
        "Customer was double-charged for subscription renewal. Requesting immediate refund of duplicate payment. Account is in good standing with 3-year history.",
      categoryId: categoryMap["Payment Issue"],
      type: "Request",
      priorityId: priorityMap["Medium"],
      owner: "Lena Al-Zahrani",
      teamId: ePayment.id,
      statusId: statusMap["Resolved"],
      slaLevelId: slaMap["On Track"],
      delayHours: "0",
      rootCause: "Integration Failure",
      mailbox: "epayment@ops.saqer.ai",
      createdAt: new Date("2026-03-12T08:00:00Z"),
      lastActionAt: new Date("2026-03-12T10:30:00Z"),
    },
    {
      refCode: "EML-4812",
      subject: "Request: Custom SLA configuration for enterprise client",
      aiSummary:
        "Enterprise client requesting custom SLA agreement with 2-hour response guarantee. Account value: SAR 480,000/year. Requires management approval.",
      categoryId: categoryMap["Request"],
      type: "Request",
      priorityId: priorityMap["Medium"],
      owner: "Omar Al-Mutairi",
      teamId: crm.id,
      statusId: statusMap["Open"],
      slaLevelId: slaMap["On Track"],
      delayHours: "1.1",
      rootCause: "N/A",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-12T10:00:00Z"),
      lastActionAt: new Date("2026-03-12T11:30:00Z"),
    },
    {
      refCode: "EML-4811",
      subject: "CRM: Contact deduplication causing data loss",
      aiSummary:
        "Automated deduplication process merged incorrect contact records, resulting in potential data loss for 47 accounts. Requires immediate data audit and rollback.",
      categoryId: categoryMap["CRM Issue"],
      type: "Information",
      priorityId: priorityMap["Critical"],
      owner: "Sara Al-Mansouri",
      teamId: crm.id,
      statusId: statusMap["In Progress"],
      slaLevelId: slaMap["Warning"],
      escalationLevelId: escalationMap["Section Manager"],
      delayHours: "1.8",
      rootCause: "System Downtime",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-12T11:30:00Z"),
      lastActionAt: new Date("2026-03-12T13:10:00Z"),
    },
    {
      refCode: "EML-4810",
      subject: "Follow-up: Pending quotation for 500-seat license",
      aiSummary:
        "Prospect waiting for revised quotation submitted 5 days ago. High-value opportunity at risk. Competitor actively pursuing same account.",
      categoryId: categoryMap["Follow-up"],
      type: "Request",
      priorityId: priorityMap["High"],
      owner: "Reem Al-Dosari",
      teamId: crm.id,
      statusId: statusMap["Delayed"],
      slaLevelId: slaMap["At Risk"],
      delayHours: "12.5",
      rootCause: "Staffing Gap",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-07T09:00:00Z"),
      lastActionAt: new Date("2026-03-11T16:00:00Z"),
    },
    {
      refCode: "EML-4809",
      subject: "System alert: Database replication lag exceeding 30 seconds",
      aiSummary:
        "Primary database replication to secondary instance has exceeded 30-second lag threshold for the past 45 minutes. Risk of data inconsistency during failover.",
      categoryId: categoryMap["CRM Issue"],
      type: "Information",
      priorityId: priorityMap["High"],
      owner: "Faris Al-Ghamdi",
      teamId: apim.id,
      statusId: statusMap["Resolved"],
      slaLevelId: slaMap["On Track"],
      delayHours: "0",
      rootCause: "System Downtime",
      mailbox: "apim@ops.saqer.ai",
      createdAt: new Date("2026-03-12T07:00:00Z"),
      lastActionAt: new Date("2026-03-12T09:45:00Z"),
    },
    {
      refCode: "EML-4808",
      subject: "Complaint: Service desk unresponsive for 2 days",
      aiSummary:
        "Corporate client complaining that support tickets submitted 2 days ago have received no response. Multiple contacts attempted via email and phone.",
      categoryId: categoryMap["Complaint"],
      type: "Request",
      priorityId: priorityMap["High"],
      owner: "Noura Al-Otaibi",
      teamId: crm.id,
      statusId: statusMap["Open"],
      slaLevelId: slaMap["Breached"],
      delayHours: "48.0",
      rootCause: "Staffing Gap",
      mailbox: "crm@ops.saqer.ai",
      createdAt: new Date("2026-03-10T10:00:00Z"),
      lastActionAt: new Date("2026-03-12T08:00:00Z"),
    },
    {
      refCode: "EML-4807",
      subject: "Request: Bulk data export for Q1 financial reporting",
      aiSummary:
        "Finance team requesting bulk data export with custom date range and specific field selections for Q1 audit reporting. Deadline: March 15.",
      categoryId: categoryMap["Request"],
      type: "Request",
      priorityId: priorityMap["Medium"],
      owner: "Lena Al-Zahrani",
      teamId: ePayment.id,
      statusId: statusMap["In Progress"],
      slaLevelId: slaMap["On Track"],
      delayHours: "0.3",
      rootCause: "N/A",
      mailbox: "epayment@ops.saqer.ai",
      createdAt: new Date("2026-03-12T09:30:00Z"),
      lastActionAt: new Date("2026-03-12T12:00:00Z"),
    },
  ];

  await db.insert(emailRecords).values(emailData);

  console.log("Seed complete!");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
