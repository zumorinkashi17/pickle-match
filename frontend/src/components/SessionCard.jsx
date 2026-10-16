import { Link } from "react-router-dom";
import { format } from "date-fns";
import { API_ORIGIN } from "../services/api";

const STATUS_CONFIG = {
  published: { label: "Open", class: "status-open" },
  full: { label: "Full", class: "status-full" },
  completed: { label: "Completed", class: "status-completed" },
  cancelled: { label: "Cancelled", class: "status-cancelled" },
  draft: { label: "Draft", class: "status-draft" },
};

const FORMAT_LABELS = { singles: "Singles", doubles: "Doubles" };
const SKILL_LABELS = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", expert: "Expert", all: "All Levels" };

function formatTime12(time) {
  if (!time) return "";
  const [h, m] = time.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

function resolveImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function SessionCard({ session, showOrganizer = true }) {
  const sessionDate = new Date(session.session_date);
  const status = STATUS_CONFIG[session.status] || { label: session.status, class: "status-draft" };
  const openSlots = session.open_slots ?? (session.max_players - (session.confirmed_count || 0));
  const isOpen = session.status === "published" && openSlots > 0;
  const organizerImage = resolveImageUrl(session.organizer?.profile_image);

  return (
    <article className="session-card" style={{ "--status-color": `var(--${status.class})` }}>
      <div className="card-header-row">
        <h3 className="card-title">{session.session_title}</h3>
        <span className={`status-badge ${status.class}`}>{status.label}</span>
      </div>

      <dl className="card-meta">
        <div className="meta-row">
          <i className="bi bi-calendar-event" aria-hidden="true"></i>
          <span>{format(sessionDate, "EEEE, MMM d, yyyy")}</span>
        </div>
        <div className="meta-row">
          <i className="bi bi-clock" aria-hidden="true"></i>
          <span>{formatTime12(session.start_time)} - {formatTime12(session.end_time)}</span>
        </div>
        <div className="meta-row">
          <i className="bi bi-geo-alt" aria-hidden="true"></i>
          <span>{session.venue?.venue_name}, {session.venue?.city_or_area}</span>
        </div>
      </dl>

      <div className="card-tags">
        <span className="tag">
          <i className="bi bi-people" aria-hidden="true"></i>
          {FORMAT_LABELS[session.playing_format] || session.playing_format}
        </span>
        <span className="tag">
          <i className="bi bi-award" aria-hidden="true"></i>
          {SKILL_LABELS[session.skill_level] || session.skill_level}
        </span>
      </div>

      <div className="card-players">
        <span className="players-count">
          <i className="bi bi-person-check" aria-hidden="true"></i>
          <span>{session.confirmed_count || 0} / {session.max_players}</span>
        </span>
        {isOpen && <span className="slots-badge">{openSlots} left</span>}
      </div>

      {showOrganizer && session.organizer && (
        <div className="card-organizer">
          <div className="organizer-avatar">
            {organizerImage ? (
              <img src={organizerImage} alt="" />
            ) : (
              <i className="bi bi-person-fill"></i>
            )}
          </div>
          <span className="organizer-name">Organized by {session.organizer.display_name}</span>
        </div>
      )}

      <Link to={`/sessions/${session.id}`} className="card-action">
        View Details
      </Link>
    </article>
  );
}