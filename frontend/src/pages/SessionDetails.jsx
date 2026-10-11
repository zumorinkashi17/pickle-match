import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { sessionService } from "../services/sessionService";
import { joinRequestService } from "../services/joinRequestService";
import { useAuth } from "../hooks/useAuth";
import { LoadingSpinner } from "../components/LoadingSpinner";

const PLAYING_FORMATS = {
  singles: "Singles",
  doubles: "Doubles",
};

const SKILL_LEVELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  all: "All Levels",
};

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

export function SessionDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");

  const fetchSession = async () => {
    setLoading(true);
    try {
      const response = await sessionService.getById(id);
      setSession(response.data);
    } catch (err) {
      setError(err.message || "Failed to load session");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [id]);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/sessions/${id}` } });
      return;
    }
    setActionLoading(true);
    try {
      await joinRequestService.create(id);
      setError("Join request submitted successfully!");
      setTimeout(() => setError(""), 3000);
      fetchSession();
    } catch (err) {
      setError(err.message || "Failed to submit request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!session?.user_participation) return;
    setActionLoading(true);
    try {
      await joinRequestService.cancel(session.user_participation.id);
      setError("Request cancelled");
      setTimeout(() => setError(""), 3000);
      fetchSession();
    } catch (err) {
      setError(err.message || "Failed to cancel request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelSession = async () => {
    setActionLoading(true);
    try {
      await sessionService.cancel(id, cancellationReason);
      navigate("/my-sessions");
    } catch (err) {
      setError(err.message || "Failed to cancel session");
    } finally {
      setActionLoading(false);
      setShowCancelModal(false);
    }
  };

  const handleCompleteSession = async () => {
    setActionLoading(true);
    try {
      await sessionService.complete(id);
      fetchSession();
    } catch (err) {
      setError(err.message || "Failed to complete session");
    } finally {
      setActionLoading(false);
    }
  };

  const approveRequest = async (requestId) => {
    setActionLoading(true);
    try {
      await joinRequestService.approve(requestId);
      setError("Request approved!");
      setTimeout(() => setError(""), 3000);
      fetchSession();
    } catch (err) {
      setError(err.message || "Failed to approve request");
    } finally {
      setActionLoading(false);
    }
  };

  const rejectRequest = async (requestId) => {
    setActionLoading(true);
    try {
      await joinRequestService.reject(requestId);
      setError("Request rejected");
      setTimeout(() => setError(""), 3000);
      fetchSession();
    } catch (err) {
      setError(err.message || "Failed to reject request");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-exclamation-triangle text-danger" style={{ fontSize: "4rem" }}></i>
        <h4 className="mt-3">Session Not Found</h4>
        <p className="text-muted">{error}</p>
        <Link to="/browse" className="btn btn-primary mt-3">Browse Sessions</Link>
      </div>
    );
  }

  if (!session) return null;

  const sessionDate = new Date(session.session_date);
  const isOrganizer = isAuthenticated && user.id === session.organizer_id;
  const isParticipant = session.user_participation?.status === "approved";
  const isPending = session.user_participation?.status === "pending";
  const openSlots = session.open_slots ?? (session.max_players - (session.confirmed_count || 0));
  const canJoin = session.status === "published" && openSlots > 0 && !isParticipant && !isPending && !isOrganizer;
  const canCancelRequest = isPending;
  const canManage = isOrganizer && (session.status === "published" || session.status === "full");

  return (
    <div className="container">
      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError("")}></button>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h2 className="mb-1">{session.session_title}</h2>
                  <span className={`badge bg-${STATUS_COLORS[session.status] || "secondary"}`}>
                    {STATUS_LABELS[session.status] || session.status}
                  </span>
                </div>
                {canManage && (
                  <div className="btn-group">
                    <Link to={`/edit-session/${session.id}`} className="btn btn-outline-primary">
                      <i className="bi bi-pencil me-1"></i>Edit
                    </Link>
                    <button
                      className="btn btn-outline-danger"
                      data-bs-toggle="modal"
                      data-bs-target="#cancelSessionModal"
                    >
                      <i className="bi bi-x-circle me-1"></i>Cancel
                    </button>
                  </div>
                )}
              </div>

              {session.description && (
                <p className="text-muted mb-4">{session.description}</p>
              )}

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-calendar-event text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Date</small>
                      <span className="fw-medium">{format(sessionDate, "EEEE, MMM d, yyyy")}</span>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-clock text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Time</small>
                      <span className="fw-medium">{session.start_time} - {session.end_time}</span>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-geo-alt text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Venue</small>
                      <span className="fw-medium">{session.venue?.venue_name}</span>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-map text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Location</small>
                      <span className="fw-medium">{session.venue?.address}, {session.venue?.city_or_area}</span>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-people text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Format</small>
                      <span className="fw-medium">{PLAYING_FORMATS[session.playing_format] || session.playing_format}</span>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-award text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Skill Level</small>
                      <span className="fw-medium">{SKILL_LEVELS[session.skill_level] || session.skill_level}</span>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-2 text-muted">
                    <i className="bi bi-person-check text-primary fs-4"></i>
                    <div>
                      <small className="text-muted d-block">Players</small>
                      <span className="fw-medium">{session.confirmed_count || 0} / {session.max_players}</span>
                    </div>
                  </div>
                </div>
                {session.estimated_cost_per_player && (
                  <div className="col-md-6">
                    <div className="d-flex align-items-center gap-2 text-muted">
                      <i className="bi bi-currency-dollar text-primary fs-4"></i>
                      <div>
                        <small className="text-muted d-block">Est. Cost</small>
                        <span className="fw-medium">${session.estimated_cost_per_player} per player</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="card bg-light border-0">
                <div className="card-body">
                  <h5 className="mb-3"><i className="bi bi-people me-2"></i>Participants</h5>
                  {session.participants && session.participants.length > 0 ? (
                    <div className="table-responsive">
                      <table className="table table-hover mb-0">
                        <thead>
                          <tr>
                            <th>Player</th>
                            <th>Skill</th>
                            <th>Status</th>
                            {isOrganizer && <th>Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {session.participants.map((p) => (
                            <tr key={p.id}>
                              <td>
                                <div className="d-flex align-items-center gap-2">
                                  {p.user.profile_image ? (
                                    <img src={p.user.profile_image} alt={p.user.display_name} className="rounded-circle" style={{ width: 36, height: 36 }} />
                                  ) : (
                                    <div className="bg-secondary bg-opacity-25 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 36, height: 36 }}>
                                      <i className="bi bi-person-fill text-secondary"></i>
                                    </div>
                                  )}
                                  <div>
                                    <div className="fw-medium">{p.user.display_name}</div>
                                    {p.user === session.organizer && <small className="text-muted">Organizer</small>}
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="badge bg-light text-dark border">
                                  {SKILL_LEVELS[p.user.skill_level] || "N/A"}
                                </span>
                              </td>
                              <td>
                                <span className={`badge bg-${p.status === "approved" ? "success" : p.status === "pending" ? "warning" : p.status === "rejected" ? "danger" : "secondary"}`}>
                                  {p.status}
                                </span>
                              </td>
                              {isOrganizer && p.status === "pending" && (
                                <td>
                                  <div className="btn-group btn-group-sm">
                                    <button
                                      className="btn btn-outline-success"
                                      onClick={() => approveRequest(p.id)}
                                    >
                                      <i className="bi bi-check"></i>
                                    </button>
                                    <button
                                      className="btn btn-outline-danger"
                                      onClick={() => rejectRequest(p.id)}
                                    >
                                      <i className="bi bi-x"></i>
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-muted mb-0">No participants yet</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h5 className="mb-3"><i className="bi bi-person me-2"></i>Organizer</h5>
              <div className="d-flex align-items-center gap-3">
                {session.organizer.profile_image ? (
                  <img src={session.organizer.profile_image} alt={session.organizer.display_name} className="rounded-circle" style={{ width: 64, height: 64 }} />
                ) : (
                  <div className="bg-secondary bg-opacity-25 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 64, height: 64 }}>
                    <i className="bi bi-person-fill text-secondary fs-2"></i>
                  </div>
                )}
                <div>
                  <h6 className="mb-1">{session.organizer.display_name}</h6>
                  <p className="text-muted small mb-0">Skill: {SKILL_LEVELS[session.organizer.skill_level] || "Not specified"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: 100 }}>
            <div className="card-body">
              <h5 className="mb-3">Join This Session</h5>

              {isParticipant ? (
                <div className="alert alert-success">
                  <i className="bi bi-check-circle-fill me-2"></i>You're confirmed!
                </div>
              ) : isPending ? (
                <div className="alert alert-warning">
                  <i className="bi bi-clock-fill me-2"></i>Request pending approval
                  <div className="mt-2">
                    <button
                      className="btn btn-outline-danger btn-sm"
                      onClick={handleCancelRequest}
                      disabled={actionLoading}
                    >
                      Cancel Request
                    </button>
                  </div>
                </div>
              ) : canJoin ? (
                <button
                  className="btn btn-primary btn-lg w-100 mb-2"
                  onClick={handleJoin}
                  disabled={actionLoading}
                >
                  {actionLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>Submitting...
                    </>
                  ) : (
                    "Request to Join"
                  )}
                </button>
              ) : (
                <div className="alert alert-info">
                  {session.status === "full" ? "This session is full" :
                   session.status === "cancelled" ? "This session has been cancelled" :
                   session.status === "completed" ? "This session has been completed" :
                   isOrganizer ? "You are the organizer" : "Registration closed"}
                </div>
              )}

              <hr className="my-3" />

              <div className="text-center">
                <small className="text-muted">
                  {openSlots > 0 ? `${openSlots} slot${openSlots !== 1 ? "s" : ""} available` : "No slots available"}
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="modal fade" id="cancelSessionModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Cancel Session</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to cancel this session? All confirmed participants will be notified.</p>
              <div className="mb-3">
                <label className="form-label">Reason (optional)</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="Enter cancellation reason..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Close</button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleCancelSession}
                disabled={actionLoading}
              >
                {actionLoading ? "Cancelling..." : "Cancel Session"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}