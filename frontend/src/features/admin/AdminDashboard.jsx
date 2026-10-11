import { useState, useEffect } from "react";
import { format } from "date-fns";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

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
      <div className="d-flex align-items-center justify-content-center py-5">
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
    <div>
      <h1 className="h3 fw-bold mb-4">Admin Dashboard</h1>

      <div className="row g-4 mb-5">
        {statCards.map((stat) => (
          <div key={stat.label} className="col-xl-3 col-md-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <p className="text-muted small mb-1">{stat.label}</p>
                    <h2 className="fw-bold mb-0">{stat.value.toLocaleString()}</h2>
                  </div>
                  <div className={`bg-${stat.color} bg-opacity-10 text-${stat.color} rounded-circle d-flex align-items-center justify-content-center`} style={{ width: 48, height: 48 }}>
                    <i className={`bi ${stat.icon} fs-4`}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-0">
              <h5 className="mb-0">Sessions by Status</h5>
            </div>
            <div className="card-body">
              {stats.sessions_by_status.map((s) => (
                <div key={s.status} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                  <span className="text-capitalize">{s.status.replace("_", " ")}</span>
                  <span className="fw-bold">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-0">
              <h5 className="mb-0">Users by Role</h5>
            </div>
            <div className="card-body">
              {stats.users_by_role.map((u) => (
                <div key={u.role} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                  <span className="text-capitalize">{u.role}</span>
                  <span className="fw-bold">{u.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-0">
              <h5 className="mb-0">Recent Sessions</h5>
            </div>
            <div className="card-body p-0">
              <div className="list-group list-group-flush">
                {stats.recent_sessions.slice(0, 5).map((session) => (
                  <div key={session.id} className="list-group-item">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <div className="fw-medium">{session.session_title}</div>
                        <small className="text-muted">
                          {session.venue?.venue_name} - {format(new Date(session.session_date), "MMM d, yyyy")}
                        </small>
                      </div>
                      <span className="badge bg-secondary">{session.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-0">
              <h5 className="mb-0">Recent Users</h5>
            </div>
            <div className="card-body p-0">
              <div className="list-group list-group-flush">
                {stats.recent_users.slice(0, 5).map((u) => (
                  <div key={u.id} className="list-group-item">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <div className="fw-medium">{u.display_name}</div>
                        <small className="text-muted">{u.email}</small>
                      </div>
                      <div className="text-end">
                        <span className="badge bg-primary">{u.role}</span>
                        <br />
                        <small className="text-muted">{format(new Date(u.created_at), "MMM d, yyyy")}</small>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}