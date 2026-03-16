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
import { pool } from "@workspace/db";
import type { Request } from "express";

const router: IRouter = Router();

interface FilterParams {
  conditions: string[];
  params: unknown[];
  paramIdx: number;
}

function buildDashboardFilters(query: Record<string, unknown>, req?: Request): FilterParams {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let paramIdx = 1;

  if (req?.user && !req.user.isAdmin && req.user.authorizedTeamIds.length > 0) {
    conditions.push(`er.team_id = ANY($${paramIdx++})`);
    params.push(req.user.authorizedTeamIds);
  } else if (req?.user && !req.user.isAdmin && req.user.authorizedTeamIds.length === 0) {
    conditions.push(`1 = 0`);
  }

  if (query.team && query.team !== "all") {
    conditions.push(`t.name = $${paramIdx++}`);
    params.push(query.team);
  }
  if (query.section && query.section !== "all") {
    conditions.push(`s.name = $${paramIdx++}`);
    params.push(query.section);
  }
  if (query.category && query.category !== "all") {
    conditions.push(`c.name = $${paramIdx++}`);
    params.push(query.category);
  }
  if (query.priority && query.priority !== "all") {
    conditions.push(`p.name = $${paramIdx++}`);
    params.push(query.priority);
  }
  if (query.status && query.status !== "all") {
    conditions.push(`es.name = $${paramIdx++}`);
    params.push(query.status);
  }
  if (query.slaStatus && query.slaStatus !== "all") {
    conditions.push(`sl.name = $${paramIdx++}`);
    params.push(query.slaStatus);
  }

  if (query.dateRange === "Last 7 Days") {
    conditions.push(`er.created_at >= (CURRENT_TIMESTAMP - INTERVAL '7 days')`);
  } else if (query.dateRange === "Last 30 Days") {
    conditions.push(`er.created_at >= (CURRENT_TIMESTAMP - INTERVAL '30 days')`);
  } else if (query.dateRange === "Special Period") {
    if (query.fromDatetime) {
      conditions.push(`er.created_at >= $${paramIdx++}`);
      params.push(query.fromDatetime);
    }
    if (query.toDatetime) {
      conditions.push(`er.created_at <= $${paramIdx++}`);
      params.push(query.toDatetime);
    }
  } else if (query.dateRange === "Today" || !query.dateRange) {
    conditions.push(`er.created_at >= CURRENT_DATE`);
  }

  return { conditions, params, paramIdx };
}


function getPreviousPeriodDateConditions(query: Record<string, unknown>): string[] {
  if (query.dateRange === "Last 7 Days") {
    return [
      `er.created_at >= (CURRENT_TIMESTAMP - INTERVAL '14 days')`,
      `er.created_at < (CURRENT_TIMESTAMP - INTERVAL '7 days')`,
    ];
  } else if (query.dateRange === "Last 30 Days") {
    return [
      `er.created_at >= (CURRENT_TIMESTAMP - INTERVAL '60 days')`,
      `er.created_at < (CURRENT_TIMESTAMP - INTERVAL '30 days')`,
    ];
  } else if (query.dateRange === "Today" || !query.dateRange) {
    return [
      `er.created_at >= (CURRENT_DATE - INTERVAL '1 day')`,
      `er.created_at < CURRENT_DATE`,
    ];
  }
  return [
    `er.created_at >= (CURRENT_DATE - INTERVAL '2 days')`,
    `er.created_at < (CURRENT_DATE - INTERVAL '1 day')`,
  ];
}


function whereClause(conditions: string[]): string {
  return conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
}

function isSubDayPeriod(query: Record<string, unknown>): boolean {
  if (query.dateRange === "Today" || !query.dateRange) return true;
  if (query.dateRange === "Special Period" && query.fromDatetime && query.toDatetime) {
    const from = new Date(query.fromDatetime as string);
    const to = new Date(query.toDatetime as string);
    const diffMs = to.getTime() - from.getTime();
    return diffMs > 0 && diffMs < 24 * 60 * 60 * 1000;
  }
  return false;
}

function getKpiDateParamsAsValues(query: Record<string, unknown>): {
  dateFrom: Date;
  dateTo: Date | null;
  prevFrom: Date;
  prevTo: Date;
} {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (query.dateRange === "Last 7 Days") {
    const dateFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return {
      dateFrom,
      dateTo: null,
      prevFrom: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
      prevTo: dateFrom,
    };
  } else if (query.dateRange === "Last 30 Days") {
    const dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return {
      dateFrom,
      dateTo: null,
      prevFrom: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
      prevTo: dateFrom,
    };
  } else if (query.dateRange === "Special Period" && query.fromDatetime && query.toDatetime) {
    const from = new Date(query.fromDatetime as string);
    const to = new Date(query.toDatetime as string);
    const durationMs = to.getTime() - from.getTime();
    return {
      dateFrom: from,
      dateTo: to,
      prevFrom: new Date(from.getTime() - durationMs),
      prevTo: from,
    };
  }
  return {
    dateFrom: todayStart,
    dateTo: null,
    prevFrom: new Date(todayStart.getTime() - 24 * 60 * 60 * 1000),
    prevTo: todayStart,
  };
}

function parseKpiRow(r: Record<string, unknown>) {
  return GetDashboardKpisResponse.parse({
    totalEmailsToday: Number(r.total_emails),
    openEmails: Number(r.open_emails),
    delayedEmails: Number(r.delayed_emails),
    highPriorityEmails: Number(r.high_priority_emails),
    emailsAtSlaRisk: Number(r.emails_at_sla_risk),
    resolvedToday: Number(r.resolved_emails),
    escalatedCases: Number(r.escalated_cases),
    avgResponseTimeHours: Number(r.avg_response_time_hours),
    totalEmailsTodayChange: Number(r.total_emails_change),
    openEmailsChange: Number(r.open_emails_change),
    delayedEmailsChange: Number(r.delayed_emails_change),
    highPriorityEmailsChange: Number(r.high_priority_emails_change),
    emailsAtSlaRiskChange: Number(r.emails_at_sla_risk_change),
    resolvedTodayChange: Number(r.resolved_emails_change),
    escalatedCasesChange: Number(r.escalated_cases_change),
    avgResponseTimeChange: Number(r.avg_response_time_change),
  });
}

router.get("/kpis", async (req, res) => {
  try {
    const query = req.query as Record<string, unknown>;
    const hasEntityFilters =
      (query.team && query.team !== "all") ||
      (query.section && query.section !== "all") ||
      (query.category && query.category !== "all") ||
      (query.priority && query.priority !== "all") ||
      (query.status && query.status !== "all") ||
      (query.slaStatus && query.slaStatus !== "all");

    const isAdmin = !req.user || req.user.isAdmin;
    if (!hasEntityFilters && isAdmin) {
      const dp = getKpiDateParamsAsValues(query);
      const result = await pool.query(
        `SELECT * FROM fn_dashboard_kpis($1, $2, $3, $4)`,
        [dp.dateFrom, dp.dateTo, dp.prevFrom, dp.prevTo]
      );
      return res.json(parseKpiRow(result.rows[0]));
    }

    const kpiJoins = `
      FROM email_records er
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
    `;
    const kpiAggFields = `
      COUNT(er.id) AS total_emails,
      COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress')) AS open_emails,
      COUNT(er.id) FILTER (WHERE es.name = 'Delayed') AS delayed_emails,
      COUNT(er.id) FILTER (WHERE p.level >= 3) AS high_priority_emails,
      COUNT(er.id) FILTER (WHERE sl.name IN ('At Risk','Breached')) AS emails_at_sla_risk,
      COUNT(er.id) FILTER (WHERE es.name = 'Resolved') AS resolved_emails,
      COUNT(er.id) FILTER (WHERE er.escalation_level_id IS NOT NULL) AS escalated_cases,
      COALESCE(
        ROUND(AVG(EXTRACT(EPOCH FROM (er.last_action_at - er.created_at)) / 3600.0)::numeric, 1),
        0
      ) AS avg_response_time_hours
    `;
    const filters = buildDashboardFilters(query, req);
    const curParamCount = filters.params.length;

    const prevDateConditions = getPreviousPeriodDateConditions(query);
    const prevConditions: string[] = [];
    const prevParams: unknown[] = [];
    let prevIdx = curParamCount + 1;

    if (req.user && !req.user.isAdmin && req.user.authorizedTeamIds.length > 0) {
      prevConditions.push(`er.team_id = ANY($${prevIdx++})`);
      prevParams.push(req.user.authorizedTeamIds);
    } else if (req.user && !req.user.isAdmin && req.user.authorizedTeamIds.length === 0) {
      prevConditions.push(`1 = 0`);
    }

    if (query.team && query.team !== "all") {
      prevConditions.push(`t.name = $${prevIdx++}`);
      prevParams.push(query.team);
    }
    if (query.section && query.section !== "all") {
      prevConditions.push(`s.name = $${prevIdx++}`);
      prevParams.push(query.section);
    }
    if (query.category && query.category !== "all") {
      prevConditions.push(`c.name = $${prevIdx++}`);
      prevParams.push(query.category);
    }
    if (query.priority && query.priority !== "all") {
      prevConditions.push(`p.name = $${prevIdx++}`);
      prevParams.push(query.priority);
    }
    if (query.status && query.status !== "all") {
      prevConditions.push(`es.name = $${prevIdx++}`);
      prevParams.push(query.status);
    }
    if (query.slaStatus && query.slaStatus !== "all") {
      prevConditions.push(`sl.name = $${prevIdx++}`);
      prevParams.push(query.slaStatus);
    }

    if (query.dateRange === "Special Period" && query.fromDatetime && query.toDatetime) {
      const from = new Date(query.fromDatetime as string);
      const to = new Date(query.toDatetime as string);
      const durationMs = to.getTime() - from.getTime();
      const prevTo = new Date(from.getTime());
      const prevFrom = new Date(from.getTime() - durationMs);
      prevConditions.push(`er.created_at >= $${prevIdx++}`);
      prevConditions.push(`er.created_at < $${prevIdx++}`);
      prevParams.push(prevFrom.toISOString(), prevTo.toISOString());
    } else {
      prevConditions.push(...prevDateConditions);
    }

    const result = await pool.query(
      `SELECT
        cur.total_emails, cur.open_emails, cur.delayed_emails,
        cur.high_priority_emails, cur.emails_at_sla_risk,
        cur.resolved_emails, cur.escalated_cases, cur.avg_response_time_hours,
        fn_pct_change(cur.total_emails, prv.total_emails) AS total_emails_change,
        fn_pct_change(cur.open_emails, prv.open_emails) AS open_emails_change,
        fn_pct_change(cur.delayed_emails, prv.delayed_emails) AS delayed_emails_change,
        fn_pct_change(cur.high_priority_emails, prv.high_priority_emails) AS high_priority_emails_change,
        fn_pct_change(cur.emails_at_sla_risk, prv.emails_at_sla_risk) AS emails_at_sla_risk_change,
        fn_pct_change(cur.resolved_emails, prv.resolved_emails) AS resolved_emails_change,
        fn_pct_change(cur.escalated_cases, prv.escalated_cases) AS escalated_cases_change,
        fn_pct_change(cur.avg_response_time_hours, prv.avg_response_time_hours) AS avg_response_time_change
      FROM (SELECT ${kpiAggFields} ${kpiJoins} ${whereClause(filters.conditions)}) cur,
           (SELECT ${kpiAggFields} ${kpiJoins} ${whereClause(prevConditions)}) prv`,
      [...filters.params, ...prevParams]
    );
    res.json(parseKpiRow(result.rows[0]));
  } catch (err) {
    console.error("Error fetching KPIs:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/email-volume-trend", async (req, res) => {
  try {
    const query = req.query as Record<string, unknown>;
    const filters = buildDashboardFilters(query, req);
    const wc = whereClause(filters.conditions);

    if (isSubDayPeriod(query)) {
      const result = await pool.query(
        `
        SELECT
          TO_CHAR(er.created_at, 'HH24:00') AS date_label,
          EXTRACT(HOUR FROM er.created_at)::int AS hour_val,
          COUNT(er.id) AS total,
          COUNT(er.id) FILTER (WHERE er.type = 'Request') AS support,
          COUNT(er.id) FILTER (WHERE er.type != 'Request' OR er.type IS NULL) AS non_support
        FROM email_records er
        LEFT JOIN teams t ON er.team_id = t.id
        LEFT JOIN sections s ON t.section_id = s.id
        LEFT JOIN categories c ON er.category_id = c.id
        LEFT JOIN priorities p ON er.priority_id = p.id
        LEFT JOIN email_statuses es ON er.status_id = es.id
        LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
        ${wc}
        GROUP BY EXTRACT(HOUR FROM er.created_at)::int, TO_CHAR(er.created_at, 'HH24:00')
        ORDER BY hour_val
        `,
        filters.params
      );

      const data = GetEmailVolumeTrendResponse.parse(
        result.rows.map((r) => ({
          date: r.date_label,
          total: Number(r.total),
          support: Number(r.support),
          nonSupport: Number(r.non_support),
        }))
      );
      return res.json(data);
    }

    const result = await pool.query(
      `
      SELECT
        TO_CHAR(er.created_at, 'Mon DD') AS date_label,
        DATE_TRUNC('day', er.created_at)::date AS trend_date,
        COUNT(er.id) AS total,
        COUNT(er.id) FILTER (WHERE er.type = 'Request') AS support,
        COUNT(er.id) FILTER (WHERE er.type != 'Request' OR er.type IS NULL) AS non_support
      FROM email_records er
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY DATE_TRUNC('day', er.created_at)::date, TO_CHAR(er.created_at, 'Mon DD')
      ORDER BY trend_date
      `,
      filters.params
    );

    const data = GetEmailVolumeTrendResponse.parse(
      result.rows.map((r) => ({
        date: r.date_label.trim(),
        total: Number(r.total),
        support: Number(r.support),
        nonSupport: Number(r.non_support),
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching email volume trend:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/open-vs-resolved", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const wc = whereClause(filters.conditions);

    const result = await pool.query(
      `
      SELECT
        TO_CHAR(er.created_at, 'Mon DD') AS date,
        COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress','Delayed')) AS open,
        COUNT(er.id) FILTER (WHERE es.name = 'Resolved') AS resolved
      FROM email_records er
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY DATE_TRUNC('day', er.created_at)::date, TO_CHAR(er.created_at, 'Mon DD')
      ORDER BY DATE_TRUNC('day', er.created_at)::date
      `,
      filters.params
    );

    const data = GetOpenVsResolvedTrendResponse.parse(
      result.rows.map((r) => ({
        date: r.date.trim(),
        open: Number(r.open),
        resolved: Number(r.resolved),
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching open vs resolved:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/delayed-by-category", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const extraConditions = [...filters.conditions];
    extraConditions.push(`(es.name = 'Delayed' OR CAST(er.delay_hours AS numeric) > 2)`);
    const wc = whereClause(extraConditions);

    const result = await pool.query(
      `
      SELECT c.name AS category, COUNT(er.id) AS count
      FROM email_records er
      JOIN categories c ON er.category_id = c.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY c.name
      ORDER BY count DESC
      `,
      filters.params
    );
    const data = GetDelayedByCategoryResponse.parse(
      result.rows.map((r) => ({ category: r.category, count: Number(r.count) }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching delayed by category:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

const ESCALATION_COLORS: Record<string, string> = {
  None: "hsl(217 91% 60%)",
  "Section Manager": "hsl(45 93% 55%)",
  Director: "hsl(35 90% 55%)",
  GM: "hsl(0 84% 60%)",
  VP: "hsl(280 70% 55%)",
};

router.get("/emails-by-escalation", async (req, res) => {
  try {
    const query = req.query as Record<string, unknown>;
    const filters = buildDashboardFilters(query, req);
    const wc = whereClause(filters.conditions);

    const result = await pool.query(
      `
      SELECT
        COALESCE(el.name, 'None') AS escalation_level,
        COALESCE(el.level, 0) AS level_order,
        COUNT(er.id) AS count
      FROM email_records er
      LEFT JOIN escalation_levels el ON er.escalation_level_id = el.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY el.name, el.level
      ORDER BY COALESCE(el.level, 0)
      `,
      filters.params
    );
    const data = result.rows.map((r) => ({
      name: r.escalation_level === "None" ? "Normal" : r.escalation_level,
      count: Number(r.count),
      color: ESCALATION_COLORS[r.escalation_level] || "hsl(217 91% 60%)",
    }));
    res.json(data);
  } catch (err) {
    console.error("Error fetching emails by escalation:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/emails-by-priority", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const wc = whereClause(filters.conditions);

    const result = await pool.query(
      `
      SELECT p.name AS priority, p.color, COUNT(er.id) AS count
      FROM email_records er
      JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY p.name, p.color, p.level
      ORDER BY p.level DESC
      `,
      filters.params
    );
    const data = GetEmailsByPriorityResponse.parse(
      result.rows.map((r) => ({
        priority: r.priority,
        count: Number(r.count),
        color: r.color,
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching emails by priority:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/emails-by-team", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const wc = whereClause(filters.conditions);

    const result = await pool.query(
      `
      SELECT
        t.name AS team,
        COUNT(er.id) AS count,
        COUNT(er.id) FILTER (WHERE es.name = 'Resolved') AS resolved
      FROM email_records er
      JOIN teams t ON er.team_id = t.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY t.name
      ORDER BY count DESC
      `,
      filters.params
    );
    const data = GetEmailsByTeamResponse.parse(
      result.rows.map((r) => ({
        team: r.team,
        count: Number(r.count),
        resolved: Number(r.resolved),
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching emails by team:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/sla-distribution", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const wc = whereClause(filters.conditions);

    const result = await pool.query(
      `
      SELECT sl.name AS status, sl.color, COUNT(er.id) AS count
      FROM email_records er
      JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      ${wc}
      GROUP BY sl.name, sl.color
      ORDER BY count DESC
      `,
      filters.params
    );
    const data = GetSlaDistributionResponse.parse(
      result.rows.map((r) => ({
        status: r.status,
        count: Number(r.count),
        color: r.color,
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching SLA distribution:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/top-issue-categories", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const wc = whereClause(filters.conditions);

    const result = await pool.query(
      `
      SELECT c.name AS category, COUNT(er.id) AS count
      FROM email_records er
      JOIN categories c ON er.category_id = c.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY c.name
      ORDER BY count DESC
      `,
      filters.params
    );
    const data = GetTopIssueCategoriesResponse.parse(
      result.rows.map((r) => ({
        category: r.category,
        count: Number(r.count),
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching top issue categories:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/root-cause-distribution", async (req, res) => {
  try {
    const filters = buildDashboardFilters(req.query as Record<string, unknown>, req);
    const extraConditions = [...filters.conditions];
    extraConditions.push(`er.root_cause IS NOT NULL`);
    extraConditions.push(`er.root_cause != 'N/A'`);
    const wc = whereClause(extraConditions);

    const result = await pool.query(
      `
      SELECT er.root_cause AS cause, COUNT(er.id) AS count
      FROM email_records er
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY er.root_cause
      ORDER BY count DESC
      `,
      filters.params
    );
    const data = GetRootCauseDistributionResponse.parse(
      result.rows.map((r) => ({
        cause: r.cause,
        count: Number(r.count),
      }))
    );
    res.json(data);
  } catch (err) {
    console.error("Error fetching root cause distribution:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/emails", async (req, res) => {
  try {
    const query = req.query as Record<string, unknown>;
    const filters = buildDashboardFilters(query, req);
    let { conditions, params, paramIdx } = filters;

    const { owner, mailbox } = req.query;
    if (owner && owner !== "all") {
      conditions.push(`er.owner = $${paramIdx++}`);
      params.push(owner);
    }
    if (mailbox && mailbox !== "all") {
      conditions.push(`er.mailbox = $${paramIdx++}`);
      params.push(mailbox);
    }

    const wc = whereClause(conditions);

    const result = await pool.query(
      `
      SELECT
        er.ref_code AS id,
        er.subject,
        COALESCE(er.ai_summary, '') AS ai_summary,
        COALESCE(c.name, '') AS category,
        COALESCE(er.type, '') AS type,
        COALESCE(p.name, '') AS priority,
        COALESCE(er.owner, '') AS owner,
        COALESCE(t.name, '') AS team,
        COALESCE(es.name, '') AS status,
        COALESCE(sl.name, '') AS sla_status,
        COALESCE(CAST(er.delay_hours AS float), 0) AS delay_hours,
        COALESCE(er.root_cause, '') AS root_cause,
        er.created_at,
        er.last_action_at,
        COALESCE(er.mailbox, '') AS mailbox,
        COALESCE(el.name, '') AS escalation_level
      FROM email_records er
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN escalation_levels el ON er.escalation_level_id = el.id
      ${wc}
      ORDER BY er.created_at DESC
      `,
      params
    );

    const data = result.rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      aiSummary: r.ai_summary,
      category: r.category,
      type: r.type,
      priority: r.priority,
      owner: r.owner,
      team: r.team,
      status: r.status,
      slaStatus: r.sla_status,
      delayHours: Number(r.delay_hours),
      rootCause: r.root_cause,
      createdTime: new Date(r.created_at).toISOString(),
      lastActionTime: new Date(r.last_action_at).toISOString(),
      mailbox: r.mailbox,
      escalationLevel: r.escalation_level || "-",
    }));
    res.json(data);
  } catch (err) {
    console.error("Error fetching emails:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/team-overview", async (req, res) => {
  try {
    const query = req.query as Record<string, unknown>;
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (req.user && !req.user.isAdmin && req.user.authorizedTeamIds.length > 0) {
      conditions.push(`er.team_id = ANY($${paramIdx++})`);
      params.push(req.user.authorizedTeamIds);
    } else if (req.user && !req.user.isAdmin && req.user.authorizedTeamIds.length === 0) {
      conditions.push(`1 = 0`);
    }

    if (query.section && query.section !== "all") {
      conditions.push(`s.name = $${paramIdx++}`);
      params.push(query.section);
    }
    if (query.team && query.team !== "all" && query.team !== "All Teams") {
      conditions.push(`t.name = $${paramIdx++}`);
      params.push(query.team);
    }
    if (query.dateRange === "Last 7 Days") {
      conditions.push(`er.created_at >= (CURRENT_TIMESTAMP - INTERVAL '7 days')`);
    } else if (query.dateRange === "Last 30 Days") {
      conditions.push(`er.created_at >= (CURRENT_TIMESTAMP - INTERVAL '30 days')`);
    } else if (query.dateRange === "Special Period") {
      if (query.fromDatetime) {
        conditions.push(`er.created_at >= $${paramIdx++}`);
        params.push(query.fromDatetime);
      }
      if (query.toDatetime) {
        conditions.push(`er.created_at <= $${paramIdx++}`);
        params.push(query.toDatetime);
      }
    } else {
      conditions.push(`er.created_at >= CURRENT_DATE`);
    }

    const wc = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `
      SELECT
        t.name AS team_name,
        COUNT(er.id) AS total_emails,
        COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress')) AS open_emails,
        COUNT(er.id) FILTER (WHERE es.name = 'Delayed') AS delayed_emails,
        COUNT(er.id) FILTER (WHERE p.level >= 3) AS high_priority_emails,
        COUNT(er.id) FILTER (WHERE sl.name IN ('At Risk','Breached')) AS emails_at_sla_risk,
        COUNT(er.id) FILTER (WHERE es.name = 'Resolved') AS resolved_emails,
        COUNT(er.id) FILTER (WHERE er.escalation_level_id IS NOT NULL) AS escalated_emails,
        COALESCE(
          ROUND(AVG(EXTRACT(EPOCH FROM (er.last_action_at - er.created_at)) / 3600.0)::numeric, 1),
          0
        ) AS avg_response_time_hours
      FROM email_records er
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY t.name
      ORDER BY t.name
      `,
      params
    );

    const escalationResult = await pool.query(
      `
      SELECT
        t.name AS team_name,
        el.name AS escalation_level,
        el.level AS escalation_order,
        COUNT(er.id) AS esc_count
      FROM email_records er
      JOIN teams t ON er.team_id = t.id
      JOIN escalation_levels el ON er.escalation_level_id = el.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      ${wc}
      GROUP BY t.name, el.name, el.level
      ORDER BY t.name, el.level DESC
      `,
      params
    );

    const escalationMap: Record<string, { level: string; count: number }> = {};
    for (const row of escalationResult.rows) {
      if (!escalationMap[row.team_name]) {
        escalationMap[row.team_name] = { level: row.escalation_level, count: Number(row.esc_count) };
      }
    }

    const data = result.rows.map((r) => {
      const total = Number(r.total_emails);
      const delayed = Number(r.delayed_emails);
      const slaRisk = Number(r.emails_at_sla_risk);
      const escalated = Number(r.escalated_emails);
      const delayRate = total > 0 ? delayed / total : 0;
      const slaRate = total > 0 ? slaRisk / total : 0;

      let slaHealth = "Good";
      if (slaRate > 0.15 || delayRate > 0.15) slaHealth = "Critical";
      else if (slaRate > 0.05 || delayRate > 0.05) slaHealth = "Warning";

      let overallStatus = "Stable";
      if (slaHealth === "Critical" || escalated > 5) overallStatus = "Critical";
      else if (slaHealth === "Warning" || escalated > 2) overallStatus = "Needs Attention";

      const esc = escalationMap[r.team_name];

      return {
        teamName: r.team_name,
        totalEmails: total,
        openEmails: Number(r.open_emails),
        delayedEmails: delayed,
        highPriorityEmails: Number(r.high_priority_emails),
        emailsAtSlaRisk: slaRisk,
        resolvedEmails: Number(r.resolved_emails),
        escalatedEmails: escalated,
        avgResponseTimeHours: Number(r.avg_response_time_hours),
        slaHealth,
        overallStatus,
        highestEscalationLevel: esc ? esc.level : "-",
        highestEscalationCount: esc ? esc.count : 0,
      };
    });

    res.json(data);
  } catch (err) {
    console.error("Error fetching team overview:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/ai-insights", async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = !user || user.isAdmin;
    const teamIds = user?.authorizedTeamIds ?? [];

    let needsAttention;
    let delayedCats;
    let teamBacklog;

    if (isAdmin) {
      needsAttention = await pool.query(`
        SELECT ref_code, subject, sla_status, delay_hours, team
        FROM v_needs_attention
        ORDER BY CAST(delay_hours AS numeric) DESC
        LIMIT 5
      `);
      delayedCats = await pool.query(`
        SELECT category, count FROM v_delayed_by_category ORDER BY count DESC LIMIT 3
      `);
      teamBacklog = await pool.query(`
        SELECT team_name, open_count FROM v_team_overview ORDER BY open_count DESC LIMIT 3
      `);
    } else if (teamIds.length > 0) {
      needsAttention = await pool.query(`
        SELECT er.ref_code, er.subject, COALESCE(sl.name,'') AS sla_status,
               COALESCE(CAST(er.delay_hours AS text),'0') AS delay_hours, COALESCE(t.name,'') AS team
        FROM email_records er
        LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
        LEFT JOIN teams t ON er.team_id = t.id
        LEFT JOIN email_statuses es ON er.status_id = es.id
        WHERE er.team_id = ANY($1) AND es.name != 'Resolved'
        ORDER BY CAST(er.delay_hours AS numeric) DESC NULLS LAST
        LIMIT 5
      `, [teamIds]);
      delayedCats = await pool.query(`
        SELECT c.name AS category, COUNT(er.id) AS count
        FROM email_records er
        JOIN categories c ON er.category_id = c.id
        LEFT JOIN email_statuses es ON er.status_id = es.id
        WHERE er.team_id = ANY($1) AND (es.name = 'Delayed' OR CAST(er.delay_hours AS numeric) > 2)
        GROUP BY c.name ORDER BY count DESC LIMIT 3
      `, [teamIds]);
      teamBacklog = await pool.query(`
        SELECT t.name AS team_name, COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress')) AS open_count
        FROM email_records er
        JOIN teams t ON er.team_id = t.id
        LEFT JOIN email_statuses es ON er.status_id = es.id
        WHERE er.team_id = ANY($1)
        GROUP BY t.name ORDER BY open_count DESC LIMIT 3
      `, [teamIds]);
    } else {
      needsAttention = { rows: [] };
      delayedCats = { rows: [] };
      teamBacklog = { rows: [] };
    }

    const data = GetAiInsightsResponse.parse({
      mainBottleneck:
        teamBacklog.rows.length > 0
          ? `${teamBacklog.rows[0].team_name} team has the highest backlog with ${teamBacklog.rows[0].open_count} open emails. ` +
            (delayedCats.rows.length > 0
              ? `Top delayed category: ${delayedCats.rows[0].category} (${delayedCats.rows[0].count} delayed).`
              : "No delayed categories found.")
          : "No team backlog data available.",
      highDelayCategories: delayedCats.rows.map(
        (r) => `${r.category} (${r.count} delayed)`
      ),
      highBacklogTeams: teamBacklog.rows.map(
        (r) => `${r.team_name} (${r.open_count} open)`
      ),
      likelyToEscalate: needsAttention.rows.map(
        (r) =>
          `${r.ref_code}: ${r.subject.substring(0, 60)} – ${r.sla_status}, ${Number(r.delay_hours).toFixed(1)}h delay`
      ),
      suggestedFocusAreas: [
        ...(teamBacklog.rows.length > 0
          ? [`Review ${teamBacklog.rows[0].team_name} team capacity – highest backlog`]
          : []),
        ...(delayedCats.rows.length > 0
          ? [`Prioritize ${delayedCats.rows[0].category} resolution to reduce delays`]
          : []),
        ...(needsAttention.rows.length > 0
          ? [`Address ${needsAttention.rows.length} emails needing immediate attention`]
          : []),
        "Monitor SLA warning emails to prevent escalations",
      ],
      lastUpdated: new Date().toISOString(),
    });
    res.json(data);
  } catch (err) {
    console.error("Error fetching AI insights:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/emails/search", async (req, res) => {
  try {
    const q = (req.query.q as string || "").trim();
    if (!q) {
      return res.json([]);
    }

    const result = await pool.query(
      `
      SELECT
        er.ref_code AS id,
        er.subject,
        COALESCE(er.ai_summary, '') AS ai_summary,
        COALESCE(c.name, '') AS category,
        COALESCE(er.type, '') AS type,
        COALESCE(p.name, '') AS priority,
        COALESCE(er.owner, '') AS owner,
        COALESCE(t.name, '') AS team,
        COALESCE(es.name, '') AS status,
        COALESCE(sl.name, '') AS sla_status,
        COALESCE(CAST(er.delay_hours AS float), 0) AS delay_hours,
        COALESCE(er.root_cause, '') AS root_cause,
        er.created_at,
        er.last_action_at,
        COALESCE(er.mailbox, '') AS mailbox,
        COALESCE(el.name, '') AS escalation_level
      FROM email_records er
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN escalation_levels el ON er.escalation_level_id = el.id
      WHERE
        er.ref_code ILIKE $1
        OR er.subject ILIKE $1
        OR er.mailbox ILIKE $1
        OR er.ai_summary ILIKE $1
      ORDER BY er.created_at DESC
      LIMIT 20
      `,
      [`%${q}%`]
    );

    const data = result.rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      aiSummary: r.ai_summary,
      category: r.category,
      type: r.type,
      priority: r.priority,
      owner: r.owner,
      team: r.team,
      status: r.status,
      slaStatus: r.sla_status,
      delayHours: Number(r.delay_hours),
      rootCause: r.root_cause,
      createdTime: new Date(r.created_at).toISOString(),
      lastActionTime: new Date(r.last_action_at).toISOString(),
      mailbox: r.mailbox,
      escalationLevel: r.escalation_level || "-",
    }));
    res.json(data);
  } catch (err) {
    console.error("Error searching emails:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
