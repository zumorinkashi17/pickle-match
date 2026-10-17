import { useState } from "react";
import Swal from "sweetalert2";
import { reportService } from "../services/reportService";

const USER_REPORT_REASONS = [
  { value: "inappropriate_behavior", label: "Inappropriate behavior" },
  { value: "fake_profile", label: "Fake profile" },
  { value: "misleading_session", label: "Misleading session" },
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "other", label: "Other" },
];

const SESSION_REPORT_REASONS = [
  { value: "misleading_session", label: "Misleading session details" },
  { value: "venue_mismatch", label: "Wrong or inaccurate venue" },
  { value: "unsafe_conditions", label: "Unsafe playing conditions" },
  { value: "organizer_no_show", label: "Organizer didn't show up" },
  { value: "payment_issue", label: "Payment or fee issue" },
  { value: "other", label: "Other" },
];

export function ReportModal({
  reportedUserId,
  reportedUserName,
  sessionId,
  sessionTitle,
  onClose,
}) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isSessionReport = Boolean(sessionId);
  const reasons = isSessionReport ? SESSION_REPORT_REASONS : USER_REPORT_REASONS;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!reason) {
      setError("Please select a reason.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await reportService.create({
        reported_user_id: reportedUserId,
        reason,
        description: description.trim() || undefined,
        ...(sessionId ? { session_id: sessionId } : {}),
      });

      onClose();
      Swal.fire({
        icon: "success",
        title: "Report submitted",
        text: "Thank you. Our admins will review this report.",
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false,
        toast: true,
        position: "center",
        customClass: { popup: "swal-small" },
      });
    } catch (err) {
      setError(err.message || "Failed to submit report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Report ${reportedUserName}`}
        className="card w-full max-w-md p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[var(--color-text)]">
              {isSessionReport ? "Report session" : "Report user"}
            </h2>
            <p className="mt-0.5 truncate text-sm text-[var(--color-text-muted)]">
              {isSessionReport
                ? `Reporting ${reportedUserName}${sessionTitle ? ` — "${sessionTitle}"` : ""}`
                : `Reporting ${reportedUserName}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 text-[var(--color-text-subtle)] transition-colors hover:text-[var(--color-text)]"
            aria-label="Close"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        {sessionId && (
          <p className="mt-3 flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] px-3 py-2 text-xs text-[var(--color-text-muted)]">
            <i className="bi bi-calendar-event mt-0.5 shrink-0" aria-hidden="true"></i>
            <span>
              This report will be linked to the session
              {sessionTitle ? ` "${sessionTitle}"` : ""}.
            </span>
          </p>
        )}

        <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="report-reason" className="label">
              Reason
            </label>
            <select
              id="report-reason"
              className="input"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            >
              <option value="">{isSessionReport ? "Select a session issue" : "Select a reason"}</option>
              {reasons.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-description" className="label">
              Details (optional)
            </label>
            <textarea
              id="report-description"
              rows={4}
              maxLength={2000}
              placeholder={
                isSessionReport
                  ? "Add any details about what went wrong with this session..."
                  : "Add any details that will help our admins review this report..."
              }
              className="input"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
