import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const REASON_LABELS = {
  inappropriate_behavior: "Inappropriate Behavior",
  fake_profile: "Fake Profile",
  misleading_session: "Misleading Session",
  spam: "Spam",
  harassment: "Harassment",
  venue_mismatch: "Wrong/Inaccurate Venue",
  unsafe_conditions: "Unsafe Conditions",
  organizer_no_show: "Organizer No-Show",
  payment_issue: "Payment Issue",
  other: "Other",
};

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "investigating", label: "Investigating" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];

const STATUS_STYLES = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  investigating: "border-blue-200 bg-blue-50 text-blue-700",
  resolved: "border-[color-mix(in_oklab,var(--color-lime),black_10%)] bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]",
  dismissed: "border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]",
};

const REASON_STYLES = "border border-[var(--color-border-strong)]/40 bg-[var(--color-surface)] text-[var(--color-text)]";

function StatusBadge({ status }) {
  const meta = STATUSES.find((s) => s.value === status);
  return (
    <span className={`status-badge border ${STATUS_STYLES[status] || STATUS_STYLES.dismissed}`}>
      {meta?.label || status}
    </span>
  );
}

function ReportModal({ report, onClose, onSave, onNavigateToSession, updating, error }) {
  const [status, setStatus] = useState(report.status);
  const [notes, setNotes] = useState(report.resolution_notes || "");

  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const reporter = report.reporter;
  const reported = report.reportedUser;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-4 pt-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Report details"
        className="card relative w-full max-w-lg p-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero header */}
        <div className="bg-[var(--color-bg-muted)] px-6 pt-6 pb-5 rounded-t-[inherit]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[var(--color-text)] leading-tight">Report Details</h2>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">
                <i className="bi bi-calendar3 mr-1"></i>
                Submitted {format(new Date(report.created_at), "MMM d, yyyy · h:mm a")}
              </p>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <StatusBadge status={report.status} />
                <span className={`status-badge border ${REASON_STYLES}`}>
                  {REASON_LABELS[report.reason] || report.reason}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="size-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center hover:text-[var(--color-text)] transition-colors flex-shrink-0"
              aria-label="Close"
            >
              <i className="bi bi-x text-base"></i>
            </button>
          </div>
        </div>

        {/* People cards */}
        <div className="mx-4 mt-3 grid grid-cols-2 gap-2">
          {[{ label: "Reporter", user: reporter, icon: "bi-flag-fill", iconColor: "text-amber-500" },
            { label: "Reported User", user: reported, icon: "bi-person-x-fill", iconColor: "text-red-500" }
          ].map(({ label, user, icon, iconColor }) => (
            <div key={label} className="card bg-[var(--color-bg-elevated)] p-3 shadow-md">
              <div className="flex items-center gap-1.5 mb-2">
                <i className={`bi ${icon} text-xs ${iconColor}`}></i>
                <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">{label}</p>
              </div>
              <p className="text-sm font-semibold text-[var(--color-text)] leading-tight">{user?.display_name || "Unknown"}</p>
              <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">{user?.email || "—"}</p>
            </div>
          ))}
        </div>

        {/* Info grid */}
        <div className="px-6 py-4 space-y-3">
          {report.session && (
            <div className="flex items-start gap-2">
              <i className="bi bi-controller text-sm text-[var(--color-text-subtle)] mt-0.5"></i>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Linked Session</p>
                <button
                  type="button"
                  onClick={() => onNavigateToSession(report.session.id)}
                  className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-lime-hover)] flex items-center gap-1 group transition-colors"
                >
                  {report.session.session_title}
                  <i className="bi bi-arrow-right text-xs opacity-0 group-hover:opacity-100 transition-opacity"></i>
                </button>
              </div>
            </div>
          )}
          {report.description && (
            <div className="flex items-start gap-2">
              <i className="bi bi-chat-left-text text-sm text-[var(--color-text-subtle)] mt-0.5"></i>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Description</p>
                <p className="text-sm text-[var(--color-text-muted)] whitespace-pre-line leading-relaxed">{report.description}</p>
              </div>
            </div>
          )}
        </div>

        {/* Action section */}
        <div className="px-6 pb-5 border-t border-[var(--color-border)] pt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="report-status" className="label">Status</label>
              <select
                id="report-status"
                className="input h-9 py-1.5 text-sm"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUSES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="report-notes" className="label">Resolution notes</label>
              <textarea
                id="report-notes"
                rows={3}
                maxLength={2000}
                className="input resize-y"
                placeholder="Add notes about how this report was handled..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost text-sm px-4 py-1.5" onClick={onClose} disabled={updating}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary text-sm px-4 py-1.5"
              onClick={() => onSave(report.id, status, notes)}
              disabled={updating}
            >
              {updating ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportManagement() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [saveError, setSaveError] = useState("");

  const fetchReports = async (page = 1, status = statusFilter) => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 20 };
      if (status) params.status = status;
      const response = await adminService.listReports(params);
      setReports(response.data);
      setPagination(response.pagination);
    } catch (err) {
      console.error("Failed to load reports:", err);
      setError("Failed to load reports. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    fetchReports(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    fetchReports(1, value);
  };

  const openReportModal = (report) => {
    setSaveError("");
    setSelectedReport(report);
  };

  const closeReportModal = () => {
    setSelectedReport(null);
    setSaveError("");
  };

  const handleNavigateToSession = (sessionId) => {
    closeReportModal();
    navigate(`/admin/sessions?highlight=${sessionId}`);
  };

  const saveReport = async (reportId, status, resolutionNotes) => {
    setUpdating(true);
    setSaveError("");
    try {
      await adminService.updateReport(reportId, { status, resolution_notes: resolutionNotes });
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, status, resolution_notes: resolutionNotes } : r
        )
      );
      closeReportModal();
    } catch (err) {
      setSaveError(err.message || "Failed to update report.");
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const response = await adminService.listReports({ page: 1, limit: 20 });
        if (!active) return;
        setReports(response.data);
        setPagination(response.pagination);
      } catch (err) {
        if (!active) return;
        console.error("Failed to load reports:", err);
        setError("Failed to load reports. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const pageNumbers = [];
  if (pagination.totalPages <= 5) {
    for (let i = 1; i <= pagination.totalPages; i++) pageNumbers.push(i);
  } else if (pagination.page <= 3) {
    for (let i = 1; i <= 5; i++) pageNumbers.push(i);
  } else if (pagination.page >= pagination.totalPages - 2) {
    for (let i = pagination.totalPages - 4; i <= pagination.totalPages; i++) pageNumbers.push(i);
  } else {
    for (let i = pagination.page - 2; i <= pagination.page + 2; i++) pageNumbers.push(i);
  }

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--color-text)]">
          Report Management
        </h1>
        <p className="mt-2 text-base text-[var(--color-text-muted)]">
          Review and resolve reports submitted by players.
        </p>
      </div>

      <div className="card mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="report-filter" className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wide">
            Filter by status
          </label>
          <select
            id="report-filter"
            className="input h-8 w-auto py-1 text-sm"
            value={statusFilter}
            onChange={(event) => handleStatusFilterChange(event.target.value)}
          >
            <option value="">All statuses</option>
            {STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {error ? (
          <div className="p-10 text-center">
            <i className="bi bi-exclamation-triangle text-2xl text-[var(--color-text-subtle)]"></i>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">{error}</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="p-10 text-center">
            <i className="bi bi-flag text-3xl text-[var(--color-text-subtle)]"></i>
            <p className="mt-3 font-medium text-[var(--color-text)]">No reports found</p>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {statusFilter ? "No reports match this status." : "There are no reports to review yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)]">
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Reporter
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Reported User
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Reason
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Session
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Date
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr
                    key={report.id}
                    className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-muted)]"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--color-text)]">
                        {report.reporter?.display_name || "Unknown"}
                      </div>
                      <div className="text-xs text-[var(--color-text-muted)]">
                        {report.reporter?.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--color-text)]">
                        {report.reportedUser?.display_name || "Unknown"}
                      </div>
                      <div className="text-xs text-[var(--color-text-muted)]">
                        {report.reportedUser?.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`status-badge ${REASON_STYLES}`}>
                        {REASON_LABELS[report.reason] || report.reason}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--color-text-muted)]">
                      {report.session ? report.session.session_title : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={report.status} />
                    </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-[var(--color-text-muted)]">
                    {format(new Date(report.created_at), "MMM d, yyyy · h:mm a")}
                  </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openReportModal(report)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-muted)]"
                      >
                        <i className="bi bi-eye"></i> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!error && pagination.totalPages > 1 && (
          <div className="border-t border-[var(--color-border)] px-4 py-3">
            <nav className="pagination-nav" aria-label="Reports pagination" style={{ marginTop: 0 }}>
              <ul className="pagination-list">
                <li className={`page-item ${pagination.page === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    aria-label="Previous page"
                  >
                    <i className="bi bi-chevron-left" aria-hidden="true"></i>
                  </button>
                </li>
                {pageNumbers.map((pageNum) => (
                  <li key={pageNum} className={`page-item ${pagination.page === pageNum ? "active" : ""}`}>
                    <button
                      className="page-btn"
                      onClick={() => handlePageChange(pageNum)}
                      aria-current={pagination.page === pageNum ? "page" : undefined}
                    >
                      {pageNum}
                    </button>
                  </li>
                ))}
                <li className={`page-item ${pagination.page === pagination.totalPages ? "disabled" : ""}`}>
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

      {selectedReport && (
        <ReportModal
          report={selectedReport}
          onClose={closeReportModal}
          onSave={saveReport}
          onNavigateToSession={handleNavigateToSession}
          updating={updating}
          error={saveError}
        />
      )}
    </div>
  );
}
