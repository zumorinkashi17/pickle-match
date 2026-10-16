import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { joinRequestService } from "../services/joinRequestService";
import { notificationService } from "../services/notificationService";
import { DashboardSkeleton } from "../components/Skeleton";
import { SessionCard } from "../components/SessionCard";

const STAT_TONES = {
  lime: "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]",
  amber: "bg-amber-50 text-amber-600",
  indigo: "bg-indigo-50 text-indigo-600",
};

function formatDate(value, pattern, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return format(date, pattern);
}

function EmptyState({ icon, title, text, actionLabel, actionTo }) {
  return (
    <div className="browse-empty">
      <div className="browse-empty__icon" aria-hidden="true">
        <i className={`bi ${icon}`} aria-hidden="true"></i>
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-primary">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("upcoming");

  const firstName = user?.display_name?.split(" ")[0] || "there";
  const unreadCount = notifications.filter((notification) => !notification.is_read).length;

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [upcomingRes, requestsRes, notifRes] = await Promise.all([
          joinRequestService.getUpcoming(),
          joinRequestService.getMyRequests(),
          notificationService.list({ limit: 5 }),
        ]);
        setUpcomingSessions(upcomingRes.data);
        setPendingRequests(requestsRes.data.filter((request) => request.status === "pending"));
        setNotifications(notifRes.data);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleCancelRequest = async (requestId) => {
    try {
      await joinRequestService.cancel(requestId);
      setPendingRequests((prev) => prev.filter((request) => request.id !== requestId));
    } catch (error) {
      console.error("Failed to cancel request:", error);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (notification.is_read) return;
    try {
      await notificationService.markAsRead(notification.id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item))
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const stats = [
    { key: "upcoming", label: "Upcoming Sessions", value: upcomingSessions.length, icon: "bi-calendar-event", tone: "lime" },
    { key: "requests", label: "Pending Requests", value: pendingRequests.length, icon: "bi-hourglass-split", tone: "amber" },
    { key: "notifications", label: "Unread Notifications", value: unreadCount, icon: "bi-bell", tone: "indigo" },
  ];

  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingSessions.length },
    { key: "requests", label: "Requests", count: pendingRequests.length },
    { key: "notifications", label: "Notifications", count: unreadCount },
  ];

  return (
    <div>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Here&apos;s what&apos;s happening with your pickleball sessions.
          </p>
        </div>
        <Link to="/create-session" className="btn btn-primary self-start">
          <i className="bi bi-plus-lg" aria-hidden="true"></i>
          Create Session
        </Link>
      </header>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const isActive = activeTab === stat.key;
          return (
            <button
              key={stat.key}
              type="button"
              onClick={() => setActiveTab(stat.key)}
              aria-pressed={isActive}
              className={`flex items-center gap-4 rounded-[var(--radius-lg)] border bg-[var(--color-bg-elevated)] p-4 text-left transition-all ${
                isActive
                  ? "border-[var(--color-lime)] shadow-[var(--shadow-md)]"
                  : "border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-lg ${STAT_TONES[stat.tone]}`}
                aria-hidden="true"
              >
                <i className={`bi ${stat.icon}`} aria-hidden="true"></i>
              </span>
              <span className="min-w-0">
                <span className="block font-display text-2xl font-bold leading-none text-[var(--color-text)]">
                  {stat.value}
                </span>
                <span className="mt-1 block truncate text-xs font-medium text-[var(--color-text-muted)]">
                  {stat.label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tablist"
        className="mb-5 inline-flex w-full gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-1 sm:w-auto"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-sm)] px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span
                  className={`rounded-[var(--radius-full)] px-1.5 py-0.5 text-[0.65rem] font-semibold ${
                    isActive
                      ? "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
                      : "bg-[var(--color-bg-elevated)] text-[var(--color-text-subtle)]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === "upcoming" &&
        (upcomingSessions.length === 0 ? (
          <EmptyState
            icon="bi-calendar2-week"
            title="No upcoming sessions"
            text="Browse available games or create your own session."
            actionLabel="Find a Game"
            actionTo="/browse"
          />
        ) : (
          <div className="sessions-grid" role="list">
            {upcomingSessions.map((session) => (
              <div key={session.id} className="grid-item" role="listitem">
                <SessionCard session={session} showOrganizer={true} />
              </div>
            ))}
          </div>
        ))}

      {activeTab === "requests" &&
        (pendingRequests.length === 0 ? (
          <EmptyState
            icon="bi-hourglass-split"
            title="No pending requests"
            text="Join requests you send will appear here."
            actionLabel="Browse Sessions"
            actionTo="/browse"
          />
        ) : (
          <div className="flex flex-col gap-3">
            {pendingRequests.map((request) => (
              <article
                key={request.id}
                className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-semibold text-[var(--color-text)]">
                      {request.session?.session_title}
                    </h3>
                    <span className="status-badge bg-amber-50 text-amber-600">Pending</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-calendar-event" aria-hidden="true"></i>
                      {formatDate(request.session?.session_date, "EEE, MMM d, yyyy")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-clock" aria-hidden="true"></i>
                      {request.session?.start_time} - {request.session?.end_time}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-geo-alt" aria-hidden="true"></i>
                      {[request.session?.venue?.venue_name, request.session?.venue?.city_or_area]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--color-text-subtle)]">
                    Organized by {request.session?.organizer?.display_name || "Unknown"} &middot; Requested{" "}
                    {formatDate(request.requested_at, "MMM d, yyyy")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCancelRequest(request.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50"
                >
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                  Cancel
                </button>
              </article>
            ))}
          </div>
        ))}

      {activeTab === "notifications" && (
        <>
          {notifications.length === 0 ? (
            <EmptyState icon="bi-bell-slash" title="No notifications" text="You're all caught up!" />
          ) : (
            <div className="card divide-y divide-[var(--color-border)] overflow-hidden">
              {notifications.map((notification) => (
                <Link
                  key={notification.id}
                  to={notification.related_session_id ? `/sessions/${notification.related_session_id}` : "/notifications"}
                  onClick={() => handleNotificationClick(notification)}
                  className="flex items-start gap-3 p-4 transition-colors hover:bg-[var(--color-bg-muted)]"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      notification.is_read ? "bg-transparent" : "bg-[var(--color-lime)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span
                        className={`truncate text-sm ${
                          notification.is_read ? "font-medium" : "font-semibold"
                        } text-[var(--color-text)]`}
                      >
                        {notification.title}
                      </span>
                      <span className="shrink-0 text-xs text-[var(--color-text-subtle)]">
                        {formatDate(notification.created_at, "MMM d, h:mm a")}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-[var(--color-text-muted)]">
                      {notification.message}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-4 text-center">
            <Link to="/notifications" className="btn btn-secondary">
              View All Notifications
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
