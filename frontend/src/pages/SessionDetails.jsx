import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import Swal from "sweetalert2";
import { joinRequestService } from "../services/joinRequestService";
import { sessionService } from "../services/sessionService";
import { reviewService } from "../services/reviewService";
import { RatingStars, RatingStarsInput } from "../components/RatingStars";
import { ReportModal } from "../components/ReportModal";
import { useAuth } from "../contexts/AuthContext";
import { PageSkeleton } from "../components/Skeleton";
import { API_ORIGIN } from "../services/api";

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

const STATUS_META = {
  published: { label: "Open", class: "status-open" },
  full: { label: "Full", class: "status-full" },
  completed: { label: "Completed", class: "status-completed" },
  cancelled: { label: "Cancelled", class: "status-cancelled" },
  draft: { label: "Draft", class: "status-draft" },
};

const PARTICIPANT_STATUS_META = {
  approved: { label: "Confirmed", class: "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]" },
  pending: { label: "Waitlisted", class: "bg-amber-50 text-amber-600" },
  waitlisted: { label: "Waitlisted", class: "bg-amber-50 text-amber-600" },
  rejected: { label: "Declined", class: "bg-red-50 text-red-600" },
};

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

function DetailItem({ icon, label, value, href, actionLabel }) {
  if (!value) return null;

  const body = (
    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text)]">
      <span className="break-words">{value}</span>
      {href && actionLabel && (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-lime-hover)]">
          {actionLabel}
          <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
        </span>
      )}
    </span>
  );

  return (
    <div className="flex items-start gap-3">
      <span
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
        aria-hidden="true"
      >
        <i className={`bi ${icon}`}></i>
      </span>
      <div className="min-w-0">
        <span className="block text-xs font-medium uppercase tracking-wide text-[var(--color-text-subtle)]">
          {label}
        </span>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--color-lime-hover)]"
          >
            {body}
          </a>
        ) : (
          body
        )}
      </div>
    </div>
  );
}

function ParticipantAvatar({ path, alt }) {
  const url = resolveImageUrl(path);
  if (url) {
    return <img src={url} alt={alt} className="h-9 w-9 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-muted)] text-[var(--color-text-subtle)]"
      aria-hidden="true"
    >
      <i className="bi bi-person-fill"></i>
    </span>
  );
}

export function SessionDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [proofUploading, setProofUploading] = useState(false);
  const [myReview, setMyReview] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);

  const playerLink = (playerId) =>
    playerId && playerId === user?.id ? "/profile" : `/players/${playerId}`;

  const notify = (type, text) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const refresh = async () => {
    try {
      const response = await sessionService.getById(id);
      setSession(response.data);
    } catch (err) {
      notify("error", err.message || "Failed to refresh session");
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const response = await sessionService.getById(id);
        if (!cancelled) {
          setSession(response.data);
          setError("");
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load session");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!session || session.status !== "completed" || !user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const response = await reviewService.getBySession(session.id);
        const mine = (response.data || []).find(
          (r) => r.reviewer_id === user.id && r.reviewed_user_id === session.organizer_id
        );
        if (!cancelled) setMyReview(mine || null);
      } catch {
        if (!cancelled) setMyReview(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, user?.id]);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setActionLoading(true);
    try {
      await joinRequestService.create(id);
      notify(
        "success",
        user?.id === session?.organizer_id
          ? "You're now confirmed as a player!"
          : "Join request submitted successfully!"
      );
      refresh();
    } catch (err) {
      notify("error", err.message || "Failed to submit request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!session?.user_participation) return;
    setActionLoading(true);
    try {
      await joinRequestService.cancel(session.user_participation.id);
      notify("success", "Request cancelled");
      refresh();
    } catch (err) {
      notify("error", err.message || "Failed to cancel request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleProofSelect = (event) => {
    setProofFile(event.target.files?.[0] || null);
  };

  const handleProofUpload = async () => {
    if (!proofFile || !session?.user_participation) return;
    setProofUploading(true);
    try {
      await joinRequestService.uploadProof(session.user_participation.id, proofFile);
      notify("success", "Proof of payment uploaded");
      setProofFile(null);
      refresh();
    } catch (err) {
      notify("error", err.message || "Failed to upload proof");
    } finally {
      setProofUploading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewRating) {
      notify("error", "Please select a rating first");
      return;
    }
    setReviewSubmitting(true);
    try {
      await reviewService.create(session.id, {
        reviewed_user_id: session.organizer_id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      notify("success", "Thanks! Your rating was submitted.");
      setMyReview({ rating: reviewRating });
      setReviewRating(0);
      setReviewComment("");
    } catch (err) {
      notify("error", err.message || "Failed to submit review");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleCancelSession = async () => {
    const result = await Swal.fire({
      title: "Cancel this session?",
      text: "All confirmed participants will be notified.",
      input: "textarea",
      inputPlaceholder: "Reason (optional)...",
      inputAttributes: { "aria-label": "Cancellation reason" },
      showCancelButton: true,
      confirmButtonText: "Cancel session",
      cancelButtonText: "Keep session",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        popup: "swal-mini",
        confirmButton: "swal-mini-btn swal-mini-confirm",
        cancelButton: "swal-mini-btn swal-mini-cancel",
      },
    });
    if (!result.isConfirmed) return;

    setActionLoading(true);
    try {
      await sessionService.cancel(id, result.value || "");
      navigate("/my-sessions");
    } catch (err) {
      notify("error", err.message || "Failed to cancel session");
      setActionLoading(false);
    }
  };

  const handleCompleteSession = async () => {
    setActionLoading(true);
    try {
      await sessionService.complete(id);
      notify("success", "Session marked as completed");
      refresh();
    } catch (err) {
      notify("error", err.message || "Failed to complete session");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestAction = async (requestId, action, needsProofConfirm = false) => {
    if (action === "approve" && needsProofConfirm) {
      const result = await Swal.fire({
        title: "Approve without proof?",
        text: "This player hasn't uploaded proof of payment.",
        showCancelButton: true,
        confirmButtonText: "Approve",
        cancelButtonText: "Cancel",
        reverseButtons: true,
        buttonsStyling: false,
        customClass: {
          popup: "swal-mini",
          confirmButton: "swal-mini-btn swal-mini-confirm",
          cancelButton: "swal-mini-btn swal-mini-cancel",
        },
      });
      if (!result.isConfirmed) return;
    }

    setActionLoading(true);
    try {
      await joinRequestService[action](requestId);
      notify("success", action === "approve" ? "Request approved" : "Request declined");
      refresh();
    } catch (err) {
      notify("error", err.message || "Failed to update request");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <PageSkeleton />;
  }

  if (error && !session) {
    return (
      <div className="container-page py-8">
        <div className="browse-empty">
          <div className="browse-empty__icon" aria-hidden="true">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Session not found</h3>
          <p>{error}</p>
          <Link to="/browse" className="btn btn-primary">
            Browse sessions
          </Link>
        </div>
      </div>
    );
  }

  if (!session) return null;

  const sessionDate = new Date(session.session_date);
  const statusMeta = STATUS_META[session.status] || { label: session.status, class: "status-draft" };
  const isOrganizer = isAuthenticated && user?.id === session.organizer_id;
  const isAdmin = user?.role === "admin";
  const isParticipant = session.user_participation?.status === "approved";
  const isPending = session.user_participation?.status === "pending";
  const confirmedCount = session.confirmed_count || 0;
  const openSlots = session.open_slots ?? session.max_players - confirmedCount;
  const canJoin = session.status === "published" && openSlots > 0 && !isParticipant && !isPending && !isOrganizer && !isAdmin;
  const canJoinAsOrganizer =
    isOrganizer && !isParticipant && !isPending && session.status === "published" && openSlots > 0 && !isAdmin;
  const canManage = isOrganizer && (session.status === "published" || session.status === "full");

  const venueAddress = session.venue?.address || "";
  const venueArea = session.venue?.city_or_area || "";
  const locationText =
    venueAddress && venueArea && !venueAddress.includes(venueArea)
      ? `${venueAddress}, ${venueArea}`
      : venueAddress || venueArea;

  const mapQuery = [session.venue?.venue_name, locationText].filter(Boolean).join(", ");
  const directionsUrl = mapQuery
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`
    : null;

  const qrUrl = resolveImageUrl(session.payment_qr_image);
  const proofUrl = resolveImageUrl(session.user_participation?.payment_proof_image);
  const requiresPayment = Boolean(session.payment_qr_image || session.estimated_cost_per_player);

  const closeReason = (() => {
    if (session.status === "full") return "This session is full.";
    if (session.status === "cancelled") return "This session has been cancelled.";
    if (session.status === "completed") return "This session has been completed.";
    if (isOrganizer) return "You are the organizer of this session.";
    return "Registration is closed.";
  })();

  const participants = (session.participants || []).filter((p) => p.status !== "cancelled");

  const canReviewOrganizer =
    session.status === "completed" && isParticipant && !isOrganizer && Boolean(session.organizer_id);

  return (
    <div className="container-page py-6 lg:py-8">
      <Link
        to="/browse"
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)]"
      >
        <i className="bi bi-arrow-left" aria-hidden="true"></i>
        Back to sessions
      </Link>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
              {session.session_title}
            </h1>
            <span className={`status-badge ${statusMeta.class}`}>{statusMeta.label}</span>
          </div>
          {session.organizer && (
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              Organized by{" "}
              <Link
                to={playerLink(session.organizer.id)}
                className="font-medium text-[var(--color-text)] transition-colors hover:text-[var(--color-lime-hover)]"
              >
                {session.organizer.display_name}
              </Link>
            </p>
          )}
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/edit-session/${session.id}`} className="btn btn-secondary px-4 py-2 text-sm">
              <i className="bi bi-pencil" aria-hidden="true"></i>
              Edit
            </Link>
            {session.status !== "completed" && (
              <button
                type="button"
                onClick={handleCompleteSession}
                disabled={actionLoading}
                className="btn btn-secondary px-4 py-2 text-sm"
              >
                <i className="bi bi-check2-circle" aria-hidden="true"></i>
                Mark complete
              </button>
            )}
            <button
              type="button"
              onClick={handleCancelSession}
              disabled={actionLoading}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] border border-red-200 bg-[var(--color-bg-elevated)] px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              <i className="bi bi-x-lg" aria-hidden="true"></i>
              Cancel
            </button>
          </div>
        )}
      </header>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mb-6 flex items-center gap-2 rounded-[var(--radius-md)] border px-4 py-3 text-sm font-medium ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-[var(--color-lime)] bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
          }`}
        >
          <i
            className={`bi ${feedback.type === "error" ? "bi-exclamation-circle" : "bi-check-circle"}`}
            aria-hidden="true"
          ></i>
          {feedback.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {canReviewOrganizer && (
            <section className="card p-5 sm:p-6">
              <h2 className="mb-1 text-base font-semibold text-[var(--color-text)]">Rate the organizer</h2>
              {myReview ? (
                <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-text-muted)]">
                  <i className="bi bi-check-circle-fill text-[var(--color-lime-hover)]" aria-hidden="true"></i>
                  You rated {session.organizer?.display_name || "the organizer"}
                  <RatingStars rating={myReview.rating} />
                  Thanks for your feedback!
                </div>
              ) : (
                <>
                  <p className="mb-3 text-sm text-[var(--color-text-muted)]">
                    How was {session.organizer?.display_name || "the organizer"}? Your feedback helps other
                    players decide who to play with.
                  </p>
                  <RatingStarsInput
                    value={reviewRating}
                    onChange={setReviewRating}
                    size={28}
                    disabled={reviewSubmitting}
                  />
                  <textarea
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    rows={3}
                    maxLength={2000}
                    placeholder="Share a few words about the session (optional)"
                    className="mt-3 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-[var(--color-lime)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSubmitReview}
                    disabled={reviewSubmitting || !reviewRating}
                    className="btn btn-primary mt-3"
                  >
                    {reviewSubmitting ? "Submitting..." : "Submit rating"}
                  </button>
                </>
              )}
            </section>
          )}

          <section className="card p-5 sm:p-6">
            {session.description && (
              <p className="mb-6 leading-relaxed text-[var(--color-text-muted)]">{session.description}</p>
            )}

            <h2 className="mb-4 text-base font-semibold text-[var(--color-text)]">Session details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                icon="bi-calendar-event"
                label="Date"
                value={format(sessionDate, "EEEE, MMM d, yyyy")}
              />
              <DetailItem
                icon="bi-clock"
                label="Time"
                value={`${formatTime12(session.start_time)} - ${formatTime12(session.end_time)}`}
              />
              <DetailItem icon="bi-geo-alt" label="Venue" value={session.venue?.venue_name || "TBD"} />
              <DetailItem
                icon="bi-map"
                label="Location"
                value={locationText || "TBD"}
              />
              <DetailItem
                icon="bi-people"
                label="Format"
                value={PLAYING_FORMATS[session.playing_format] || session.playing_format}
              />
              <DetailItem
                icon="bi-award"
                label="Skill level"
                value={SKILL_LEVELS[session.skill_level] || session.skill_level}
              />
              <DetailItem
                icon="bi-person-check"
                label="Players"
                value={`${confirmedCount} / ${session.max_players}`}
              />
              {session.estimated_cost_per_player && (
                <DetailItem
                  icon="bi-cash-coin"
                  label="Est. cost"
                  value={`₱${session.estimated_cost_per_player} per player`}
                />
              )}
            </div>

            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary mt-6 w-full justify-center text-sm sm:w-auto"
              >
                <i className="bi bi-geo-alt" aria-hidden="true"></i>
                Get directions
              </a>
            )}
          </section>

          <div className={`grid gap-6 ${qrUrl ? "sm:grid-cols-2" : ""}`}>
            {qrUrl && (
              <section className="card p-5 sm:p-6">
                <h2 className="mb-1 text-base font-semibold text-[var(--color-text)]">Payment</h2>
                <p className="mb-4 text-sm text-[var(--color-text-muted)]">
                  Scan the QR code to pay your share.
                  {session.estimated_cost_per_player
                    ? ` Estimated at ₱${session.estimated_cost_per_player} per player.`
                    : ""}
                </p>
                <div className="flex justify-center">
                  <img
                    src={qrUrl}
                    alt="Payment QR code"
                    className="w-full max-w-[220px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-2"
                    loading="lazy"
                  />
                </div>
              </section>
            )}

            <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--color-text)]">Participants</h2>
              <span className="text-sm text-[var(--color-text-muted)]">
                {confirmedCount} / {session.max_players} confirmed
              </span>
            </div>

            {participants.length > 0 ? (
              <ul className="divide-y divide-[var(--color-border)]">
                {participants.map((p) => {
                  const status = PARTICIPANT_STATUS_META[p.status] || {
                    label: p.status,
                    class: "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]",
                  };
                  return (
                    <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                      {p.user?.id ? (
                        <Link
                          to={playerLink(p.user.id)}
                          aria-label={`View ${p.user.display_name}'s profile`}
                          className="shrink-0"
                        >
                          <ParticipantAvatar path={p.user?.profile_image} alt={p.user?.display_name} />
                        </Link>
                      ) : (
                        <ParticipantAvatar path={p.user?.profile_image} alt={p.user?.display_name} />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {p.user?.id ? (
                            <Link
                              to={playerLink(p.user.id)}
                              className="truncate font-medium text-[var(--color-text)] transition-colors hover:text-[var(--color-lime-hover)]"
                            >
                              {p.user?.display_name}
                            </Link>
                          ) : (
                            <span className="truncate font-medium text-[var(--color-text)]">
                              {p.user?.display_name}
                            </span>
                          )}
                          {p.user?.id === session.organizer_id && (
                            <span className="text-xs text-[var(--color-text-subtle)]">Organizer</span>
                          )}
                        </div>
                        <span className="text-xs text-[var(--color-text-muted)]">
                          {SKILL_LEVELS[p.user?.skill_level] || "Skill not set"}
                        </span>
                      </div>

                      {isOrganizer &&
                        (p.payment_proof_image ? (
                          <a
                            href={resolveImageUrl(p.payment_proof_image)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0"
                            title="View proof of payment"
                          >
                            <img
                              src={resolveImageUrl(p.payment_proof_image)}
                              alt={`${p.user?.display_name} payment proof`}
                              className="h-9 w-9 rounded-[var(--radius-md)] border border-[var(--color-border)] object-cover"
                            />
                          </a>
                        ) : (
                          p.status === "pending" &&
                          requiresPayment && (
                            <span className="shrink-0 text-xs text-[var(--color-text-subtle)]">No proof yet</span>
                          )
                        ))}

                      <span className={`status-badge ${status.class}`}>{status.label}</span>

                      {isOrganizer && p.status === "pending" && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleRequestAction(
                                p.id,
                                "approve",
                                requiresPayment && !p.payment_proof_image
                              )
                            }
                            disabled={actionLoading}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-lime-hover)] transition-colors hover:bg-[var(--color-lime-bg)] disabled:opacity-50"
                            aria-label={`Approve ${p.user?.display_name}`}
                          >
                            <i className="bi bi-check-lg" aria-hidden="true"></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestAction(p.id, "reject")}
                            disabled={actionLoading}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                            aria-label={`Decline ${p.user?.display_name}`}
                          >
                            <i className="bi bi-x-lg" aria-hidden="true"></i>
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">No participants yet.</p>
            )}
            </section>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <aside className="card p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-[var(--color-text)]">Join this session</h2>

            {isAdmin ? (
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] px-4 py-3 text-sm font-medium text-[var(--color-text-muted)]">
                <i className="bi bi-shield-lock" aria-hidden="true"></i>
                Admins can&apos;t join sessions.
              </div>
            ) : isParticipant ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-lime-bg)] px-4 py-3 text-sm font-medium text-[var(--color-lime-hover)]">
                  <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                  You&apos;re confirmed!
                </div>
                {isOrganizer && session.status !== "completed" && (
                  <button
                    type="button"
                    onClick={handleCancelRequest}
                    disabled={actionLoading}
                    className="btn btn-primary w-full"
                  >
                    <i className="bi bi-x-circle" aria-hidden="true"></i>
                    Cancel my spot
                  </button>
                )}
              </div>
            ) : isPending ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-amber-50 px-4 py-3 text-sm font-medium text-amber-600">
                  <i className="bi bi-hourglass-split" aria-hidden="true"></i>
                  You&apos;re waitlisted — awaiting organizer approval
                </div>

                {requiresPayment && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
                    <p className="mb-1 text-sm font-medium text-[var(--color-text)]">Proof of payment</p>
                    <p className="mb-3 text-xs text-[var(--color-text-muted)]">
                      Upload a screenshot of your payment so the organizer can review it before approving you.
                    </p>

                    {proofUrl && (
                      <img
                        src={proofUrl}
                        alt="Your payment proof"
                        className="mb-3 w-full max-w-[200px] rounded-[var(--radius-md)] border border-[var(--color-border)]"
                      />
                    )}

                    <label className="btn btn-secondary w-full cursor-pointer justify-center text-sm">
                      <i className="bi bi-upload" aria-hidden="true"></i>
                      <span className="max-w-[180px] truncate">
                        {proofFile ? proofFile.name : proofUrl ? "Replace proof" : "Choose image"}
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleProofSelect} />
                    </label>

                    {proofFile && (
                      <button
                        type="button"
                        onClick={handleProofUpload}
                        disabled={proofUploading}
                        className="btn btn-primary mt-2 w-full text-sm"
                      >
                        {proofUploading ? "Uploading..." : "Upload proof"}
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCancelRequest}
                  disabled={actionLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                >
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                  Cancel request
                </button>
              </div>
            ) : canJoin || canJoinAsOrganizer ? (
              <button
                type="button"
                onClick={handleJoin}
                disabled={actionLoading}
                className="btn btn-primary w-full"
              >
                {actionLoading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-dark-blue)] border-t-transparent"></span>
                    Submitting...
                  </>
                ) : canJoinAsOrganizer ? (
                  <>
                    <i className="bi bi-person-plus" aria-hidden="true"></i>
                    Join as a player
                  </>
                ) : (
                  "Request to join"
                )}
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] px-4 py-3 text-sm font-medium text-[var(--color-text-muted)]">
                <i className="bi bi-info-circle" aria-hidden="true"></i>
                {closeReason}
              </div>
            )}

            <div className="mt-4 border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-text-muted)]">
              {openSlots > 0
                ? `${openSlots} slot${openSlots !== 1 ? "s" : ""} available`
                : "No slots available"}
            </div>
          </aside>

          {session.organizer && (
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[var(--color-text)]">Organizer</h2>
                {isAuthenticated && !isOrganizer && (
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-subtle)] transition-colors hover:text-[var(--color-text)]"
                  >
                    <i className="bi bi-flag" aria-hidden="true"></i>
                    Report
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to={playerLink(session.organizer.id)}
                  aria-label={`View ${session.organizer.display_name}'s profile`}
                  className="shrink-0"
                >
                  <ParticipantAvatar path={session.organizer.profile_image} alt={session.organizer.display_name} />
                </Link>
                <div className="min-w-0">
                  <Link
                    to={playerLink(session.organizer.id)}
                    className="block truncate font-medium text-[var(--color-text)] transition-colors hover:text-[var(--color-lime-hover)]"
                  >
                    {session.organizer.display_name}
                  </Link>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {SKILL_LEVELS[session.organizer.skill_level] || "Skill not set"}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {reportOpen && session.organizer && (
        <ReportModal
          reportedUserId={session.organizer.id}
          reportedUserName={session.organizer.display_name}
          sessionId={session.id}
          sessionTitle={session.session_title}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
