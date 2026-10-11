import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { venueApi } from "../services/api";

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

const SESSION_STATUSES = [
  { value: "published", label: "Open" },
  { value: "full", label: "Full" },
];

export function SearchFilters({ onSearch, initialFilters = {} }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [venues, setVenues] = useState([]);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [filters, setFilters] = useState({
    search: "",
    venue_id: "",
    skill_level: "",
    playing_format: "",
    status: "",
    date_from: "",
    date_to: "",
    city_or_area: "",
    has_open_slots: false,
    sort_by: "session_date",
    sort_order: "asc",
    ...initialFilters,
  });

  useEffect(() => {
    const loadVenues = async () => {
      setLoadingVenues(true);
      try {
        const response = await venueApi.list({ limit: 100, is_active: "true" });
        setVenues(response.data);
      } catch (error) {
        console.error("Failed to load venues:", error);
      } finally {
        setLoadingVenues(false);
      }
    };
    loadVenues();
  }, []);

  const handleChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== false) {
        params.set(key, value);
      }
    });
    setSearchParams(params);
    onSearch?.(filters);
  };

  const handleReset = () => {
    setFilters({
      search: "",
      venue_id: "",
      skill_level: "",
      playing_format: "",
      status: "",
      date_from: "",
      date_to: "",
      city_or_area: "",
      has_open_slots: false,
      sort_by: "session_date",
      sort_order: "asc",
    });
    setSearchParams({});
    onSearch?.({});
  };

  return (
    <div className="card border-0 shadow-sm mb-4">
      <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
        <h5 className="mb-0"><i className="bi bi-funnel me-2"></i>Filters</h5>
        <button
          type="button"
          className="btn btn-link text-decoration-none p-0"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <i className="bi bi-chevron-up"></i> : <i className="bi bi-chevron-down"></i>}
        </button>
      </div>

      <div className={`card-body ${expanded ? "" : "d-none"}`}>
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="search" className="form-label">Search</label>
              <input
                type="text"
                className="form-control"
                id="search"
                placeholder="Session title, venue..."
                value={filters.search}
                onChange={(e) => handleChange("search", e.target.value)}
              />
            </div>

            <div className="col-md-3">
              <label htmlFor="venue_id" className="form-label">Venue</label>
              <select
                className="form-select"
                id="venue_id"
                value={filters.venue_id}
                onChange={(e) => handleChange("venue_id", e.target.value)}
                disabled={loadingVenues}
              >
                <option value="">All Venues</option>
                {venues.map((venue) => (
                  <option key={venue.id} value={venue.id}>
                    {venue.venue_name} ({venue.city_or_area})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="city_or_area" className="form-label">City / Area</label>
              <input
                type="text"
                className="form-control"
                id="city_or_area"
                placeholder="City or area"
                value={filters.city_or_area}
                onChange={(e) => handleChange("city_or_area", e.target.value)}
              />
            </div>

            <div className="col-md-3">
              <label htmlFor="skill_level" className="form-label">Skill Level</label>
              <select
                className="form-select"
                id="skill_level"
                value={filters.skill_level}
                onChange={(e) => handleChange("skill_level", e.target.value)}
              >
                <option value="">All Levels</option>
                {SKILL_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>{level.label}</option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="playing_format" className="form-label">Format</label>
              <select
                className="form-select"
                id="playing_format"
                value={filters.playing_format}
                onChange={(e) => handleChange("playing_format", e.target.value)}
              >
                <option value="">All Formats</option>
                {PLAYING_FORMATS.map((format) => (
                  <option key={format.value} value={format.value}>{format.label}</option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="status" className="form-label">Status</label>
              <select
                className="form-select"
                id="status"
                value={filters.status}
                onChange={(e) => handleChange("status", e.target.value)}
              >
                <option value="">All Statuses</option>
                {SESSION_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>{status.label}</option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="date_from" className="form-label">Date From</label>
              <input
                type="date"
                className="form-control"
                id="date_from"
                value={filters.date_from}
                onChange={(e) => handleChange("date_from", e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            <div className="col-md-3">
              <label htmlFor="date_to" className="form-label">Date To</label>
              <input
                type="date"
                className="form-control"
                id="date_to"
                value={filters.date_to}
                onChange={(e) => handleChange("date_to", e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            <div className="col-md-3">
              <label htmlFor="sort_by" className="form-label">Sort By</label>
              <select
                className="form-select"
                id="sort_by"
                value={filters.sort_by}
                onChange={(e) => handleChange("sort_by", e.target.value)}
              >
                <option value="session_date">Date</option>
                <option value="start_time">Time</option>
                <option value="created_at">Created</option>
                <option value="max_players">Max Players</option>
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="sort_order" className="form-label">Order</label>
              <select
                className="form-select"
                id="sort_order"
                value={filters.sort_order}
                onChange={(e) => handleChange("sort_order", e.target.value)}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>

            <div className="col-md-3 d-flex align-items-end">
              <div className="form-check w-100">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="has_open_slots"
                  checked={filters.has_open_slots}
                  onChange={(e) => handleChange("has_open_slots", e.target.checked)}
                />
                <label className="form-check-label" htmlFor="has_open_slots">
                  Open slots only
                </label>
              </div>
            </div>

            <div className="col-12 d-flex gap-2">
              <button type="submit" className="btn btn-primary">
                <i className="bi bi-search me-1"></i>Apply Filters
              </button>
              <button type="button" className="btn btn-outline-secondary" onClick={handleReset}>
                <i className="bi bi-x-circle me-1"></i>Reset
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}