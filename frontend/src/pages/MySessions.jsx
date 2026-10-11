import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "../hooks/useAuth";
import { joinRequestService } from "../services/joinRequestService";
import { sessionService } from "../services/sessionService";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { SessionCard } from "../components/SessionCard";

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
        setOrganizedSessions(organizedRes.data);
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
    return (
      <div className="d-flex align-items-center justify-content-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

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

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 fw-bold mb-0">My Sessions</h1>
      </div>

      <ul className="nav nav-tabs mb-4" role="tablist">
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "organized" ? "active" : ""}`}
            onClick={() => setActiveTab("organized")}
            role="tab"
          >
            Organized {organizedSessions.length > 0 && <span className="badge bg-primary ms-1">{organizedSessions.length}</span>}
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "joined" ? "active" : ""}`}
            onClick={() => setActiveTab("joined")}
            role="tab"
          >
            Joined (Upcoming) {joinedSessions.length > 0 && <span className="badge bg-success ms-1">{joinedSessions.length}</span>}
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "past" ? "active" : ""}`}
            onClick={() => setActiveTab("past")}
            role="tab"
          >
            Past Sessions {pastSessions.length > 0 && <span className="badge bg-secondary ms-1">{pastSessions.length}</span>}
          </button>
        </li>
      </ul>

      {sessions.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-calendar-x text-muted" style={{ fontSize: "4rem" }}></i>
          <h4 className="mt-3 text-muted">
            {activeTab === "organized" ? "No organized sessions" :
             activeTab === "joined" ? "No joined sessions" :
             "No past sessions"}
          </h4>
          <p className="text-muted">
            {activeTab === "organized" ? "Create your first session to get started" :
             activeTab === "joined" ? "Browse available sessions to join" :
             "Your completed sessions will appear here"}
          </p>
          {activeTab !== "past" && <Link to="/browse" className="btn btn-primary mt-3">Browse Sessions</Link>}
          {activeTab === "organized" && <Link to="/create-session" className="btn btn-primary mt-3 ms-2">Create Session</Link>}
        </div>
      ) : (
        <div className="row g-4">
          {sessions.map((session) => (
            <div key={session.id} className="col-md-6 col-lg-4">
              <div className="card h-100 shadow-sm border-0 session-card">
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="card-title mb-0">{session.session_title}</h5>
                    <span className={`badge bg-${STATUS_COLORS[session.status] || "secondary"}`}>
                      {STATUS_LABELS[session.status] || session.status}
                    </span>
                  </div>

                  <div className="text-muted small mb-3">
                    <div className="d-flex align-items-center gap-1 mb-1">
                      <i className="bi bi-calendar-event"></i>
                      <span>{format(new Date(session.session_date), "EEEE, MMM d, yyyy")}</span>
                    </div>
                    <div className="d-flex align-items-center gap-1 mb-1">
                      <i className="bi bi-clock"></i>
                      <span>{session.start_time} - {session.end_time}</span>
                    </div>
                    <div className="d-flex align-items-center gap-1">
                      <i className="bi bi-geo-alt"></i>
                      <span>{session.venue?.venue_name}, {session.venue?.city_or_area}</span>
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="text-muted small">
                        {session.confirmed_count || 0} / {session.max_players} players
                      </span>
                      {session.status === "published" && session.open_slots > 0 && (
                        <span className="badge bg-success">{session.open_slots} slots left</span>
                      )}
                    </div>
                  </div>

                  <div className="d-flex gap-2 mt-auto">
                    <Link to={`/sessions/${session.id}`} className="btn btn-primary flex-grow-1">
                      View Details
                    </Link>
                    {activeTab === "organized" && (session.status === "published" || session.status === "full") && (
                      <Link to={`/edit-session/${session.id}`} className="btn btn-outline-secondary">
                        <i className="bi bi-pencil"></i>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}