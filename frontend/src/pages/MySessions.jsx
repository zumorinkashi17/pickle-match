import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { joinRequestService } from "../services/joinRequestService";
import { sessionService } from "../services/sessionService";
import { PageSkeleton } from "../components/Skeleton";
import { SessionCard } from "../components/SessionCard";

function EmptyState({ icon, title, text, actions = [] }) {
  return (
    <div className="browse-empty">
      <div className="browse-empty__icon" aria-hidden="true">
        <i className={`bi ${icon}`} aria-hidden="true"></i>
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {actions.length > 0 && (
        <div className="flex flex-wrap justify-center gap-3">
          {actions.map((action) => (
            <Link key={action.to} to={action.to} className={`btn ${action.variant || "btn-primary"}`}>
              {action.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const EMPTY_STATES = {
  organized: {
    icon: "bi-calendar-x",
    title: "No organized sessions",
    text: "Create your first session to get started.",
    actions: [
      { label: "Browse Sessions", to: "/browse", variant: "btn-secondary" },
      { label: "Create Session", to: "/create-session", variant: "btn-primary" },
    ],
  },
  joined: {
    icon: "bi-calendar-x",
    title: "No joined sessions",
    text: "Browse available sessions to join.",
    actions: [{ label: "Browse Sessions", to: "/browse", variant: "btn-primary" }],
  },
  past: {
    icon: "bi-calendar-check",
    title: "No past sessions",
    text: "Your completed sessions will appear here.",
    actions: [],
  },
};

export function MySessions() {
  const { user } = useAuth();
  const [organizedSessions, setOrganizedSessions] = useState([]);
  const [joinedSessions, setJoinedSessions] = useState([]);
  const [pastSessions, setPastSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("organized");

  useEffect(() => {
    const loadSessions = async () => {
      setLoading(true);
      try {
        const [organizedRes, upcomingRes, pastRes] = await Promise.all([
          sessionService.getMySessions("organizer"),
          joinRequestService.getUpcoming(),
          joinRequestService.getPast(),
        ]);
        setOrganizedSessions(
          organizedRes.data
            .filter((s) => s.status !== "completed")
            .sort((a, b) => {
              const byDate = String(b.session_date).localeCompare(String(a.session_date));
              if (byDate !== 0) return byDate;
              return String(b.start_time || "").localeCompare(String(a.start_time || ""));
            })
        );
        setJoinedSessions(upcomingRes.data.filter((s) => s.organizer_id !== user.id));
        setPastSessions(pastRes.data);
      } catch (error) {
        console.error("Failed to load sessions:", error);
      } finally {
        setLoading(false);
      }
    };
    loadSessions();
  }, [user?.id]);

  if (loading) {
    return <PageSkeleton />;
  }

  const tabs = [
    { key: "organized", label: "Organized", count: organizedSessions.length },
    { key: "joined", label: "Joined (Upcoming)", count: joinedSessions.length },
    { key: "past", label: "Past Sessions", count: pastSessions.length },
  ];

  const getSessionsForTab = () => {
    switch (activeTab) {
      case "organized":
        return organizedSessions;
      case "joined":
        return joinedSessions;
      case "past":
        return pastSessions;
      default:
        return [];
    }
  };

  const sessions = getSessionsForTab();
  const emptyState = EMPTY_STATES[activeTab];

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
          My Sessions
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Manage the sessions you organize and join.
        </p>
      </header>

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
              <span className="truncate">{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-[var(--radius-full)] px-1.5 text-xs font-semibold ${
                    isActive
                      ? "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
                      : "bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {sessions.length === 0 ? (
        <EmptyState {...emptyState} />
      ) : (
        <div className="sessions-grid" role="list">
          {sessions.map((session) => {
            const canEdit =
              activeTab === "organized" &&
              (session.status === "published" || session.status === "full");
            return (
              <div key={session.id} className="grid-item" role="listitem">
                <SessionCard session={session} showOrganizer={activeTab === "joined"} />
                {canEdit && (
                  <Link
                    to={`/edit-session/${session.id}`}
                    className="btn btn-secondary mt-3 w-full justify-center"
                  >
                    <i className="bi bi-pencil" aria-hidden="true"></i>
                    Edit Session
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
