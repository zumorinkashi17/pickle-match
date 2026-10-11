import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { sessionService } from "../services/sessionService";
import { venueService } from "../services/venueService";
import { LoadingSpinner } from "../components/LoadingSpinner";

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

export function CreateSession() {
  const navigate = useNavigate();
  const [venues, setVenues] = useState([]);
  const [loadingVenues, setLoadingVenues] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      playing_format: "doubles",
      skill_level: "all",
      max_players: 4,
    },
  });

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const loadVenues = async () => {
      try {
        const response = await venueService.list({ limit: 100, is_active: "true" });
        setVenues(response.data);
      } catch (error) {
        console.error("Failed to load venues:", error);
      } finally {
        setLoadingVenues(false);
      }
    };
    loadVenues();
  }, []);

  const onSubmit = async (data) => {
    setError("");
    setSubmitting(true);
    try {
      const sessionData = {
        ...data,
        max_players: parseInt(data.max_players),
        estimated_cost_per_player: data.estimated_cost_per_player ? parseFloat(data.estimated_cost_per_player) : null,
      };
      const response = await sessionService.create(sessionData);
      navigate(`/sessions/${response.data.id}`);
    } catch (err) {
      setError(err.message || "Failed to create session");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "800px" }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Create New Session</h1>
          <p className="text-muted mb-0">Organize a pickleball game and find players</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError("")}></button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0"><i className="bi bi-info-circle me-2 text-primary"></i>Session Details</h5>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-8">
                <label htmlFor="session_title" className="form-label">Session Title <span className="text-danger">*</span></label>
                <input
                  type="text"
                  className={`form-control ${errors.session_title ? "is-invalid" : ""}`}
                  id="session_title"
                  placeholder="e.g., Saturday Morning Doubles"
                  {...register("session_title", {
                    required: "Session title is required",
                    minLength: { value: 3, message: "Title must be at least 3 characters" },
                    maxLength: { value: 255, message: "Title must be less than 255 characters" },
                  })}
                />
                {errors.session_title && <div className="invalid-feedback">{errors.session_title.message}</div>}
              </div>

              <div className="col-md-4">
                <label htmlFor="playing_format" className="form-label">Format <span className="text-danger">*</span></label>
                <select
                  className={`form-select ${errors.playing_format ? "is-invalid" : ""}`}
                  id="playing_format"
                  {...register("playing_format", { required: "Format is required" })}
                >
                  {PLAYING_FORMATS.map((format) => (
                    <option key={format.value} value={format.value}>{format.label}</option>
                  ))}
                </select>
                {errors.playing_format && <div className="invalid-feedback">{errors.playing_format.message}</div>}
              </div>

              <div className="col-12">
                <label htmlFor="description" className="form-label">Description</label>
                <textarea
                  className={`form-control ${errors.description ? "is-invalid" : ""}`}
                  id="description"
                  rows={3}
                  placeholder="Add details about the session, rules, what to bring, etc."
                  {...register("description", {
                    maxLength: { value: 2000, message: "Description must be less than 2000 characters" },
                  })}
                />
                {errors.description && <div className="invalid-feedback">{errors.description.message}</div>}
              </div>

              <div className="col-md-6">
                <label htmlFor="skill_level" className="form-label">Skill Level <span className="text-danger">*</span></label>
                <select
                  className={`form-select ${errors.skill_level ? "is-invalid" : ""}`}
                  id="skill_level"
                  {...register("skill_level", { required: "Skill level is required" })}
                >
                  {SKILL_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>{level.label}</option>
                  ))}
                </select>
                {errors.skill_level && <div className="invalid-feedback">{errors.skill_level.message}</div>}
              </div>

              <div className="col-md-3">
                <label htmlFor="max_players" className="form-label">Max Players <span className="text-danger">*</span></label>
                <input
                  type="number"
                  className={`form-control ${errors.max_players ? "is-invalid" : ""}`}
                  id="max_players"
                  min="2"
                  max="50"
                  {...register("max_players", {
                    required: "Max players is required",
                    min: { value: 2, message: "At least 2 players required" },
                    max: { value: 50, message: "Maximum 50 players" },
                    valueAsNumber: true,
                  })}
                />
                {errors.max_players && <div className="invalid-feedback">{errors.max_players.message}</div>}
              </div>

              <div className="col-md-3">
                <label htmlFor="estimated_cost_per_player" className="form-label">Est. Cost/Player (Optional)</label>
                <input
                  type="number"
                  className={`form-control ${errors.estimated_cost_per_player ? "is-invalid" : ""}`}
                  id="estimated_cost_per_player"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  {...register("estimated_cost_per_player", {
                    min: { value: 0, message: "Cost must be positive" },
                    valueAsNumber: true,
                  })}
                />
                {errors.estimated_cost_per_player && <div className="invalid-feedback">{errors.estimated_cost_per_player.message}</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0"><i className="bi bi-calendar-clock me-2 text-primary"></i>Date & Time</h5>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-4">
                <label htmlFor="session_date" className="form-label">Date <span className="text-danger">*</span></label>
                <input
                  type="date"
                  className={`form-control ${errors.session_date ? "is-invalid" : ""}`}
                  id="session_date"
                  min={today}
                  {...register("session_date", { required: "Date is required" })}
                />
                {errors.session_date && <div className="invalid-feedback">{errors.session_date.message}</div>}
              </div>

              <div className="col-md-4">
                <label htmlFor="start_time" className="form-label">Start Time <span className="text-danger">*</span></label>
                <input
                  type="time"
                  className={`form-control ${errors.start_time ? "is-invalid" : ""}`}
                  id="start_time"
                  {...register("start_time", { required: "Start time is required" })}
                />
                {errors.start_time && <div className="invalid-feedback">{errors.start_time.message}</div>}
              </div>

              <div className="col-md-4">
                <label htmlFor="end_time" className="form-label">End Time <span className="text-danger">*</span></label>
                <input
                  type="time"
                  className={`form-control ${errors.end_time ? "is-invalid" : ""}`}
                  id="end_time"
                  {...register("end_time", {
                    required: "End time is required",
                    validate: (value) => {
                      const startTime = watch("start_time");
                      if (startTime && value <= startTime) return "End time must be after start time";
                      return true;
                    },
                  })}
                />
                {errors.end_time && <div className="invalid-feedback">{errors.end_time.message}</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0"><i className="bi bi-geo-alt me-2 text-primary"></i>Venue</h5>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-8">
                <label htmlFor="venue_id" className="form-label">Select Venue <span className="text-danger">*</span></label>
                <select
                  className={`form-select ${errors.venue_id ? "is-invalid" : ""}`}
                  id="venue_id"
                  disabled={loadingVenues}
                  {...register("venue_id", { required: "Venue is required" })}
                >
                  <option value="">Select a venue...</option>
                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.venue_name} - {venue.city_or_area}
                    </option>
                  ))}
                </select>
                {errors.venue_id && <div className="invalid-feedback">{errors.venue_id.message}</div>}
                {loadingVenues && <div className="form-text">Loading venues...</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex gap-3">
          <button type="submit" className="btn btn-primary btn-lg px-5" disabled={submitting || loadingVenues}>
            {submitting ? (
              <span className="d-flex align-items-center gap-2">
                <span className="spinner-border spinner-border-sm"></span>Creating...
              </span>
            ) : (
              "Create Session"
            )}
          </button>
          <button type="button" className="btn btn-outline-secondary btn-lg px-5" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}