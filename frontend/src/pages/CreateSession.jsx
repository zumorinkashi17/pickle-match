import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { sessionService } from "../services/sessionService";
import { pickleballCourtService } from "../services/pickleballCourtService";
import { API_ORIGIN } from "../services/api";

function resolveImageUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

const PLAYING_FORMATS = [
  { value: "singles", label: "Singles" },
  { value: "doubles", label: "Doubles" },
];

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
  { value: "all", label: "All Levels" },
];

function FormSection({ icon, title, children }) {
  return (
    <section className="card mb-5">
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-5 py-3.5">
        <i className={`bi ${icon} text-[var(--color-lime-hover)]`} aria-hidden="true"></i>
        <h2 className="text-sm font-semibold text-[var(--color-text)]">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-red-600">{message}</p>;
}

export function CreateSession() {
  const navigate = useNavigate();
  const { id: sessionId } = useParams();
  const isEdit = Boolean(sessionId);
  const [courts, setCourts] = useState([]);
  const [loadingCourts, setLoadingCourts] = useState(true);
  const [loadingSession, setLoadingSession] = useState(isEdit);
  const [courtQuery, setCourtQuery] = useState("");
  const [courtOpen, setCourtOpen] = useState(false);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState("");
  const [existingQrUrl, setExistingQrUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm({
    defaultValues: {
      playing_format: "doubles",
      skill_level: "all",
      max_players: 4,
      court_id: "",
      organizer_playing: true,
    },
  });

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const loadCourts = async () => {
      try {
        const response = await pickleballCourtService.list({ limit: 200, status: "active" });
        setCourts(response.courts ?? []);
      } catch (err) {
        console.error("Failed to load courts:", err);
      } finally {
        setLoadingCourts(false);
      }
    };
    loadCourts();
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    const loadSession = async () => {
      try {
        const response = await sessionService.getById(sessionId);
        if (cancelled) return;
        const s = response.data;
        reset({
          session_title: s.session_title || "",
          description: s.description || "",
          playing_format: s.playing_format || "doubles",
          skill_level: s.skill_level || "all",
          max_players: s.max_players || 4,
          session_date: s.session_date ? String(s.session_date).split("T")[0] : "",
          start_time: s.start_time ? String(s.start_time).slice(0, 5) : "",
          end_time: s.end_time ? String(s.end_time).slice(0, 5) : "",
          estimated_cost_per_player: s.estimated_cost_per_player ?? "",
          court_id: s.court_id || "",
        });
        if (s.court) {
          setSelectedCourt(s.court);
          setCourtQuery(s.court.name || "");
        }
        if (s.payment_qr_image) {
          setExistingQrUrl(resolveImageUrl(s.payment_qr_image));
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load session");
      } finally {
        if (!cancelled) setLoadingSession(false);
      }
    };
    loadSession();
    return () => {
      cancelled = true;
    };
  }, [sessionId, reset]);

  useEffect(() => {
    return () => {
      if (qrPreview) URL.revokeObjectURL(qrPreview);
    };
  }, [qrPreview]);

  const filteredCourts = useMemo(() => {
    const list = Array.isArray(courts) ? courts : [];
    const query = courtQuery.trim().toLowerCase();
    if (!query || (selectedCourt && selectedCourt.name?.toLowerCase() === query)) return list;
    return list.filter(
      (court) =>
        (court.name || "").toLowerCase().includes(query) ||
        (court.address || "").toLowerCase().includes(query)
    );
  }, [courts, courtQuery, selectedCourt]);

  const selectCourt = (court) => {
    setSelectedCourt(court);
    setCourtQuery(court.name);
    setValue("court_id", court.id, { shouldValidate: true });
    clearErrors("court_id");
    setCourtOpen(false);
  };

  const handleCourtQueryChange = (value) => {
    setCourtQuery(value);
    setCourtOpen(true);
    if (selectedCourt && value !== selectedCourt.name) {
      setSelectedCourt(null);
      setValue("court_id", "", { shouldValidate: false });
    }
  };

  const handleQrChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Payment QR must be an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Payment QR image must be smaller than 5 MB");
      return;
    }
    setError("");
    setQrFile(file);
    setQrPreview(URL.createObjectURL(file));
  };

  const clearQr = () => {
    setQrFile(null);
    setQrPreview("");
    setExistingQrUrl("");
  };

  const onSubmit = async (data) => {
    setError("");
    setSubmitting(true);
    try {
      let paymentQrImage;
      if (qrFile) {
        const upload = await sessionService.uploadPaymentQr(qrFile);
        paymentQrImage = upload.data.url;
      } else if (isEdit) {
        paymentQrImage = existingQrUrl || "";
      }

      const { estimated_cost_per_player, organizer_playing, ...rest } = data;
      const sessionData = {
        ...rest,
        max_players: parseInt(data.max_players, 10),
      };
      if (!isEdit) {
        sessionData.organizer_playing = !!organizer_playing;
      }
      if (estimated_cost_per_player) {
        sessionData.estimated_cost_per_player = parseFloat(estimated_cost_per_player);
      }
      if (paymentQrImage !== undefined) {
        sessionData.payment_qr_image = paymentQrImage;
      }

      if (isEdit) {
        await sessionService.update(sessionId, sessionData);
        navigate(`/sessions/${sessionId}`);
        return;
      }

      const response = await sessionService.create(sessionData);
      navigate(`/sessions/${response.data.id}`);
    } catch (err) {
      setError(err.message || `Failed to ${isEdit ? "update" : "create"} session`);
      setSubmitting(false);
    }
  };

  if (loadingSession) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center py-16 text-[var(--color-text-muted)]">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-lime-hover)] border-t-transparent"></span>
        <p className="mt-3 text-sm">Loading session...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
          {isEdit ? "Edit Session" : "Create New Session"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          {isEdit
            ? "Update the details of your session."
            : "Organize a pickleball game and find players."}
        </p>
      </header>

      {error && (
        <div
          className="mb-5 flex items-start gap-2 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          <i className="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss"
            className="text-red-500 transition-colors hover:text-red-700"
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormSection icon="bi-info-circle" title="Session Details">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="session_title" className="label">
                Session Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="session_title"
                placeholder="e.g., Saturday Morning Doubles"
                className={errors.session_title ? "input border-red-400" : "input"}
                {...register("session_title", {
                  required: "Session title is required",
                  minLength: { value: 3, message: "Title must be at least 3 characters" },
                  maxLength: { value: 255, message: "Title must be less than 255 characters" },
                })}
              />
              <FieldError message={errors.session_title?.message} />
            </div>

            <div>
              <label htmlFor="playing_format" className="label">
                Format <span className="text-red-500">*</span>
              </label>
              <select
                id="playing_format"
                className={errors.playing_format ? "input border-red-400" : "input"}
                {...register("playing_format", { required: "Format is required" })}
              >
                {PLAYING_FORMATS.map((format) => (
                  <option key={format.value} value={format.value}>
                    {format.label}
                  </option>
                ))}
              </select>
              <FieldError message={errors.playing_format?.message} />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="description" className="label">
                Description
              </label>
              <textarea
                id="description"
                rows={3}
                placeholder="Add details about the session, rules, what to bring, etc."
                className={errors.description ? "input border-red-400" : "input"}
                {...register("description", {
                  maxLength: { value: 2000, message: "Description must be less than 2000 characters" },
                })}
              />
              <FieldError message={errors.description?.message} />
            </div>

            <div>
              <label htmlFor="skill_level" className="label">
                Skill Level <span className="text-red-500">*</span>
              </label>
              <select
                id="skill_level"
                className={errors.skill_level ? "input border-red-400" : "input"}
                {...register("skill_level", { required: "Skill level is required" })}
              >
                {SKILL_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
              <FieldError message={errors.skill_level?.message} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="max_players" className="label">
                Max Players <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="max_players"
                min="2"
                max="50"
                className={errors.max_players ? "input border-red-400" : "input"}
                {...register("max_players", {
                  required: "Max players is required",
                  min: { value: 2, message: "At least 2 players required" },
                  max: { value: 50, message: "Maximum 50 players" },
                  valueAsNumber: true,
                })}
              />
              <FieldError message={errors.max_players?.message} />
            </div>

            <div className="sm:col-span-3 sm:max-w-xs">
              <label htmlFor="estimated_cost_per_player" className="label">
                Est. Cost / Player <span className="text-[var(--color-text-subtle)]">(optional)</span>
              </label>
              <input
                type="number"
                id="estimated_cost_per_player"
                min="0"
                step="0.01"
                placeholder="0.00"
                className={errors.estimated_cost_per_player ? "input border-red-400" : "input"}
                {...register("estimated_cost_per_player", {
                  min: { value: 0, message: "Cost must be positive" },
                  valueAsNumber: true,
                })}
              />
              <FieldError message={errors.estimated_cost_per_player?.message} />
            </div>

            {!isEdit && (
              <div className="sm:col-span-3">
                <label className="inline-flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-[var(--color-border)] accent-[var(--color-lime-hover)]"
                    {...register("organizer_playing")}
                  />
                  <span className="text-sm font-medium text-[var(--color-text)]">
                    I&apos;m playing in this session
                  </span>
                </label>
                <p className="mt-1 text-xs text-[var(--color-text-subtle)]">
                  When checked, you&apos;ll be added as a confirmed participant. Uncheck if you&apos;re
                  only organizing.
                </p>
              </div>
            )}
          </div>
        </FormSection>

        <FormSection icon="bi-calendar-clock" title="Date & Time">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="session_date" className="label">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                id="session_date"
                min={today}
                className={errors.session_date ? "input border-red-400" : "input"}
                {...register("session_date", { required: "Date is required" })}
              />
              <FieldError message={errors.session_date?.message} />
            </div>

            <div>
              <label htmlFor="start_time" className="label">
                Start Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                id="start_time"
                className={errors.start_time ? "input border-red-400" : "input"}
                {...register("start_time", { required: "Start time is required" })}
              />
              <FieldError message={errors.start_time?.message} />
            </div>

            <div>
              <label htmlFor="end_time" className="label">
                End Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                id="end_time"
                className={errors.end_time ? "input border-red-400" : "input"}
                {...register("end_time", {
                  required: "End time is required",
                  validate: (value) => {
                    const startTime = watch("start_time");
                    if (startTime && value <= startTime) return "End time must be after start time";
                    return true;
                  },
                })}
              />
              <FieldError message={errors.end_time?.message} />
            </div>
          </div>
        </FormSection>

        <FormSection icon="bi-geo-alt" title="Court / Venue">
          <div className="relative sm:max-w-md">
            <label htmlFor="court_search" className="label">
              Court <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <i
                className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-subtle)]"
                aria-hidden="true"
              ></i>
              <input
                type="text"
                id="court"
                autoComplete="off"
                placeholder={loadingCourts ? "Loading courts..." : "Search by court name or address"}
                disabled={loadingCourts}
                value={courtQuery}
                onChange={(e) => handleCourtQueryChange(e.target.value)}
                onFocus={() => setCourtOpen(true)}
                onBlur={() => setTimeout(() => setCourtOpen(false), 150)}
                className={`input pl-10 ${errors.court_id ? "border-red-400" : ""} ${
                  loadingCourts ? "cursor-not-allowed opacity-60" : ""
                }`}
              />
              {selectedCourt && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourt(null);
                    setCourtQuery("");
                    setValue("court_id", "", { shouldValidate: false });
                  }}
                  aria-label="Clear selected court"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-subtle)] transition-colors hover:text-[var(--color-text)]"
                >
                  <i className="bi bi-x-circle-fill" aria-hidden="true"></i>
                </button>
              )}
              <input type="hidden" {...register("court_id", { required: "Court is required" })} />

              {courtOpen && (
                <ul
                  className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] py-1 shadow-[var(--shadow-lg)]"
                  role="listbox"
                >
                  {loadingCourts ? (
                    <li className="px-4 py-3 text-sm text-[var(--color-text-muted)]">Loading courts...</li>
                  ) : filteredCourts.length === 0 ? (
                    <li className="px-4 py-3 text-sm text-[var(--color-text-muted)]">No courts found</li>
                  ) : (
                    filteredCourts.map((court) => (
                      <li key={court.id} role="option" aria-selected={selectedCourt?.id === court.id}>
                        <button
                          type="button"
                          onClick={() => selectCourt(court)}
                          className={`flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors hover:bg-[var(--color-bg-muted)] ${
                            selectedCourt?.id === court.id ? "bg-[var(--color-lime-bg)]" : ""
                          }`}
                        >
                          <span className="text-sm font-medium text-[var(--color-text)]">{court.name}</span>
                          <span className="w-full truncate text-xs text-[var(--color-text-muted)]">
                            {court.address}
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
            <FieldError message={errors.court_id?.message} />
          </div>
        </FormSection>

        <FormSection icon="bi-qr-code" title="Payment">
          <div>
            <span className="label">
              Payment QR Code <span className="text-[var(--color-text-subtle)]">(optional)</span>
            </span>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-bg-muted)]">
                {qrPreview || existingQrUrl ? (
                  <img
                    src={qrPreview || existingQrUrl}
                    alt="Payment QR preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <i className="bi bi-qr-code text-4xl text-[var(--color-text-subtle)]" aria-hidden="true"></i>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-sm text-[var(--color-text-muted)]">
                  Upload the QR code players should scan to pay for this session (e.g., GCash, Maya, bank).
                </p>
                <div className="flex flex-wrap gap-2">
                  <label className="btn btn-secondary cursor-pointer">
                    <i className="bi bi-upload" aria-hidden="true"></i>
                    {qrFile ? "Change image" : "Upload QR code"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleQrChange}
                      disabled={submitting}
                    />
                  </label>
                  {(qrFile || existingQrUrl) && (
                    <button type="button" className="btn btn-ghost" onClick={clearQr} disabled={submitting}>
                      <i className="bi bi-trash3" aria-hidden="true"></i>
                      Remove
                    </button>
                  )}
                </div>
                <span className="text-xs text-[var(--color-text-subtle)]">JPG, PNG, WEBP or GIF up to 5 MB</span>
              </div>
            </div>
          </div>
        </FormSection>

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={submitting || loadingCourts}>
            {submitting && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {submitting
              ? isEdit
                ? "Saving..."
                : "Creating..."
              : isEdit
                ? "Save Changes"
                : "Create Session"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)} disabled={submitting}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
