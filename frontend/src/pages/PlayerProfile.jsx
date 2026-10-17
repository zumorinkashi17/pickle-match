import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { format } from "date-fns";
import { userService } from "../services/userService";
import { API_ORIGIN } from "../services/api";
import { PageSkeleton } from "../components/Skeleton";
import { RatingStars } from "../components/RatingStars";
import { ReportModal } from "../components/ReportModal";
import { useAuth } from "../contexts/AuthContext";

const SKILL_LEVELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  all: "All Levels",
};

const SESSION_STATUS = {
  published: { label: "Open", class: "status-open" },
  full: { label: "Full", class: "status-full" },
  completed: { label: "Completed", class: "status-completed" },
  cancelled: { label: "Cancelled", class: "status-cancelled" },
  draft: { label: "Draft", class: "status-draft" },
};

function resolveImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

function Avatar({ path, alt, size = 64 }) {
  const url = resolveImageUrl(path);
  if (url) {
    return (
      <img
        src={url}
        alt={alt}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-muted)] text-[var(--color-text-subtle)]"
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      aria-hidden="true"
    >
      <i className="bi bi-person-fill"></i>
    </span>
  );
}

function ActivityRow({ session }) {
  const status = SESSION_STATUS[session.status] || { label: session.status, class: "status-draft" };
  return (
    <li>
      <Link
        to={`/sessions/${session.id}`}
        className="flex items-center justify-between gap-3 py-3 transition-colors hover:text-[var(--color-lime-hover)]"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium text-[var(--color-text)]">
            {session.session_title}
          </span>
          <span className="mt-0.5 block text-xs text-[var(--color-text-muted)]">
            {format(new Date(session.session_date), "EEE, MMM d, yyyy")}
            {session.start_time ? ` · ${session.start_time.slice(0, 5)}` : ""}
          </span>
        </span>
        <span className={`status-badge shrink-0 ${status.class}`}>{status.label}</span>
      </Link>
    </li>
  );
}

export function PlayerProfile() {
  const { id } = useParams();
  const { user } = useAuth();

  const playerLink = (playerId) =>
    playerId && playerId === user?.id ? "/profile" : `/players/${playerId}`;
  const [profile, setProfile] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [profileRes, activityRes] = await Promise.all([
          userService.getProfile(id),
          userService.getActivity(id).catch(() => ({ data: { upcoming: [], past: [] } })),
        ]);
        if (cancelled) return;
        setProfile(profileRes.data);
        setActivity(activityRes.data);
        setError("");
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load player profile");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container-page py-6 lg:py-8">
        <PageSkeleton />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container-page py-8">
        <div className="browse-empty">
          <div className="browse-empty__icon" aria-hidden="true">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Player not found</h3>
          <p>{error || "This player profile is unavailable."}</p>
          <Link to="/browse" className="btn btn-primary">
            Browse sessions
          </Link>
        </div>
      </div>
    );
  }

  const hasRating = profile.total_reviews > 0 && profile.average_rating != null;
  const upcoming = activity?.upcoming || [];
  const past = activity?.past || [];
  const reviews = profile.recent_reviews || [];

  return (
    <div className="container-page py-6 lg:py-8">
      <Link
        to="/browse"
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)]"
      >
        <i className="bi bi-arrow-left" aria-hidden="true"></i>
        Back to sessions
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="card relative p-5 sm:p-6">
            {user && user.id !== profile.id && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="absolute right-4 top-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-subtle)] transition-colors hover:text-[var(--color-text)]"
              >
                <i className="bi bi-flag" aria-hidden="true"></i>
                Report
              </button>
            )}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar path={profile.profile_image} alt={profile.display_name} size={80} />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl font-bold text-[var(--color-text)]">
                  {profile.display_name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--color-text-muted)]">
                  {profile.skill_level && (
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-award" aria-hidden="true"></i>
                      {SKILL_LEVELS[profile.skill_level] || profile.skill_level}
                    </span>
                  )}
                  {profile.general_location && (
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-geo-alt" aria-hidden="true"></i>
                      {profile.general_location}
                    </span>
                  )}
                  {profile.created_at && (
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-calendar3" aria-hidden="true"></i>
                      Joined {format(new Date(profile.created_at), "MMM yyyy")}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <span className="inline-flex items-center gap-2">
                    <RatingStars rating={hasRating ? profile.average_rating : 0} />
                    <span className="font-medium text-[var(--color-text)]">
                      {hasRating ? parseFloat(profile.average_rating).toFixed(1) : "No ratings yet"}
                    </span>
                    {hasRating && (
                      <span className="text-[var(--color-text-subtle)]">
                        ({profile.total_reviews})
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-text-muted)]">
                    <i className="bi bi-calendar-check" aria-hidden="true"></i>
                    {profile.organized_sessions_count || 0} sessions organized
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-[var(--color-text)]">About</h2>
            {profile.bio ? (
              <p className="whitespace-pre-line leading-relaxed text-[var(--color-text-muted)]">
                {profile.bio}
              </p>
            ) : (
              <p className="py-2 text-sm text-[var(--color-text-muted)]">
                No bio provided yet.
              </p>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-[var(--color-text)]">Reviews</h2>
            {reviews.length > 0 ? (
              <ul className="divide-y divide-[var(--color-border)]">
                {reviews.map((review) => (
                  <li key={review.id} className="py-4">
                    <div className="flex items-center gap-3">
                      <Link
                        to={playerLink(review.reviewer?.id)}
                        className="shrink-0"
                      >
                        <Avatar
                          path={review.reviewer?.profile_image}
                          alt={review.reviewer?.display_name}
                          size={36}
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          to={playerLink(review.reviewer?.id)}
                          className="block truncate text-sm font-medium text-[var(--color-text)] transition-colors hover:text-[var(--color-lime-hover)]"
                        >
                          {review.reviewer?.display_name || "Player"}
                        </Link>
                        <div className="mt-0.5">
                          <RatingStars rating={review.rating} size={13} />
                        </div>
                      </div>
                      {review.created_at && (
                        <span className="shrink-0 text-xs text-[var(--color-text-subtle)]">
                          {format(new Date(review.created_at), "MMM d, yyyy")}
                        </span>
                      )}
                    </div>
                    {review.comment && (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                        {review.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-[var(--color-text-muted)]">
                No reviews yet for this player.
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-[var(--color-text)]">Upcoming sessions</h2>
            {upcoming.length > 0 ? (
              <ul className="divide-y divide-[var(--color-border)]">
                {upcoming.map((session) => (
                  <ActivityRow key={session.id} session={session} />
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-[var(--color-text-muted)]">No upcoming sessions.</p>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-[var(--color-text)]">Past sessions</h2>
            {past.length > 0 ? (
              <ul className="divide-y divide-[var(--color-border)]">
                {past.map((session) => (
                  <ActivityRow key={session.id} session={session} />
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-[var(--color-text-muted)]">No past sessions.</p>
            )}
          </section>
        </div>
      </div>

      {reportOpen && (
        <ReportModal
          reportedUserId={profile.id}
          reportedUserName={profile.display_name}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
