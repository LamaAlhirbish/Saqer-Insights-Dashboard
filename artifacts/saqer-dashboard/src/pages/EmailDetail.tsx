import { useRoute, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { EmailJourney } from "@/components/email/EmailJourney";
import { ArrowLeft } from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: (string | undefined | false)[]) {
  return twMerge(clsx(inputs));
}

function isArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export default function EmailDetail() {
  const [, params] = useRoute("/email/:id");
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    fetch(`/api/dashboard/emails/search?q=${encodeURIComponent(params.id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const found = data.find((e: any) => e.id === params.id);
          setEmail(found || null);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [params?.id]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </AppLayout>
    );
  }

  if (!email) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <h2 className="text-2xl font-display font-bold text-foreground mb-2">Email Not Found</h2>
          <p className="text-muted-foreground mb-4">No email with ID "{params?.id}" was found.</p>
          <button onClick={() => setLocation("/dashboard")} className="text-primary hover:underline text-sm">
            Back to Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  const statusColor = cn(
    "px-3 py-1 rounded-full text-xs font-semibold inline-block",
    email.status === "Resolved" && "bg-brand-green/20 text-brand-green",
    email.status === "Delayed" && "bg-destructive/20 text-destructive",
    email.status === "In Progress" && "bg-brand-blue/20 text-brand-blue",
    email.status === "Open" && "bg-brand-orange/20 text-brand-orange"
  );

  const priorityColor = cn(
    "px-3 py-1 rounded-full text-xs font-semibold inline-block",
    email.priority === "Critical" && "bg-destructive/20 text-destructive",
    email.priority === "High" && "bg-brand-orange/20 text-brand-orange",
    email.priority === "Medium" && "bg-brand-blue/20 text-brand-blue",
    email.priority === "Low" && "bg-brand-green/20 text-brand-green"
  );

  const slaColor = cn(
    "px-3 py-1 rounded-full text-xs font-semibold inline-block",
    email.slaStatus === "On Track" && "bg-brand-green/20 text-brand-green",
    email.slaStatus === "Warning" && "bg-brand-orange/20 text-brand-orange",
    email.slaStatus === "At Risk" && "bg-brand-orange/20 text-brand-orange",
    email.slaStatus === "Breached" && "bg-destructive/20 text-destructive"
  );

  const escalationLevel = email.escalationLevel || "-";
  const escalationColor = cn(
    "px-3 py-1 rounded-full text-xs font-semibold inline-block",
    escalationLevel === "GM" && "bg-destructive/20 text-destructive",
    escalationLevel === "VP" && "bg-brand-purple-light/20 text-brand-purple-light",
    escalationLevel === "Director" && "bg-brand-blue/20 text-brand-blue",
    escalationLevel === "Section Manager" && "bg-brand-green/20 text-brand-green"
  );

  const subjectDir = isArabic(email.subject) ? "rtl" : "ltr";
  const summaryDir = isArabic(email.aiSummary) ? "rtl" : "ltr";

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => setLocation("/dashboard")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="bg-card border border-border rounded-xl p-4 sm:p-6 space-y-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <span className="text-xs font-mono text-primary">{email.id}</span>
              <h2
                className="text-xl font-display font-bold text-foreground mt-1"
                dir={subjectDir}
                style={subjectDir === "rtl" ? { textAlign: "right" } : undefined}
              >
                {email.subject}
              </h2>
            </div>
            <span className={statusColor}>{email.status}</span>
          </div>

          <div className="space-y-1">
            <span className="block text-xs text-muted-foreground">Body Excerpt</span>
            <p
              className="text-sm text-muted-foreground italic border-l-2 border-primary/30 pl-4"
              dir={summaryDir}
              style={summaryDir === "rtl" ? { textAlign: "right", borderLeft: "none", borderRight: "2px solid", paddingLeft: 0, paddingRight: "1rem" } : undefined}
            >
              {email.aiSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <Detail label="Sender" value={email.mailbox} />
            <Detail label="Date" value={new Date(email.createdTime).toLocaleString()} />
            <Detail label="Category" value={email.category} />
            <Detail label="Priority">
              <span className={priorityColor}>{email.priority}</span>
            </Detail>
            <Detail label="Team" value={email.team} />
            <Detail label="SLA Status">
              <span className={slaColor}>{email.slaStatus}</span>
            </Detail>
            <Detail label="Escalation Level">
              <span className={escalationColor}>{escalationLevel}</span>
            </Detail>
            <Detail label="Delay" value={email.delayHours > 0 ? `${email.delayHours} hrs` : "None"} />
            <Detail label="Last Action" value={new Date(email.lastActionTime).toLocaleString()} />
          </div>
        </div>

        {email.journey && email.journey.length > 0 && (
          <div className="mt-6">
            <EmailJourney steps={email.journey} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function Detail({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div>
      <span className="block text-xs text-muted-foreground mb-1">{label}</span>
      {children || <span className="text-sm font-medium text-foreground">{value}</span>}
    </div>
  );
}
