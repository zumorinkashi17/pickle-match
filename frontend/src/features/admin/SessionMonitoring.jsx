import { useState, useEffect, useRef } from "react";
import { format, parse } from "date-fns";
import { useSearchParams } from "react-router-dom";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const STATUS_LABELS = {
  published: "Open",
  full: "Full",
  completed: "Completed",
  cancelled: "Cancelled",
  draft: "Draft",
};

const STATUS_BADGE_STYLE = {
  published: "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] border-[var(--color-lime-light)]",
  full: "bg-[#fef3c7] text-[#b45309] border-[#fde68a]",
  completed: "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)] border-[var(--color-border)]",
  cancelled: "bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]",
  draft: "bg-[#e0e7ff] text-[#3730a3] border-[#c7d2fe]",
};

const to12Hour = (timeStr) => {
  if (!timeStr) return "";
  try {
    const d = parse(timeStr, "HH:mm:ss", new Date());
    return format(d, "h:mm a");
  } catch {
    try {
      const d = parse(timeStr, "HH:mm", new Date());
      return format(d, "h:mm a");
    } catch {
      return timeStr;
    }
  }
};

export function SessionMonitoring() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [filters, setFilters] = useState({ status: "", search: "" });
  const [viewedSession, setViewedSession] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [highlightId, setHighlightId] = useState(null);
  const highlightRef = useRef(null);

  const fetchSessions = async (page = 1, filterOverrides = null) => {
    setLoading(true);
    try {
      const params = { page, limit: 20, ...filters, ...filterOverrides };
      Object.keys(params).forEach((key) => {
        if (params[key] === "") delete params[key];
      });
      const response = await adminService.listSessions(params);
      setSessions(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewSession = async (sessionId) => {
    setViewLoading(true);
    try {
      const response = await adminService.getSession(sessionId);
      setViewedSession(response.data);
    } catch (error) {
      console.error("Failed to load session:", error);
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => setViewedSession(null);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    fetchSessions(1, { [key]: value });
  };

  const handlePageChange = (page) => {
    fetchSessions(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    const id = searchParams.get("highlight");
    if (id && !loading) {
      setHighlightId(id);
      setSearchParams({}, { replace: true });
      setTimeout(() => {
        highlightRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
      setTimeout(() => setHighlightId(null), 2500);
    }
  }, [searchParams, loading]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--color-text)]">Session Monitoring</h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Monitor all sessions across the platform.
        </p>
      </div>

      <div className="card p-3">
        <form onSubmit={(e) => { e.preventDefault(); handleFilterChange("search", e.target.search.value); }}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[16rem]">
              <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-subtle)] text-sm"></i>
              <input
                type="text"
                name="search"
                className="input pl-9 h-8 py-1 text-sm w-full"
                placeholder="Search by title or organizer..."
                defaultValue={filters.search}
              />
            </div>
            <select
              className="input h-8 py-1 text-sm w-auto"
              defaultValue={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="published">Open</option>
              <option value="full">Full</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)]">
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Session
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Organizer
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Date &amp; Time
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Created
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr
                  key={session.id}
                  ref={session.id === highlightId ? highlightRef : null}
                  className={`border-b border-[var(--color-border)] last:border-b-0 transition-colors duration-700 ${
                    session.id === highlightId
                      ? "bg-[var(--color-lime-bg)]"
                      : "hover:bg-[var(--color-bg-muted)]"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--color-text)]">{session.session_title}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--color-text)]">
                      {session.organizer?.display_name}
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {session.organizer?.email}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--color-text)]">
                      {format(new Date(session.session_date), "MMM d, yyyy")}
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {to12Hour(session.start_time)} - {to12Hour(session.end_time)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`status-badge text-xs border ${STATUS_BADGE_STYLE[session.status] || STATUS_BADGE_STYLE.draft}`}
                    >
                      {STATUS_LABELS[session.status] || session.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-muted)]">
                    {format(new Date(session.created_at), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-muted)]"
                        title="View session details"
                        aria-label="View session details"
                        disabled={viewLoading}
                        onClick={() => handleViewSession(session.id)}
                      >
                        <i className={`bi bi-eye text-xs ${viewLoading ? "opacity-50" : ""}`}></i>
                        View
                      </button>
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                    No sessions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="border-t border-[var(--color-border)] p-3">
            <nav className="pagination-nav" aria-label="Sessions pagination" style={{ marginTop: 0 }}>
              <ul className="pagination-list">
                <li className={`page-item ${pagination.page === 1 ? "opacity-50 pointer-events-none" : ""}`}>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    aria-label="Previous page"
                  >
                    <i className="bi bi-chevron-left" aria-hidden="true"></i>
                  </button>
                </li>
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  return (
                    <li key={pageNum} className={`page-item ${pagination.page === pageNum ? "" : ""}`}>
                      <button
                        className={`page-btn ${pagination.page === pageNum ? "bg-[var(--color-lime)] border-[var(--color-lime)] text-[var(--color-dark-blue)]" : ""}`}
                        onClick={() => handlePageChange(pageNum)}
                        aria-current={pagination.page === pageNum ? "page" : undefined}
                      >
                        {pageNum}
                      </button>
                    </li>
                  );
                })}
                <li className={`page-item ${pagination.page === pagination.totalPages ? "opacity-50 pointer-events-none" : ""}`}>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                    aria-label="Next page"
                  >
                    <i className="bi bi-chevron-right" aria-hidden="true"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      {viewedSession && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-4 pt-4"
          onClick={closeViewModal}
          role="presentation"
        >
          <div
            className="card relative w-full max-w-lg p-0 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[var(--color-bg-muted)] px-6 pt-6 pb-5 rounded-t-[inherit]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-[var(--color-text)] leading-tight">
                    {viewedSession.session_title}
                  </h2>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_BADGE_STYLE[viewedSession.status] || STATUS_BADGE_STYLE.draft}`}>
                      {STATUS_LABELS[viewedSession.status] || viewedSession.status}
                    </span>
                    {viewedSession.skill_level && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border-[var(--color-border)]">
                        <i className="bi bi-trophy-fill text-amber-500 text-[0.6rem]"></i>
                        {viewedSession.skill_level.charAt(0).toUpperCase() + viewedSession.skill_level.slice(1)}
                      </span>
                    )}
                    {viewedSession.playing_format && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border-[var(--color-border)]">
                        <i className="bi bi-people-fill text-[0.6rem]"></i>
                        {viewedSession.playing_format}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeViewModal}
                  className="size-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center hover:text-[var(--color-text)] transition-colors flex-shrink-0"
                  aria-label="Close"
                >
                  <i className="bi bi-x text-base"></i>
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="mx-4 mt-3 grid grid-cols-3 gap-2">
              {[
                { label: "Confirmed", value: viewedSession.confirmed_count, sub: `of ${viewedSession.max_players}`, icon: "bi-person-check-fill", iconColor: "text-[var(--color-lime-hover)]" },
                { label: "Pending", value: viewedSession.pending_count, sub: "requests", icon: "bi-hourglass-split", iconColor: "text-amber-500" },
                { label: "Cost", value: viewedSession.estimated_cost_per_player ? `₱${viewedSession.estimated_cost_per_player}` : "Free", sub: "per player", icon: "bi-cash-coin", iconColor: "text-[var(--color-text-muted)]" },
              ].map(({ label, value, sub, icon, iconColor }) => (
                <div key={label} className="card bg-[var(--color-bg-elevated)] p-3 flex flex-col items-center text-center gap-1 shadow-md">
                  <i className={`bi ${icon} text-sm ${iconColor}`}></i>
                  <p className="text-base font-bold text-[var(--color-text)] leading-none">{value}</p>
                  <p className="text-[0.65rem] text-[var(--color-text-muted)] leading-tight">{sub}</p>
                </div>
              ))}
            </div>

            {/* Details */}
            <div className="px-6 py-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-start gap-2">
                  <i className="bi bi-calendar3 text-sm text-[var(--color-text-subtle)] mt-0.5"></i>
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Date</p>
                    <p className="text-sm font-medium text-[var(--color-text)]">{format(new Date(viewedSession.session_date), "MMM d, yyyy")}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <i className="bi bi-clock text-sm text-[var(--color-text-subtle)] mt-0.5"></i>
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Time</p>
                    <p className="text-sm font-medium text-[var(--color-text)]">{to12Hour(viewedSession.start_time)} – {to12Hour(viewedSession.end_time)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <i className="bi bi-person-fill text-sm text-[var(--color-text-subtle)] mt-0.5"></i>
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Organizer</p>
                    <p className="text-sm font-medium text-[var(--color-text)]">{viewedSession.organizer?.display_name}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{viewedSession.organizer?.email}</p>
                  </div>
                </div>
                {viewedSession.court && (
                  <div className="flex items-start gap-2">
                    <i className="bi bi-geo-alt-fill text-sm text-[var(--color-text-subtle)] mt-0.5"></i>
                    <div>
                      <p className="text-xs text-[var(--color-text-muted)]">Court</p>
                      <p className="text-sm font-medium text-[var(--color-text)]">{viewedSession.court.name}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{viewedSession.court.address}</p>
                    </div>
                  </div>
                )}
              </div>
              {viewedSession.cancellation_reason && (
                <div className="flex items-start gap-2 border-t border-[var(--color-border)] pt-3">
                  <i className="bi bi-exclamation-circle text-sm text-red-500 mt-0.5"></i>
                  <p className="text-sm text-[var(--color-text-muted)]">{viewedSession.cancellation_reason}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[var(--color-border)] flex items-center justify-between">
              <span className="text-xs text-[var(--color-text-subtle)] flex items-center gap-1">
                <i className="bi bi-calendar3"></i>
                Created {format(new Date(viewedSession.created_at), "MMM d, yyyy")}
              </span>
              <button
                type="button"
                onClick={closeViewModal}
                className="btn btn-primary text-sm px-4 py-1.5"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
