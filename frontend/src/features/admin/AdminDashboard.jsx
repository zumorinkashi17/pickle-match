import { useState, useEffect } from "react";
import { format } from "date-fns";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const STAT_CARDS_COLORS = {
  primary: { bg: "bg-[var(--color-bg-muted)]", text: "text-[var(--color-text)]", border: "border-[var(--color-border)]" },
  success: { bg: "bg-[var(--color-lime-bg)]", text: "text-[var(--color-lime-hover)]", border: "border-[var(--color-lime-light)]" },
  info: { bg: "bg-[var(--color-bg-muted)]", text: "text-[var(--color-text-muted)]", border: "border-[var(--color-border)]" },
  warning: { bg: "bg-[#fef3c7]", text: "text-[#b45309]", border: "border-[#fde68a]" },
  danger: { bg: "bg-[#fee2e2]", text: "text-[#b91c1c]", border: "border-[#fecaca]" },
  secondary: { bg: "bg-[var(--color-bg-muted)]", text: "text-[var(--color-text-muted)]", border: "border-[var(--color-border)]" },
};

const ROLE_BADGE_STYLE = {
  admin: "bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]",
  organizer: "bg-[#fef3c7] text-[#b45309] border-[#fde68a]",
  player: "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] border-[var(--color-lime-light)]",
};


const ICON_MAP = {
  "bi-people": "bi bi-people",
  "bi-person-check": "bi bi-person-check",
  "bi-calendar": "bi bi-calendar",
  "bi-calendar-event": "bi bi-calendar-event",
  "bi-check-circle": "bi bi-check-circle",
  "bi-x-circle": "bi bi-x-circle",
  "bi-geo-alt": "bi bi-geo-alt",
  "bi-flag": "bi bi-flag",
};

const STATUS_BADGE_STYLE = {
  published: "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] border-[var(--color-lime-light)]",
  full: "bg-[#fef3c7] text-[#b45309] border-[#fde68a]",
  completed: "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)] border-[var(--color-border)]",
  cancelled: "bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]",
  draft: "bg-[#e0e7ff] text-[#3730a3] border-[#c7d2fe]",
};

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await adminService.getDashboard();
        setStats(response.data);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    { label: "Total Users", value: stats.overview.total_users, icon: "bi-people", color: "primary" },
    { label: "Active Users", value: stats.overview.active_users, icon: "bi-person-check", color: "success" },
    { label: "Total Sessions", value: stats.overview.total_sessions, icon: "bi-calendar", color: "info" },
    { label: "Upcoming Sessions", value: stats.overview.upcoming_sessions, icon: "bi-calendar-event", color: "warning" },
    { label: "Completed Sessions", value: stats.overview.completed_sessions, icon: "bi-check-circle", color: "success" },
    { label: "Cancelled Sessions", value: stats.overview.cancelled_sessions, icon: "bi-x-circle", color: "danger" },
    { label: "Total Venues", value: stats.overview.total_venues, icon: "bi-geo-alt", color: "secondary" },
    { label: "Pending Reports", value: stats.overview.pending_reports, icon: "bi-flag", color: "danger" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--color-text)]">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Overview of platform activity and moderation queue.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const color = STAT_CARDS_COLORS[stat.color] || STAT_CARDS_COLORS.primary;
          return (
            <div key={stat.label} className="card p-5 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-subtle)]">
                    {stat.label}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[var(--color-text)] leading-none">
                    {stat.value.toLocaleString()}
                  </h2>
                </div>
                <div className={`flex shrink-0 size-10 items-center justify-center rounded-md ${color.bg} ${color.text} ${color.border}`}>
                  <i className={`${ICON_MAP[stat.icon] || "bi bi-circle"} text-sm`}></i>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-subtle)] mb-4">
            Sessions by Status
          </h3>
          <div className="space-y-3">
            {stats.sessions_by_status.map((s) => (
              <div key={s.status} className="flex justify-between items-center py-2 border-b border-[var(--color-border)] last:border-b-0">
                <span className="text-sm text-[var(--color-text)] capitalize">
                  {s.status.replace("_", " ")}
                </span>
                <span className="text-sm font-medium text-[var(--color-text)]">{s.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-subtle)] mb-4">
            Users by Role
          </h3>
          <div className="space-y-3">
            {stats.users_by_role.map((u) => (
              <div key={u.role} className="flex justify-between items-center py-2 border-b border-[var(--color-border)] last:border-b-0">
                <span className="text-sm text-[var(--color-text)] capitalize">{u.role}</span>
                <span className="text-sm font-medium text-[var(--color-text)]">{u.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-0">
          <div className="p-4 border-b border-[var(--color-border)]">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-subtle)]">
              Recent Sessions
            </h3>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {stats.recent_sessions.slice(0, 5).map((session) => (
              <div key={session.id} className="p-4">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[var(--color-text)]">{session.session_title}</div>
                    <small className="text-[var(--color-text-muted)] block mt-0.5">
                      {session.venue?.venue_name} &bull; {format(new Date(session.session_date), "MMM d, yyyy")}
                    </small>
                  </div>
                  <span
                    className={`status-badge text-xs border ${STATUS_BADGE_STYLE[session.status] || STATUS_BADGE_STYLE.draft}`}
                  >
                    {session.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-0">
          <div className="p-4 border-b border-[var(--color-border)]">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-subtle)]">
              Recent Users
            </h3>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {stats.recent_users.slice(0, 5).map((u) => (
              <div key={u.id} className="p-4">
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[var(--color-text)]">{u.display_name}</div>
                    <small className="text-[var(--color-text-muted)] block mt-0.5">{u.email}</small>
                  </div>
                  <div className="text-right min-w-[120px]">
                    <span
                      className={`status-badge text-xs border ${ROLE_BADGE_STYLE[u.role] || ROLE_BADGE_STYLE.player}`}
                    >
                      {u.role}
                    </span>
                    <br />
                    <small className="text-[var(--color-text-muted)] block mt-1">
                      {format(new Date(u.created_at), "MMM d, yyyy")}
                    </small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


