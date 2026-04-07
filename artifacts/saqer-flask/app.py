"""
Saqer AI – Flask Backend
Run: python app.py
Requires: pip install -r requirements.txt
"""
import os
import re
import jwt
import bcrypt
from datetime import datetime, timedelta, timezone
from functools import wraps
from dotenv import load_dotenv
from flask import Flask, request, jsonify, send_from_directory, make_response
from flask_cors import CORS
import mysql.connector
from mysql.connector import pooling as mysql_pooling

load_dotenv()

# ─────────────────────────── App Setup ───────────────────────────

import decimal
from flask.json.provider import DefaultJSONProvider

class _JSONProvider(DefaultJSONProvider):
    @staticmethod
    def default(o):
        if isinstance(o, decimal.Decimal):
            return float(o)
        if isinstance(o, (datetime,)):
            return o.isoformat()
        return DefaultJSONProvider.default(o)

app = Flask(__name__, static_folder="static", static_url_path="")
app.json_provider_class = _JSONProvider
app.json = _JSONProvider(app)
CORS(app, supports_credentials=True, origins=os.getenv("CORS_ORIGINS", "*").split(","))

JWT_SECRET = os.getenv("JWT_SECRET", "change-this-secret")
JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "24"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))

# ─────────────────────────── DB Pool ─────────────────────────────

_db_pool = None

def get_pool():
    global _db_pool
    if _db_pool is None:
        _db_pool = mysql_pooling.MySQLConnectionPool(
            pool_name="saqer_pool",
            pool_size=10,
            pool_reset_session=True,
            host=os.getenv("MYSQL_HOST", "localhost"),
            port=int(os.getenv("MYSQL_PORT", "3306")),
            user=os.getenv("MYSQL_USER", "root"),
            password=os.getenv("MYSQL_PASSWORD", ""),
            database=os.getenv("MYSQL_DATABASE", "saqer_ai"),
            charset="utf8mb4",
            use_unicode=True,
            autocommit=True,
            connection_timeout=30,
        )
    return _db_pool


def db_query(sql, params=None, fetchone=False):
    conn = get_pool().get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(sql, params or ())
        return cursor.fetchone() if fetchone else cursor.fetchall()
    finally:
        cursor.close()
        conn.close()


def db_execute(sql, params=None):
    conn = get_pool().get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(sql, params or ())
        conn.commit()
        return cursor.lastrowid
    finally:
        cursor.close()
        conn.close()


# ─────────────────────────── Auth Helpers ────────────────────────

def create_token(user: dict) -> str:
    payload = {
        "id": user["id"],
        "email": user["email"],
        "username": user["username"],
        "fullName": user.get("full_name") or "",
        "isAdmin": bool(user.get("is_admin")),
        "canManageUsers": bool(user.get("can_manage_users")),
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRES_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def get_current_user():
    token = request.cookies.get("auth_token")
    if not token:
        return None
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except Exception:
        return None


def auth_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Unauthorized"}), 401
        request.current_user = user
        return f(*args, **kwargs)
    return decorated


def get_authorized_team_ids(user_id: int):
    rows = db_query("SELECT team_id FROM user_team_access WHERE user_id = %s", (user_id,))
    return [r["team_id"] for r in rows]


# ─────────────────────────── Filter Builder ──────────────────────

STANDARD_JOINS = """
  LEFT JOIN teams t ON er.team_id = t.id
  LEFT JOIN sections s ON t.section_id = s.id
  LEFT JOIN categories c ON er.category_id = c.id
  LEFT JOIN priorities p ON er.priority_id = p.id
  LEFT JOIN email_statuses es ON er.status_id = es.id
  LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
"""


def build_filters(args: dict, user: dict):
    """Returns (where_clause, params_list)"""
    conditions, params = [], []

    if user and not user.get("isAdmin"):
        team_ids = get_authorized_team_ids(user["id"])
        if team_ids:
            placeholders = ",".join(["%s"] * len(team_ids))
            conditions.append(f"er.team_id IN ({placeholders})")
            params.extend(team_ids)
        else:
            conditions.append("1=0")

    team = args.get("team", "")
    section = args.get("section", "")
    category = args.get("category", "")
    priority = args.get("priority", "")
    status = args.get("status", "")
    sla_status = args.get("slaStatus", "")

    if team and team not in ("all", "All Teams"):
        conditions.append("t.name = %s"); params.append(team)
    if section and section not in ("all", "All Sections"):
        conditions.append("s.name = %s"); params.append(section)
    if category and category not in ("all", "All Categories"):
        conditions.append("c.name = %s"); params.append(category)
    if priority and priority not in ("all", "All Priorities"):
        conditions.append("p.name = %s"); params.append(priority)
    if status and status not in ("all", "All Statuses"):
        conditions.append("es.name = %s"); params.append(status)
    if sla_status and sla_status not in ("all", "All SLAs"):
        conditions.append("sl.name = %s"); params.append(sla_status)

    date_range = args.get("dateRange", "Today")
    if date_range == "Last 7 Days":
        conditions.append("er.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)")
    elif date_range == "Last 30 Days":
        conditions.append("er.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")
    elif date_range == "Special Period":
        from_dt = args.get("fromDatetime", "")
        to_dt = args.get("toDatetime", "")
        if from_dt:
            conditions.append("er.created_at >= %s"); params.append(from_dt)
        if to_dt:
            conditions.append("er.created_at <= %s"); params.append(to_dt)
    else:
        conditions.append("er.created_at >= CURDATE()")

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    return where, params


def prev_period_conditions(args: dict):
    date_range = args.get("dateRange", "Today")
    if date_range == "Last 7 Days":
        return "er.created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND er.created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)"
    if date_range == "Last 30 Days":
        return "er.created_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND er.created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)"
    if date_range == "Special Period":
        from_dt = args.get("fromDatetime")
        to_dt = args.get("toDatetime")
        if from_dt and to_dt:
            from_ts = datetime.fromisoformat(from_dt)
            to_ts = datetime.fromisoformat(to_dt)
            dur = to_ts - from_ts
            prev_from = from_ts - dur
            return f"er.created_at >= '{prev_from.isoformat()}' AND er.created_at < '{from_ts.isoformat()}'"
    return "er.created_at >= DATE_SUB(CURDATE(), INTERVAL 1 DAY) AND er.created_at < CURDATE()"


def is_sub_day(args: dict) -> bool:
    dr = args.get("dateRange", "Today")
    if dr == "Today":
        return True
    if dr == "Special Period":
        from_dt = args.get("fromDatetime")
        to_dt = args.get("toDatetime")
        if from_dt and to_dt:
            diff = (datetime.fromisoformat(to_dt) - datetime.fromisoformat(from_dt)).total_seconds()
            return 0 < diff < 86400
    return False


def pct_change(cur, prev):
    if prev == 0:
        return 100 if cur > 0 else 0
    return round((cur - prev) / prev * 100, 1)


# ═══════════════════════════════════════════════════════
#   API ROUTES
# ═══════════════════════════════════════════════════════

# ── Health ──────────────────────────────────────────────

@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "timestamp": datetime.utcnow().isoformat()})


# ── Auth ────────────────────────────────────────────────

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    user = db_query(
        "SELECT * FROM users WHERE LOWER(email) = %s AND is_active = TRUE",
        (email,), fetchone=True
    )
    if not user:
        return jsonify({"error": "Invalid credentials"}), 401

    try:
        if not bcrypt.checkpw(password.encode(), user["password_hash"].encode()):
            return jsonify({"error": "Invalid credentials"}), 401
    except Exception:
        return jsonify({"error": "Invalid credentials"}), 401

    token = create_token(user)
    resp = make_response(jsonify({
        "user": {
            "id": user["id"],
            "email": user["email"],
            "fullName": user["full_name"] or "",
            "isAdmin": bool(user["is_admin"]),
            "canManageUsers": bool(user["can_manage_users"]),
        }
    }))
    resp.set_cookie(
        "auth_token", token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="Lax",
        max_age=JWT_EXPIRES_HOURS * 3600
    )
    return resp


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    resp = make_response(jsonify({"ok": True}))
    resp.delete_cookie("auth_token")
    return resp


@app.route("/api/auth/me")
@auth_required
def me():
    u = request.current_user
    rows = db_query(
        """SELECT uta.team_id, t.name AS team_name
           FROM user_team_access uta
           JOIN teams t ON t.id = uta.team_id
           WHERE uta.user_id = %s""",
        (u["id"],)
    )
    return jsonify({
        "id": u["id"],
        "email": u["email"],
        "fullName": u.get("fullName") or "",
        "isAdmin": u.get("isAdmin", False),
        "canManageUsers": u.get("canManageUsers", False),
        "authorizedTeamIds": [r["team_id"] for r in rows],
        "authorizedTeamNames": [r["team_name"] for r in rows],
    })


# ── Filter Options ──────────────────────────────────────

@app.route("/api/filter-options")
@auth_required
def filter_options():
    u = request.current_user
    is_admin = u.get("isAdmin", False)

    categories = db_query("SELECT id, name FROM categories ORDER BY name")
    priorities = db_query("SELECT id, name, color FROM priorities ORDER BY level ASC")
    statuses = db_query("SELECT id, name FROM email_statuses ORDER BY id")
    sla_levels = db_query("SELECT id, name, color FROM sla_levels ORDER BY id")

    if is_admin:
        teams = db_query("SELECT id, name FROM teams ORDER BY name")
        sections = db_query("SELECT id, name FROM sections ORDER BY name")
    else:
        teams = db_query(
            """SELECT t.id, t.name FROM teams t
               JOIN user_team_access uta ON uta.team_id = t.id AND uta.user_id = %s
               ORDER BY t.name""",
            (u["id"],)
        )
        sections = db_query(
            """SELECT DISTINCT s.id, s.name FROM sections s
               JOIN user_team_access uta ON uta.section_id = s.id AND uta.user_id = %s
               ORDER BY s.name""",
            (u["id"],)
        )

    return jsonify({
        "categories": categories,
        "priorities": priorities,
        "statuses": statuses,
        "slaLevels": sla_levels,
        "teams": teams,
        "sections": sections,
    })


# ── KPIs ────────────────────────────────────────────────

@app.route("/api/dashboard/kpis")
@auth_required
def kpis():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    kpi_sql = f"""
      SELECT
        COUNT(er.id) AS total_emails,
        SUM(CASE WHEN es.name IN ('Open','In Progress') THEN 1 ELSE 0 END) AS open_emails,
        SUM(CASE WHEN es.name = 'Delayed' THEN 1 ELSE 0 END) AS delayed_emails,
        SUM(CASE WHEN p.level <= 2 THEN 1 ELSE 0 END) AS high_priority_emails,
        SUM(CASE WHEN sl.name IN ('At Risk','Breached') THEN 1 ELSE 0 END) AS emails_at_sla_risk,
        SUM(CASE WHEN es.name = 'Resolved' THEN 1 ELSE 0 END) AS resolved_emails,
        SUM(CASE WHEN er.escalation_level_id IS NOT NULL THEN 1 ELSE 0 END) AS escalated_cases,
        COALESCE(ROUND(AVG(TIMESTAMPDIFF(SECOND, er.created_at, er.last_action_at)) / 3600.0, 1), 0) AS avg_response_time_hours
      FROM email_records er
      {STANDARD_JOINS}
      {where}
    """

    prev_cond = prev_period_conditions(args)
    prev_where_parts = []
    if u and not u.get("isAdmin"):
        team_ids = get_authorized_team_ids(u["id"])
        if team_ids:
            ph = ",".join(["%s"] * len(team_ids))
            prev_where_parts.append(f"er.team_id IN ({ph})")
    prev_where_parts.append(prev_cond)
    prev_where = "WHERE " + " AND ".join(prev_where_parts)

    # prev_where only has team_id IN (...) + hardcoded date – no other params
    if u and not u.get("isAdmin"):
        team_ids = get_authorized_team_ids(u["id"])
        prev_params = team_ids  # only auth param; date cond is hardcoded string
    else:
        prev_params = []

    prev_sql = f"""
      SELECT
        COUNT(er.id) AS total_emails,
        SUM(CASE WHEN es.name IN ('Open','In Progress') THEN 1 ELSE 0 END) AS open_emails,
        SUM(CASE WHEN es.name = 'Delayed' THEN 1 ELSE 0 END) AS delayed_emails,
        SUM(CASE WHEN p.level <= 2 THEN 1 ELSE 0 END) AS high_priority_emails,
        SUM(CASE WHEN sl.name IN ('At Risk','Breached') THEN 1 ELSE 0 END) AS emails_at_sla_risk,
        SUM(CASE WHEN es.name = 'Resolved' THEN 1 ELSE 0 END) AS resolved_emails,
        SUM(CASE WHEN er.escalation_level_id IS NOT NULL THEN 1 ELSE 0 END) AS escalated_cases,
        COALESCE(ROUND(AVG(TIMESTAMPDIFF(SECOND, er.created_at, er.last_action_at)) / 3600.0, 1), 0) AS avg_response_time_hours
      FROM email_records er
      {STANDARD_JOINS}
      {prev_where}
    """

    cur = db_query(kpi_sql, params, fetchone=True) or {}
    prv = db_query(prev_sql, prev_params, fetchone=True) or {}

    def n(v): return float(v or 0)

    return jsonify({
        "totalEmailsToday":       n(cur.get("total_emails")),
        "openEmails":             n(cur.get("open_emails")),
        "delayedEmails":          n(cur.get("delayed_emails")),
        "highPriorityEmails":     n(cur.get("high_priority_emails")),
        "emailsAtSlaRisk":        n(cur.get("emails_at_sla_risk")),
        "resolvedToday":          n(cur.get("resolved_emails")),
        "escalatedCases":         n(cur.get("escalated_cases")),
        "avgResponseTimeHours":   n(cur.get("avg_response_time_hours")),
        "totalEmailsTodayChange": pct_change(n(cur.get("total_emails")),   n(prv.get("total_emails"))),
        "openEmailsChange":       pct_change(n(cur.get("open_emails")),     n(prv.get("open_emails"))),
        "delayedEmailsChange":    pct_change(n(cur.get("delayed_emails")),  n(prv.get("delayed_emails"))),
        "highPriorityEmailsChange": pct_change(n(cur.get("high_priority_emails")), n(prv.get("high_priority_emails"))),
        "emailsAtSlaRiskChange":  pct_change(n(cur.get("emails_at_sla_risk")), n(prv.get("emails_at_sla_risk"))),
        "resolvedTodayChange":    pct_change(n(cur.get("resolved_emails")), n(prv.get("resolved_emails"))),
        "escalatedCasesChange":   pct_change(n(cur.get("escalated_cases")), n(prv.get("escalated_cases"))),
        "avgResponseTimeChange":  pct_change(n(cur.get("avg_response_time_hours")), n(prv.get("avg_response_time_hours"))),
    })


# ── Email Volume Trend ──────────────────────────────────

@app.route("/api/dashboard/email-volume-trend")
@auth_required
def email_volume_trend():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    if is_sub_day(args):
        sql = f"""
          SELECT DATE_FORMAT(er.created_at, '%H:00') AS date_label,
                 HOUR(er.created_at) AS hour_val,
                 COUNT(er.id) AS total,
                 SUM(CASE WHEN er.type = 'Request' THEN 1 ELSE 0 END) AS support,
                 SUM(CASE WHEN er.type != 'Request' OR er.type IS NULL THEN 1 ELSE 0 END) AS non_support
          FROM email_records er {STANDARD_JOINS} {where}
          GROUP BY HOUR(er.created_at), DATE_FORMAT(er.created_at, '%H:00')
          ORDER BY hour_val
        """
    else:
        sql = f"""
          SELECT DATE_FORMAT(er.created_at, '%b %d') AS date_label,
                 DATE(er.created_at) AS trend_date,
                 COUNT(er.id) AS total,
                 SUM(CASE WHEN er.type = 'Request' THEN 1 ELSE 0 END) AS support,
                 SUM(CASE WHEN er.type != 'Request' OR er.type IS NULL THEN 1 ELSE 0 END) AS non_support
          FROM email_records er {STANDARD_JOINS} {where}
          GROUP BY DATE(er.created_at), DATE_FORMAT(er.created_at, '%b %d')
          ORDER BY trend_date
        """

    rows = db_query(sql, params)
    return jsonify([{
        "date": r["date_label"],
        "total": int(r["total"]),
        "open": int(r["non_support"]),
        "resolved": int(r["support"]),
        "nonSupport": int(r["non_support"]),
        "support": int(r["support"]),
    } for r in rows])


# ── Open vs Resolved ────────────────────────────────────

@app.route("/api/dashboard/open-vs-resolved")
@auth_required
def open_vs_resolved():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    sql = f"""
      SELECT DATE_FORMAT(er.created_at, '%b %d') AS date_label,
             DATE(er.created_at) AS trend_date,
             SUM(CASE WHEN es.name IN ('Open','In Progress','Delayed') THEN 1 ELSE 0 END) AS open_c,
             SUM(CASE WHEN es.name = 'Resolved' THEN 1 ELSE 0 END) AS resolved_c
      FROM email_records er {STANDARD_JOINS} {where}
      GROUP BY DATE(er.created_at), DATE_FORMAT(er.created_at, '%b %d')
      ORDER BY trend_date
    """
    rows = db_query(sql, params)
    return jsonify([{
        "date": r["date_label"],
        "open": int(r["open_c"]),
        "resolved": int(r["resolved_c"]),
    } for r in rows])


# ── Delayed by Category ─────────────────────────────────

@app.route("/api/dashboard/delayed-by-category")
@auth_required
def delayed_by_category():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)
    extra = " AND (es.name = 'Delayed' OR er.delay_hours > 2)"
    where_ext = (where + extra) if where else ("WHERE" + extra)

    sql = f"""
      SELECT c.name AS category, COUNT(er.id) AS count
      FROM email_records er
      JOIN categories c ON er.category_id = c.id {STANDARD_JOINS} {where_ext}
      GROUP BY c.name ORDER BY count DESC
    """
    rows = db_query(sql, params)
    return jsonify([{"category": r["category"], "count": int(r["count"])} for r in rows])


# ── Emails by Priority ──────────────────────────────────

@app.route("/api/dashboard/emails-by-priority")
@auth_required
def emails_by_priority():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    sql = f"""
      SELECT p.name AS priority, p.color, COUNT(er.id) AS count
      FROM email_records er
      JOIN priorities p ON er.priority_id = p.id {STANDARD_JOINS} {where}
      GROUP BY p.name, p.color, p.level ORDER BY p.level ASC
    """
    rows = db_query(sql, params)
    return jsonify([{"priority": r["priority"], "count": int(r["count"]), "color": r["color"]} for r in rows])


# ── Emails by Team ──────────────────────────────────────

@app.route("/api/dashboard/emails-by-team")
@auth_required
def emails_by_team():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    sql = f"""
      SELECT t.name AS team, COUNT(er.id) AS count,
             SUM(CASE WHEN es.name = 'Resolved' THEN 1 ELSE 0 END) AS resolved
      FROM email_records er
      JOIN teams t ON er.team_id = t.id {STANDARD_JOINS} {where}
      GROUP BY t.name ORDER BY count DESC
    """
    rows = db_query(sql, params)
    return jsonify([{"team": r["team"], "count": int(r["count"]), "resolved": int(r["resolved"])} for r in rows])


# ── SLA Distribution ────────────────────────────────────

@app.route("/api/dashboard/sla-distribution")
@auth_required
def sla_distribution():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    sql = f"""
      SELECT sl.name AS status, sl.color, COUNT(er.id) AS count
      FROM email_records er
      JOIN sla_levels sl ON er.sla_level_id = sl.id {STANDARD_JOINS} {where}
      GROUP BY sl.name, sl.color ORDER BY count DESC
    """
    rows = db_query(sql, params)
    return jsonify([{"status": r["status"], "count": int(r["count"]), "color": r["color"]} for r in rows])


# ── Top Issue Categories ────────────────────────────────

@app.route("/api/dashboard/top-issue-categories")
@auth_required
def top_issue_categories():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    sql = f"""
      SELECT c.name AS category, COUNT(er.id) AS count
      FROM email_records er
      JOIN categories c ON er.category_id = c.id {STANDARD_JOINS} {where}
      GROUP BY c.name ORDER BY count DESC
    """
    rows = db_query(sql, params)
    return jsonify([{"category": r["category"], "count": int(r["count"])} for r in rows])


# ── Root Cause Distribution ─────────────────────────────

@app.route("/api/dashboard/root-cause-distribution")
@auth_required
def root_cause_distribution():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)
    extra = " AND er.root_cause IS NOT NULL AND er.root_cause != 'N/A'"
    where_ext = (where + extra) if where else ("WHERE" + extra[5:])

    sql = f"""
      SELECT er.root_cause AS cause, COUNT(er.id) AS count
      FROM email_records er {STANDARD_JOINS} {where_ext}
      GROUP BY er.root_cause ORDER BY count DESC
    """
    rows = db_query(sql, params)
    return jsonify([{"cause": r["cause"], "count": int(r["count"])} for r in rows])


# ── Emails by Escalation ────────────────────────────────

@app.route("/api/dashboard/emails-by-escalation")
@auth_required
def emails_by_escalation():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    sql = f"""
      SELECT COALESCE(el.name, 'Normal') AS escalation_level,
             COALESCE(el.color, '#8e9aa0') AS escalation_color,
             COALESCE(el.level, 0) AS level_order,
             COUNT(er.id) AS count
      FROM email_records er
      LEFT JOIN escalation_levels el ON er.escalation_level_id = el.id {STANDARD_JOINS} {where}
      GROUP BY el.name, el.color, el.level
      ORDER BY COALESCE(el.level, 0)
    """
    rows = db_query(sql, params)
    return jsonify([{"name": r["escalation_level"], "count": int(r["count"]), "color": r["escalation_color"]} for r in rows])


# ── Email Records ───────────────────────────────────────

@app.route("/api/dashboard/emails")
@auth_required
def email_records():
    args = request.args.to_dict()
    u = request.current_user
    where, params = build_filters(args, u)

    owner = args.get("owner", "")
    mailbox = args.get("mailbox", "")
    conditions_extra = []
    if owner and owner != "all":
        conditions_extra.append("er.owner = %s"); params.append(owner)
    if mailbox and mailbox != "all":
        conditions_extra.append("er.mailbox = %s"); params.append(mailbox)

    if conditions_extra:
        extra_sql = " AND " + " AND ".join(conditions_extra)
        where = (where + extra_sql) if where else ("WHERE " + " AND ".join(conditions_extra))

    sql = f"""
      SELECT er.ref_code AS id, er.subject,
             COALESCE(er.ai_summary, '') AS ai_summary,
             COALESCE(c.name, '') AS category,
             COALESCE(er.type, '') AS type,
             COALESCE(p.name, '') AS priority,
             COALESCE(er.owner, '') AS owner,
             COALESCE(t.name, '') AS team,
             COALESCE(es.name, '') AS status,
             COALESCE(sl.name, '') AS sla_status,
             COALESCE(CAST(er.delay_hours AS DECIMAL(10,2)), 0) AS delay_hours,
             COALESCE(er.root_cause, '') AS root_cause,
             er.created_at, er.last_action_at,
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
      {where}
      ORDER BY er.created_at DESC
    """
    rows = db_query(sql, params)

    def fmt_dt(v):
        if v is None: return None
        if isinstance(v, datetime): return v.isoformat()
        return str(v)

    return jsonify([{
        "id": r["id"],
        "subject": r["subject"],
        "aiSummary": r["ai_summary"],
        "category": r["category"],
        "type": r["type"],
        "priority": r["priority"],
        "owner": r["owner"],
        "team": r["team"],
        "status": r["status"],
        "slaStatus": r["sla_status"],
        "delayHours": float(r["delay_hours"] or 0),
        "rootCause": r["root_cause"],
        "createdTime": fmt_dt(r["created_at"]),
        "lastActionTime": fmt_dt(r["last_action_at"]),
        "mailbox": r["mailbox"],
        "escalationLevel": r["escalation_level"] or "-",
    } for r in rows])


# ── Email Search ────────────────────────────────────────

@app.route("/api/dashboard/emails/search")
@auth_required
def email_search():
    q = (request.args.get("q") or "").strip()
    if not q:
        return jsonify([])

    u = request.current_user
    auth_cond = ""
    params = [f"%{q}%", f"%{q}%", f"%{q}%", f"%{q}%"]

    if u and not u.get("isAdmin"):
        team_ids = get_authorized_team_ids(u["id"])
        if team_ids:
            ph = ",".join(["%s"] * len(team_ids))
            auth_cond = f" AND er.team_id IN ({ph})"
            params = team_ids + params
        else:
            return jsonify([])

    sql = f"""
      SELECT er.ref_code AS id, er.subject,
             COALESCE(er.ai_summary, '') AS ai_summary,
             COALESCE(c.name, '') AS category,
             COALESCE(er.type, '') AS type,
             COALESCE(p.name, '') AS priority,
             COALESCE(er.owner, '') AS owner,
             COALESCE(t.name, '') AS team,
             COALESCE(es.name, '') AS status,
             COALESCE(sl.name, '') AS sla_status,
             COALESCE(CAST(er.delay_hours AS DECIMAL(10,2)), 0) AS delay_hours,
             COALESCE(er.root_cause, '') AS root_cause,
             er.created_at, er.last_action_at,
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
      WHERE {auth_cond[5:] + " AND " if auth_cond else ""}
            (er.ref_code LIKE %s OR er.subject LIKE %s OR er.mailbox LIKE %s OR er.ai_summary LIKE %s)
      ORDER BY er.created_at DESC LIMIT 20
    """
    rows = db_query(sql, params)

    def fmt_dt(v):
        if v is None: return None
        if isinstance(v, datetime): return v.isoformat()
        return str(v)

    return jsonify([{
        "id": r["id"],
        "subject": r["subject"],
        "aiSummary": r["ai_summary"],
        "category": r["category"],
        "type": r["type"],
        "priority": r["priority"],
        "owner": r["owner"],
        "team": r["team"],
        "status": r["status"],
        "slaStatus": r["sla_status"],
        "delayHours": float(r["delay_hours"] or 0),
        "rootCause": r["root_cause"],
        "createdTime": fmt_dt(r["created_at"]),
        "lastActionTime": fmt_dt(r["last_action_at"]),
        "mailbox": r["mailbox"],
        "escalationLevel": r["escalation_level"] or "-",
    } for r in rows])


# ── Team Overview ───────────────────────────────────────

@app.route("/api/dashboard/team-overview")
@auth_required
def team_overview():
    args = request.args.to_dict()
    u = request.current_user
    conditions, params = [], []

    if u and not u.get("isAdmin"):
        team_ids = get_authorized_team_ids(u["id"])
        if team_ids:
            ph = ",".join(["%s"] * len(team_ids))
            conditions.append(f"er.team_id IN ({ph})")
            params.extend(team_ids)
        else:
            conditions.append("1=0")

    section = args.get("section", "")
    team = args.get("team", "")
    if section and section not in ("all", "All Sections"):
        conditions.append("s.name = %s"); params.append(section)
    if team and team not in ("all", "All Teams"):
        conditions.append("t.name = %s"); params.append(team)

    date_range = args.get("dateRange", "Today")
    if date_range == "Last 7 Days":
        conditions.append("er.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)")
    elif date_range == "Last 30 Days":
        conditions.append("er.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")
    elif date_range == "Special Period":
        from_dt = args.get("fromDatetime", "")
        to_dt = args.get("toDatetime", "")
        if from_dt: conditions.append("er.created_at >= %s"); params.append(from_dt)
        if to_dt: conditions.append("er.created_at <= %s"); params.append(to_dt)
    else:
        conditions.append("er.created_at >= CURDATE()")

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    sql = f"""
      SELECT t.name AS team_name,
             COUNT(er.id) AS total_emails,
             SUM(CASE WHEN es.name IN ('Open','In Progress') THEN 1 ELSE 0 END) AS open_emails,
             SUM(CASE WHEN es.name = 'Delayed' THEN 1 ELSE 0 END) AS delayed_emails,
             SUM(CASE WHEN p.level <= 2 THEN 1 ELSE 0 END) AS high_priority_emails,
             SUM(CASE WHEN sl.name IN ('At Risk','Breached') THEN 1 ELSE 0 END) AS emails_at_sla_risk,
             SUM(CASE WHEN es.name = 'Resolved' THEN 1 ELSE 0 END) AS resolved_emails,
             SUM(CASE WHEN er.escalation_level_id IS NOT NULL THEN 1 ELSE 0 END) AS escalated_emails,
             COALESCE(ROUND(AVG(TIMESTAMPDIFF(SECOND, er.created_at, er.last_action_at)) / 3600.0, 1), 0) AS avg_response_time_hours
      FROM email_records er
      LEFT JOIN teams t ON er.team_id = t.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      {where}
      GROUP BY t.name ORDER BY t.name
    """
    rows = db_query(sql, params)

    esc_sql = f"""
      SELECT t.name AS team_name, el.name AS escalation_level, el.level AS esc_order, COUNT(er.id) AS esc_count
      FROM email_records er
      JOIN teams t ON er.team_id = t.id
      JOIN escalation_levels el ON er.escalation_level_id = el.id
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN email_statuses es ON er.status_id = es.id
      LEFT JOIN priorities p ON er.priority_id = p.id
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      {where}
      GROUP BY t.name, el.name, el.level ORDER BY t.name, el.level DESC
    """
    esc_rows = db_query(esc_sql, params)
    esc_map = {}
    for r in esc_rows:
        if r["team_name"] not in esc_map:
            esc_map[r["team_name"]] = {"level": r["escalation_level"], "count": int(r["esc_count"])}

    result = []
    for r in rows:
        total = int(r["total_emails"])
        delayed = int(r["delayed_emails"])
        sla_risk = int(r["emails_at_sla_risk"])
        escalated = int(r["escalated_emails"])
        delay_rate = delayed / total if total > 0 else 0
        sla_rate = sla_risk / total if total > 0 else 0

        sla_health = "Good"
        if sla_rate > 0.15 or delay_rate > 0.15: sla_health = "Critical"
        elif sla_rate > 0.05 or delay_rate > 0.05: sla_health = "Warning"

        overall = "Stable"
        if sla_health == "Critical" or escalated > 5: overall = "Critical"
        elif sla_health == "Warning" or escalated > 2: overall = "Needs Attention"

        esc = esc_map.get(r["team_name"])
        result.append({
            "teamName": r["team_name"],
            "totalEmails": total,
            "openEmails": int(r["open_emails"]),
            "delayedEmails": delayed,
            "highPriorityEmails": int(r["high_priority_emails"]),
            "emailsAtSlaRisk": sla_risk,
            "resolvedEmails": int(r["resolved_emails"]),
            "escalatedEmails": escalated,
            "avgResponseTimeHours": float(r["avg_response_time_hours"] or 0),
            "slaHealth": sla_health,
            "overallStatus": overall,
            "highestEscalationLevel": esc["level"] if esc else "-",
            "highestEscalationCount": esc["count"] if esc else 0,
        })

    return jsonify(result)


# ── AI Insights ─────────────────────────────────────────

@app.route("/api/dashboard/ai-insights")
@auth_required
def ai_insights():
    u = request.current_user
    is_admin = u.get("isAdmin", False)
    team_ids = [] if is_admin else get_authorized_team_ids(u["id"])

    if is_admin:
        needs_att = db_query("""
          SELECT er.ref_code, er.subject, COALESCE(sl.name,'') AS sla_status,
                 COALESCE(CAST(er.delay_hours AS CHAR),'0') AS delay_hours, COALESCE(t.name,'') AS team
          FROM email_records er
          LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
          LEFT JOIN teams t ON er.team_id = t.id
          LEFT JOIN email_statuses es ON er.status_id = es.id
          WHERE es.name != 'Resolved'
          ORDER BY CAST(er.delay_hours AS DECIMAL) DESC LIMIT 5
        """)
        delayed_cats = db_query("""
          SELECT c.name AS category, COUNT(er.id) AS count
          FROM email_records er JOIN categories c ON er.category_id = c.id
          LEFT JOIN email_statuses es ON er.status_id = es.id
          WHERE es.name = 'Delayed' OR er.delay_hours > 2
          GROUP BY c.name ORDER BY count DESC LIMIT 3
        """)
        team_backlog = db_query("""
          SELECT t.name AS team_name,
                 SUM(CASE WHEN es.name IN ('Open','In Progress') THEN 1 ELSE 0 END) AS open_count
          FROM email_records er JOIN teams t ON er.team_id = t.id
          LEFT JOIN email_statuses es ON er.status_id = es.id
          GROUP BY t.name ORDER BY open_count DESC LIMIT 3
        """)
    elif team_ids:
        ph = ",".join(["%s"] * len(team_ids))
        needs_att = db_query(f"""
          SELECT er.ref_code, er.subject, COALESCE(sl.name,'') AS sla_status,
                 COALESCE(CAST(er.delay_hours AS CHAR),'0') AS delay_hours, COALESCE(t.name,'') AS team
          FROM email_records er
          LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
          LEFT JOIN teams t ON er.team_id = t.id
          LEFT JOIN email_statuses es ON er.status_id = es.id
          WHERE er.team_id IN ({ph}) AND es.name != 'Resolved'
          ORDER BY CAST(er.delay_hours AS DECIMAL) DESC LIMIT 5
        """, team_ids)
        delayed_cats = db_query(f"""
          SELECT c.name AS category, COUNT(er.id) AS count
          FROM email_records er JOIN categories c ON er.category_id = c.id
          LEFT JOIN email_statuses es ON er.status_id = es.id
          WHERE er.team_id IN ({ph}) AND (es.name = 'Delayed' OR er.delay_hours > 2)
          GROUP BY c.name ORDER BY count DESC LIMIT 3
        """, team_ids)
        team_backlog = db_query(f"""
          SELECT t.name AS team_name,
                 SUM(CASE WHEN es.name IN ('Open','In Progress') THEN 1 ELSE 0 END) AS open_count
          FROM email_records er JOIN teams t ON er.team_id = t.id
          LEFT JOIN email_statuses es ON er.status_id = es.id
          WHERE er.team_id IN ({ph})
          GROUP BY t.name ORDER BY open_count DESC LIMIT 3
        """, team_ids)
    else:
        needs_att = delayed_cats = team_backlog = []

    main_bottleneck = "No team backlog data available."
    if team_backlog:
        tb = team_backlog[0]
        main_bottleneck = f"{tb['team_name']} team has the highest backlog with {tb['open_count']} open emails."
        if delayed_cats:
            main_bottleneck += f" Top delayed category: {delayed_cats[0]['category']} ({delayed_cats[0]['count']} delayed)."

    return jsonify({
        "mainBottleneck": main_bottleneck,
        "highDelayCategories": [f"{r['category']} ({r['count']} delayed)" for r in delayed_cats],
        "highBacklogTeams": [f"{r['team_name']} ({r['open_count']} open)" for r in team_backlog],
        "likelyToEscalate": [
            f"{r['ref_code']}: {r['subject'][:60]} – {r['sla_status']}, {float(r['delay_hours'] or 0):.1f}h delay"
            for r in needs_att
        ],
        "suggestedFocusAreas": [
            *([ f"Review {team_backlog[0]['team_name']} team capacity – highest backlog"] if team_backlog else []),
            *([ f"Prioritize {delayed_cats[0]['category']} resolution to reduce delays"] if delayed_cats else []),
            *([ f"Address {len(needs_att)} emails needing immediate attention"] if needs_att else []),
            "Monitor SLA warning emails to prevent escalations",
        ],
        "lastUpdated": datetime.utcnow().isoformat(),
    })


# ── Email Journey Steps ─────────────────────────────────

@app.route("/api/dashboard/emails/<ref_code>/journey")
@auth_required
def email_journey(ref_code):
    email = db_query(
        "SELECT id FROM email_records WHERE ref_code = %s", (ref_code,), fetchone=True
    )
    if not email:
        return jsonify([])

    steps = db_query(
        """SELECT step_order, action, performed_by, notes, created_at
           FROM email_journey_steps WHERE email_record_id = %s
           ORDER BY step_order ASC""",
        (email["id"],)
    )

    def fmt_dt(v):
        if isinstance(v, datetime): return v.isoformat()
        return str(v) if v else None

    return jsonify([{
        "stepOrder": r["step_order"],
        "action": r["action"],
        "performedBy": r["performed_by"] or "",
        "notes": r["notes"] or "",
        "timestamp": fmt_dt(r["created_at"]),
        "status": "Completed",
        "durationHours": 0,
        "pendingHours": 0,
    } for r in steps])


# ── Users ───────────────────────────────────────────────

@app.route("/api/users", methods=["GET"])
@auth_required
def list_users():
    u = request.current_user
    if not (u.get("isAdmin") or u.get("canManageUsers")):
        return jsonify({"error": "Forbidden"}), 403

    users = db_query("""
      SELECT id, username, email, full_name, role, is_admin, can_manage_users, is_active, created_at
      FROM users ORDER BY created_at DESC
    """)
    access = db_query("""
      SELECT uta.user_id, uta.role AS team_role, t.id AS team_id, t.name AS team_name
      FROM user_team_access uta JOIN teams t ON t.id = uta.team_id
    """)
    access_map: dict = {}
    for a in access:
        access_map.setdefault(a["user_id"], []).append({
            "teamId": a["team_id"],
            "teamName": a["team_name"],
            "teamRole": a["team_role"],
        })

    def fmt_dt(v):
        if isinstance(v, datetime): return v.isoformat()
        return str(v) if v else None

    return jsonify([{
        "id": r["id"],
        "username": r["username"],
        "email": r["email"],
        "fullName": r["full_name"] or "",
        "role": r["role"],
        "isAdmin": bool(r["is_admin"]),
        "canManageUsers": bool(r["can_manage_users"]),
        "isActive": bool(r["is_active"]),
        "createdAt": fmt_dt(r["created_at"]),
        "teams": access_map.get(r["id"], []),
    } for r in users])


@app.route("/api/users", methods=["POST"])
@auth_required
def create_user():
    u = request.current_user
    if not (u.get("isAdmin") or u.get("canManageUsers")):
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    full_name = (data.get("fullName") or "").strip()
    password = data.get("password") or ""
    is_admin = bool(data.get("isAdmin", False))
    can_manage = bool(data.get("canManageUsers", False))
    team_access = data.get("teamAccess", [])

    if not email or not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        return jsonify({"error": "Valid email is required"}), 400
    if not password or len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    username = email.split("@")[0].lower().replace(".", "_")
    existing = db_query("SELECT id FROM users WHERE email = %s OR username = %s", (email, username), fetchone=True)
    if existing:
        return jsonify({"error": "Email already exists"}), 409

    pw_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    user_id = db_execute(
        """INSERT INTO users (username, email, password_hash, full_name, role, is_admin, can_manage_users)
           VALUES (%s, %s, %s, %s, 'user', %s, %s)""",
        (username, email, pw_hash, full_name or None, is_admin, can_manage)
    )
    _apply_team_access(user_id, team_access)
    return jsonify({"id": user_id, "ok": True}), 201


@app.route("/api/users/<int:uid>", methods=["PUT"])
@auth_required
def update_user(uid):
    u = request.current_user
    if not (u.get("isAdmin") or u.get("canManageUsers")):
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    full_name = (data.get("fullName") or "").strip()
    is_admin = bool(data.get("isAdmin", False))
    can_manage = bool(data.get("canManageUsers", False))
    is_active = bool(data.get("isActive", True))
    password = data.get("password") or ""
    team_access = data.get("teamAccess", [])

    if password:
        if len(password) < 6:
            return jsonify({"error": "Password must be at least 6 characters"}), 400
        pw_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        db_execute(
            "UPDATE users SET full_name=%s, is_admin=%s, can_manage_users=%s, is_active=%s, password_hash=%s WHERE id=%s",
            (full_name or None, is_admin, can_manage, is_active, pw_hash, uid)
        )
    else:
        db_execute(
            "UPDATE users SET full_name=%s, is_admin=%s, can_manage_users=%s, is_active=%s WHERE id=%s",
            (full_name or None, is_admin, can_manage, is_active, uid)
        )

    _apply_team_access(uid, team_access)
    return jsonify({"ok": True})


@app.route("/api/users/<int:uid>", methods=["DELETE"])
@auth_required
def delete_user(uid):
    u = request.current_user
    if not (u.get("isAdmin") or u.get("canManageUsers")):
        return jsonify({"error": "Forbidden"}), 403
    if uid == u["id"]:
        return jsonify({"error": "Cannot delete yourself"}), 400

    db_execute("DELETE FROM users WHERE id = %s", (uid,))
    return jsonify({"ok": True})


def _apply_team_access(user_id: int, team_access: list):
    all_teams = db_query("SELECT id, section_id FROM teams")
    team_map = {t["id"]: t["section_id"] for t in all_teams}

    db_execute("DELETE FROM user_team_access WHERE user_id = %s", (user_id,))
    for ta in team_access:
        team_id = int(ta.get("teamId", 0))
        role = ta.get("role", "member")
        if not team_id or role == "none":
            continue
        section_id = team_map.get(team_id)
        if section_id:
            db_execute(
                """INSERT INTO user_team_access (user_id, team_id, section_id, role)
                   VALUES (%s, %s, %s, %s)
                   ON DUPLICATE KEY UPDATE role = VALUES(role)""",
                (user_id, team_id, section_id, role)
            )


# ── Serve Static (dev / fallback) ──────────────────────

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_static(path):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


# ─────────────────────────── Entry Point ─────────────────────────

if __name__ == "__main__":
    debug = os.getenv("FLASK_ENV", "production") == "development"
    app.run(host="0.0.0.0", port=FLASK_PORT, debug=debug)
