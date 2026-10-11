import { Link } from "react-router-dom";
import { format } from "date-fns";

export function SessionCard({ session, showOrganizer = true }) {
  const sessionDate = new Date(session.session_date);
  const isUpcoming = sessionDate >= new Date();
  const statusColors = {
    published: "bg-success",
    full: "bg-warning text-dark",
    completed: "bg-secondary",
    cancelled: "bg-danger",
    draft: "bg-info",
  };

  const statusLabels = {
    published: "Open",
    full: "Full",
    completed: "Completed",
    cancelled: "Cancelled",
    draft: "Draft",
  };

  const formatLabels = {
    singles: "Singles",
    doubles: "Doubles",
  };

  const skillLabels = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
    expert: "Expert",
    all: "All Levels",
  };

  const statusBadgeClass = statusColors[session.status] || "bg-secondary";
  const openSlots = session.open_slots ?? (session.max_players - (session.confirmed_count || 0));

  return (
    <div className="card h-100 shadow-sm border-0 session-card">
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <h5 className="card-title mb-0">{session.session_title}</h5>
          <span className={`badge ${statusBadgeClass}`}>{statusLabels[session.status] || session.status}</span>
        </div>

        <div className="text-muted small mb-3">
          <div className="d-flex align-items-center gap-1 mb-1">
            <i className="bi bi-calendar-event"></i>
            <span>{format(sessionDate, "EEEE, MMM d, yyyy")}</span>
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
          <div className="d-flex flex-wrap gap-1 mb-2">
            <span className="badge bg-light text-dark border">
              <i className="bi bi-people me-1"></i>{formatLabels[session.playing_format] || session.playing_format}
            </span>
            <span className="badge bg-light text-dark border">
              <i className="bi bi-award me-1"></i>{skillLabels[session.skill_level] || session.skill_level}
            </span>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <span className="text-muted small">
              {session.confirmed_count || 0} / {session.max_players} players
            </span>
            {openSlots > 0 && session.status === "published" && (
              <span className="badge bg-success">{openSlots} slots left</span>
            )}
          </div>
        </div>

        {showOrganizer && session.organizer && (
          <div className="d-flex align-items-center gap-2 mb-3 pt-2 border-top">
            {session.organizer.profile_image ? (
              <img src={session.organizer.profile_image} alt={session.organizer.display_name} className="rounded-circle" style={{ width: 32, height: 32 }} />
            ) : (
              <div className="bg-light rounded-circle d-flex align-items-center justify-content-center" style={{ width: 32, height: 32 }}>
                <i className="bi bi-person-fill text-muted"></i>
              </div>
            )}
            <span className="text-muted small">Organized by {session.organizer.display_name}</span>
          </div>
        )}

        <Link to={`/sessions/${session.id}`} className="btn btn-primary mt-auto w-100">
          View Details
        </Link>
      </div>
    </div>
  );
}