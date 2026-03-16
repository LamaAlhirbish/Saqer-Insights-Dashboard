import cron from "node-cron";
import nodemailer from "nodemailer";
import { pool } from "@workspace/db";

const SMTP_HOST = process.env.SMTP_HOST || "localhost";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587", 10);
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM = process.env.SMTP_FROM || "saqer-ai@enterprise.com";
const SMTP_SECURE = process.env.SMTP_SECURE === "true";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

async function checkAndNotifySlaBreach() {
  try {
    const result = await pool.query(`
      SELECT
        er.ref_code,
        er.subject,
        er.mailbox,
        COALESCE(CAST(er.delay_hours AS float), 0) AS delay_hours,
        sl.name AS sla_status,
        t.name AS team_name,
        COALESCE(t.mailbox_email, '') AS team_email,
        er.sla_notified_at
      FROM email_records er
      LEFT JOIN sla_levels sl ON er.sla_level_id = sl.id
      LEFT JOIN teams t ON er.team_id = t.id
      WHERE sl.name = 'Breached'
        AND er.sla_notified_at IS NULL
      ORDER BY er.created_at DESC
      LIMIT 50
    `);

    if (result.rows.length === 0) {
      return;
    }

    const emailsByTeam: Record<string, typeof result.rows> = {};
    for (const row of result.rows) {
      const teamEmail = row.team_email || "";
      if (!teamEmail) continue;
      if (!emailsByTeam[teamEmail]) {
        emailsByTeam[teamEmail] = [];
      }
      emailsByTeam[teamEmail].push(row);
    }

    const transport = getTransporter();

    for (const [teamEmail, emails] of Object.entries(emailsByTeam)) {
      const teamName = emails[0].team_name || "Unknown Team";
      const emailList = emails
        .map(
          (e) =>
            `- ${e.ref_code}: ${e.subject} (Delay: ${Number(e.delay_hours).toFixed(1)}h)`
        )
        .join("\n");

      const html = `
        <h2>SLA Breach Notification - ${teamName}</h2>
        <p>The following ${emails.length} email(s) have reached SLA breach status and require immediate attention:</p>
        <ul>
          ${emails
            .map(
              (e) =>
                `<li><strong>${e.ref_code}</strong>: ${e.subject} (Delay: ${Number(e.delay_hours).toFixed(1)}h)</li>`
            )
            .join("")}
        </ul>
        <p>Please take action to resolve these items as soon as possible.</p>
        <p>— Saqer AI System</p>
      `;

      try {
        await transport.sendMail({
          from: SMTP_FROM,
          to: teamEmail,
          subject: `[SLA BREACH] ${emails.length} email(s) require attention - ${teamName}`,
          text: `SLA Breach Notification for ${teamName}\n\n${emailList}`,
          html,
        });

        const refCodes = emails.map((e) => e.ref_code);
        await pool.query(
          `UPDATE email_records SET sla_notified_at = NOW() WHERE ref_code = ANY($1)`,
          [refCodes]
        );

        console.log(
          `SLA breach notification sent to ${teamEmail} for ${emails.length} emails`
        );
      } catch (sendErr) {
        console.error(
          `Failed to send SLA notification to ${teamEmail}:`,
          sendErr
        );
      }
    }
  } catch (err) {
    console.error("Error in SLA breach notification job:", err);
  }
}

export function startSlaNotificationJob() {
  cron.schedule("*/5 * * * *", () => {
    console.log("Running SLA breach notification check...");
    checkAndNotifySlaBreach();
  });
  console.log("SLA breach notification job scheduled (every 5 minutes)");
}
