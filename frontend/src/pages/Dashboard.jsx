import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "../hooks/useAuth";
import { joinRequestService } from "../services/joinRequestService";
import { notificationService } from "../services/notificationService";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { SessionCard } from "../components/SessionCard";

export function Dashboard() {
  const { user } = useAuth();
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("upcoming");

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
        setPendingRequests(requestsRes.data.filter((r) => r.status === "pending"));
        setNotifications(notifRes.data.notifications);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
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
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Welcome back, {user?.display_name}!</h1>
          <p className="text-muted mb-0">Here's what's happening with your pickleball sessions</p>
        </div>
        <Link to="/create-session" className="btn btn-primary">
          <i className="bi bi-plus-circle me-2"></i>Create Session
        </Link>
      </div>

      <ul className="nav nav-tabs mb-4" id="dashboardTabs" role="tablist">
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "upcoming" ? "active" : ""}`}
            onClick={() => setActiveTab("upcoming")}
            role="tab"
          >
            Upcoming Sessions {upcomingSessions.length > 0 && <span className="badge bg-primary ms-1">{upcomingSessions.length}</span>}
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "requests" ? "active" : ""}`}
            onClick={() => setActiveTab("requests")}
            role="tab"
          >
            My Requests {pendingRequests.length > 0 && <span className="badge bg-warning text-dark ms-1">{pendingRequests.length}</span>}
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "notifications" ? "active" : ""}`}
            onClick={() => setActiveTab("notifications")}
            role="tab"
          >
            Notifications {notifications.filter((n) => !n.is_read).length > 0 && <span className="badge bg-danger ms-1">{notifications.filter((n) => !n.is_read).length}</span>}
          </button>
        </li>
      </ul>

      <div className="tab-content">
        <div className={`tab-pane fade ${activeTab === "upcoming" ? "show active" : ""}`} role="tabpanel">
          {upcomingSessions.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-calendar-x text-muted" style={{ fontSize: "4rem" }}></i>
              <h4 className="mt-3 text-muted">No upcoming sessions</h4>
              <p className="text-muted">Browse available sessions or create your own</p>
              <Link to="/browse" className="btn btn-primary mt-3">Find a Game</Link>
            </div>
          ) : (
            <div className="row g-4">
              {upcomingSessions.map((session) => (
                <div key={session.id} className="col-md-6 col-lg-4">
                  <SessionCard session={session} showOrganizer={true} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`tab-pane fade ${activeTab === "requests" ? "show active" : ""}`} role="tabpanel">
          {pendingRequests.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-hourglass-split text-muted" style={{ fontSize: "4rem" }}></i>
              <h4 className="mt-3 text-muted">No pending requests</h4>
              <p className="text-muted">Your join requests will appear here</p>
              <Link to="/browse" className="btn btn-primary mt-3">Browse Sessions</Link>
            </div>
          ) : (
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead>
                      <tr>
                        <th>Session</th>
                        <th>Date & Time</th>
                        <th>Venue</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingRequests.map((request) => (
                        <tr key={request.id}>
                          <td>
                            <div className="fw-medium">{request.session?.session_title}</div>
                            <small className="text-muted">Organized by {request.session?.organizer?.display_name}</small>
                          </td>
                          <td>
                            <small>{format(new Date(request.session?.session_date), "MMM d, yyyy")}</small>
                            <br />
                            <small className="text-muted">{request.session?.start_time} - {request.session?.end_time}</small>
                          </td>
                          <td>
                            <small>{request.session?.venue?.venue_name}</small>
                            <br />
                            <small className="text-muted">{request.session?.venue?.city_or_area}</small>
                          </td>
                          <td>
                            <span className="badge bg-warning text-dark">Pending</span>
                            <br />
                            <small className="text-muted">Since {format(new Date(request.requested_at), "MMM d")}</small>
                          </td>
                          <td>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => joinRequestService.cancel(request.id).then(() => window.location.reload())}
                            >
                              <i className="bi bi-x"></i> Cancel
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`tab-pane fade ${activeTab === "notifications" ? "show active" : ""}`} role="tabpanel">
          {notifications.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-bell-slash text-muted" style={{ fontSize: "4rem" }}></i>
              <h4 className="mt-3 text-muted">No notifications</h4>
              <p className="text-muted">You're all caught up!</p>
            </div>
          ) : (
            <div className="list-group list-group-flush">
              {notifications.map((notification) => (
                <Link
                  key={notification.id}
                  to={notification.related_session_id ? `/sessions/${notification.related_session_id}` : "#"}
                  className={`list-group-item list-group-item-action ${!notification.is_read ? "fw-bold" : ""}`}
                  onClick={() => !notification.is_read && notificationService.markAsRead(notification.id)}
                >
                  <div className="d-flex w-100 justify-content-between">
                    <h6 className="mb-1">{notification.title}</h6>
                    <small className="text-muted">{format(new Date(notification.created_at), "MMM d, h:mm a")}</small>
                  </div>
                  <p className="mb-1">{notification.message}</p>
                  {!notification.is_read && <span className="badge bg-primary">New</span>}
                </Link>
              ))}
            </div>
          )}
          <div className="text-center mt-3">
            <Link to="/notifications" className="btn btn-outline-primary">View All Notifications</Link>
          </div>
        </div>
      </div>
    </div>
  );
}