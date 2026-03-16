import { pool } from "./index.js";

export async function createViews() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE OR REPLACE FUNCTION fn_pct_change(cur numeric, prev numeric)
      RETURNS numeric AS $$
      BEGIN
        IF prev = 0 THEN
          RETURN CASE WHEN cur > 0 THEN 100 ELSE 0 END;
        END IF;
        RETURN ROUND(((cur - prev) / prev) * 1000) / 10;
      END;
      $$ LANGUAGE plpgsql IMMUTABLE;
    `);

    await client.query(`
      CREATE OR REPLACE FUNCTION fn_dashboard_kpis(
        p_date_from timestamptz DEFAULT CURRENT_DATE,
        p_date_to timestamptz DEFAULT NULL,
        p_prev_from timestamptz DEFAULT (CURRENT_DATE - INTERVAL '1 day'),
        p_prev_to timestamptz DEFAULT CURRENT_DATE
      )
      RETURNS TABLE (
        total_emails bigint,
        open_emails bigint,
        delayed_emails bigint,
        high_priority_emails bigint,
        emails_at_sla_risk bigint,
        resolved_emails bigint,
        escalated_cases bigint,
        avg_response_time_hours numeric,
        total_emails_change numeric,
        open_emails_change numeric,
        delayed_emails_change numeric,
        high_priority_emails_change numeric,
        emails_at_sla_risk_change numeric,
        resolved_emails_change numeric,
        escalated_cases_change numeric,
        avg_response_time_change numeric
      ) AS $$
      DECLARE
        cur_total bigint;
        cur_open bigint;
        cur_delayed bigint;
        cur_high bigint;
        cur_sla bigint;
        cur_resolved bigint;
        cur_escalated bigint;
        cur_avg numeric;
        prv_total bigint;
        prv_open bigint;
        prv_delayed bigint;
        prv_high bigint;
        prv_sla bigint;
        prv_resolved bigint;
        prv_escalated bigint;
        prv_avg numeric;
      BEGIN
        SELECT
          COUNT(er.id),
          COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress')),
          COUNT(er.id) FILTER (WHERE es.name = 'Delayed'),
          COUNT(er.id) FILTER (WHERE p.level >= 3),
          COUNT(er.id) FILTER (WHERE sl.name IN ('At Risk','Breached')),
          COUNT(er.id) FILTER (WHERE es.name = 'Resolved'),
          COUNT(er.id) FILTER (WHERE er.escalation_level_id IS NOT NULL),
          COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (er.last_action_at - er.created_at)) / 3600.0)::numeric, 1), 0)
        INTO cur_total, cur_open, cur_delayed, cur_high, cur_sla, cur_resolved, cur_escalated, cur_avg
        FROM email_records er
        LEFT JOIN email_statuses es ON er.status_id = es.id
        LEFT JOIN priorities p ON er.priority_id = p.id
        LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
        WHERE er.created_at >= p_date_from
          AND (p_date_to IS NULL OR er.created_at <= p_date_to);

        SELECT
          COUNT(er.id),
          COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress')),
          COUNT(er.id) FILTER (WHERE es.name = 'Delayed'),
          COUNT(er.id) FILTER (WHERE p.level >= 3),
          COUNT(er.id) FILTER (WHERE sl.name IN ('At Risk','Breached')),
          COUNT(er.id) FILTER (WHERE es.name = 'Resolved'),
          COUNT(er.id) FILTER (WHERE er.escalation_level_id IS NOT NULL),
          COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (er.last_action_at - er.created_at)) / 3600.0)::numeric, 1), 0)
        INTO prv_total, prv_open, prv_delayed, prv_high, prv_sla, prv_resolved, prv_escalated, prv_avg
        FROM email_records er
        LEFT JOIN email_statuses es ON er.status_id = es.id
        LEFT JOIN priorities p ON er.priority_id = p.id
        LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
        WHERE er.created_at >= p_prev_from
          AND er.created_at < p_prev_to;

        RETURN QUERY SELECT
          cur_total, cur_open, cur_delayed, cur_high, cur_sla, cur_resolved, cur_escalated, cur_avg,
          fn_pct_change(cur_total, prv_total),
          fn_pct_change(cur_open, prv_open),
          fn_pct_change(cur_delayed, prv_delayed),
          fn_pct_change(cur_high, prv_high),
          fn_pct_change(cur_sla, prv_sla),
          fn_pct_change(cur_resolved, prv_resolved),
          fn_pct_change(cur_escalated, prv_escalated),
          fn_pct_change(cur_avg, prv_avg);
      END;
      $$ LANGUAGE plpgsql STABLE;
    `);

    await client.query(`DROP VIEW IF EXISTS v_dashboard_kpis`);
    await client.query(`
      CREATE OR REPLACE VIEW v_dashboard_kpis AS
      SELECT * FROM fn_dashboard_kpis();
    `);

    await client.query(`
      CREATE OR REPLACE VIEW v_team_overview AS
      SELECT
        t.id AS team_id,
        t.name AS team_name,
        s.name AS section_name,
        COUNT(er.id) AS total_emails,
        COUNT(er.id) FILTER (WHERE es.name IN ('Open','In Progress','Delayed')) AS open_count,
        COUNT(er.id) FILTER (WHERE es.name = 'Delayed') AS delayed_count,
        COUNT(er.id) FILTER (WHERE es.name = 'Resolved') AS resolved_count,
        COALESCE(MAX(el.level), 0) AS highest_escalation_level,
        COALESCE(
          (SELECT el2.name FROM escalation_levels el2
           WHERE el2.level = MAX(el.level)),
          'None'
        ) AS highest_escalation_name,
        COUNT(er.id) FILTER (
          WHERE el.level IS NOT NULL
            AND el.level = (
              SELECT MAX(el3.level) FROM email_records er3
              LEFT JOIN escalation_levels el3 ON er3.escalation_level_id = el3.id
              WHERE er3.team_id = t.id
            )
        ) AS highest_escalation_count,
        CASE
          WHEN COUNT(er.id) FILTER (WHERE sl.name = 'Breached') > 0 THEN 'critical'
          WHEN COUNT(er.id) FILTER (WHERE sl.name = 'At Risk') > 0 THEN 'warning'
          WHEN COUNT(er.id) FILTER (WHERE sl.name = 'Warning') > 0 THEN 'caution'
          ELSE 'healthy'
        END AS state,
        CASE
          WHEN COUNT(er.id) FILTER (WHERE sl.name = 'Breached') > 0 THEN '#ef4444'
          WHEN COUNT(er.id) FILTER (WHERE sl.name = 'At Risk') > 0 THEN '#f97316'
          WHEN COUNT(er.id) FILTER (WHERE sl.name = 'Warning') > 0 THEN '#eab308'
          ELSE '#22c55e'
        END AS color
      FROM teams t
      JOIN sections s ON t.section_id = s.id
      LEFT JOIN email_records er ON er.team_id = t.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN escalation_levels el ON er.escalation_level_id = el.id
      GROUP BY t.id, t.name, s.name;
    `);

    await client.query(`
      CREATE OR REPLACE VIEW v_email_volume_trend AS
      SELECT
        TO_CHAR(er.created_at, 'Mon DD') AS date_label,
        DATE_TRUNC('day', er.created_at)::date AS trend_date,
        COUNT(er.id) AS total,
        COUNT(er.id) FILTER (WHERE er.type = 'Request') AS support,
        COUNT(er.id) FILTER (WHERE er.type != 'Request' OR er.type IS NULL) AS non_support
      FROM email_records er
      GROUP BY DATE_TRUNC('day', er.created_at)::date, TO_CHAR(er.created_at, 'Mon DD')
      ORDER BY trend_date;
    `);

    await client.query(`
      CREATE OR REPLACE VIEW v_emails_by_escalation AS
      SELECT
        COALESCE(el.name, 'None') AS escalation_level,
        COALESCE(el.level, 0) AS level_order,
        COUNT(er.id) AS count
      FROM email_records er
      LEFT JOIN escalation_levels el ON er.escalation_level_id = el.id
      GROUP BY el.name, el.level
      ORDER BY COALESCE(el.level, 0);
    `);

    await client.query(`
      CREATE OR REPLACE VIEW v_delayed_by_category AS
      SELECT
        c.name AS category,
        COUNT(er.id) AS count
      FROM email_records er
      JOIN categories c ON er.category_id = c.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      WHERE es.name = 'Delayed' OR CAST(er.delay_hours AS numeric) > 2
      GROUP BY c.name
      ORDER BY count DESC;
    `);

    await client.query(`
      CREATE OR REPLACE VIEW v_needs_attention AS
      SELECT
        er.id,
        er.ref_code,
        er.subject,
        er.ai_summary,
        c.name AS category,
        p.name AS priority,
        es.name AS status,
        sl.name AS sla_status,
        er.delay_hours,
        t.name AS team,
        er.owner
      FROM email_records er
      LEFT JOIN categories c ON er.category_id = c.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN teams t ON er.team_id = t.id
      WHERE sl.name IN ('At Risk', 'Breached')
         OR CAST(er.delay_hours AS numeric) > 8
         OR p.level >= 4;
    `);

    await client.query(`
      CREATE OR REPLACE VIEW v_sla_warning AS
      SELECT
        er.id,
        er.ref_code,
        er.subject,
        sl.name AS sla_status,
        sl.color AS sla_color,
        er.delay_hours,
        t.name AS team,
        er.owner,
        er.created_at,
        er.last_action_at
      FROM email_records er
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN teams t ON er.team_id = t.id
      WHERE sl.name IN ('Warning', 'At Risk', 'Breached');
    `);

    console.log("Views created successfully!");
  } finally {
    client.release();
  }
}

if (process.argv[1]?.includes("views")) {
  createViews()
    .then(() => pool.end())
    .catch((err) => {
      console.error("Failed to create views:", err);
      process.exit(1);
    });
}
