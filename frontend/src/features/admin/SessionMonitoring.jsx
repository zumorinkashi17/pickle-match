import { useState, useEffect } from "react";
import { format } from "date-fns";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const STATUS_LABELS = {
  published: "Open",
  full: "Full",
  completed: "Completed",
  cancelled: "Cancelled",
  draft: "Draft",
};

const STATUS_COLORS = {
  published: "success",
  full: "warning",
  completed: "secondary",
  cancelled: "danger",
  draft: "info",
};

export function SessionMonitoring() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [filters, setFilters] = useState({ status: "", search: "" });

  const fetchSessions = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 20, ...filters };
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

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    fetchSessions(1);
  };

  const handlePageChange = (page) => {
    fetchSessions(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="h3 fw-bold mb-4">Session Monitoring</h1>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <form>
            <div className="row g-3">
              <div className="col-md-4">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by title or organizer..."
                  defaultValue={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                />
              </div>
              <div className="col-md-3">
                <select
                  className="form-select"
                  defaultValue={filters.status}
                  onChange={(e) => handleFilterChange("status", e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="published">Open</option>
                  <option value="full">Full</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Session</th>
                <th>Organizer</th>
                <th>Venue</th>
                <th>Date & Time</th>
                <th>Players</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td>
                    <div className="fw-medium">{session.session_title}</div>
                  </td>
                  <td>
                    <div>{session.organizer?.display_name}</div>
                    <small className="text-muted">{session.organizer?.email}</small>
                  </td>
                  <td>
                    <div>{session.venue?.venue_name}</div>
                    <small className="text-muted">{session.venue?.city_or_area}</small>
                  </td>
                  <td>
                    <div>{format(new Date(session.session_date), "MMM d, yyyy")}</div>
                    <small className="text-muted">{session.start_time} - {session.end_time}</small>
                  </td>
                  <td>
                    <div>{session.confirmed_count || 0} / {session.max_players}</div>
                  </td>
                  <td>
                    <span className={`badge bg-${STATUS_COLORS[session.status] || "secondary"}`}>
                      {STATUS_LABELS[session.status] || session.status}
                    </span>
                  </td>
                  <td>{format(new Date(session.created_at), "MMM d, yyyy")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="card-footer bg-white border-0">
            <nav aria-label="Sessions pagination">
              <ul className="pagination justify-content-center mb-0">
                <li className={`page-item ${pagination.page === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-link"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    <i className="bi bi-chevron-left"></i>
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
                    <li key={pageNum} className={`page-item ${pagination.page === pageNum ? "active" : ""}`}>
                      <button className="page-link" onClick={() => handlePageChange(pageNum)}>
                        {pageNum}
                      </button>
                    </li>
                  );
                })}
                <li className={`page-item ${pagination.page === pagination.totalPages ? "disabled" : ""}`}>
                  <button
                    className="page-link"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}