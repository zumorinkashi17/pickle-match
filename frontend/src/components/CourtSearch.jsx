import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { pickleballCourtService } from "../services/pickleballCourtService";

const STATES = [
  { value: "", label: "All States" },
  { value: "AL", label: "Alabama" }, { value: "AK", label: "Alaska" }, { value: "AZ", label: "Arizona" },
  { value: "AR", label: "Arkansas" }, { value: "CA", label: "California" }, { value: "CO", label: "Colorado" },
  { value: "CT", label: "Connecticut" }, { value: "DE", label: "Delaware" }, { value: "FL", label: "Florida" },
  { value: "GA", label: "Georgia" }, { value: "HI", label: "Hawaii" }, { value: "ID", label: "Idaho" },
  { value: "IL", label: "Illinois" }, { value: "IN", label: "Indiana" }, { value: "IA", label: "Iowa" },
  { value: "KS", label: "Kansas" }, { value: "KY", label: "Kentucky" }, { value: "LA", label: "Louisiana" },
  { value: "ME", label: "Maine" }, { value: "MD", label: "Maryland" }, { value: "MA", label: "Massachusetts" },
  { value: "MI", label: "Michigan" }, { value: "MN", label: "Minnesota" }, { value: "MS", label: "Mississippi" },
  { value: "MO", label: "Missouri" }, { value: "MT", label: "Montana" }, { value: "NE", label: "Nebraska" },
  { value: "NV", label: "Nevada" }, { value: "NH", label: "New Hampshire" }, { value: "NJ", label: "New Jersey" },
  { value: "NM", label: "New Mexico" }, { value: "NY", label: "New York" }, { value: "NC", label: "North Carolina" },
  { value: "ND", label: "North Dakota" }, { value: "OH", label: "Ohio" }, { value: "OK", label: "Oklahoma" },
  { value: "OR", label: "Oregon" }, { value: "PA", label: "Pennsylvania" }, { value: "RI", label: "Rhode Island" },
  { value: "SC", label: "South Carolina" }, { value: "SD", label: "South Dakota" }, { value: "TN", label: "Tennessee" },
  { value: "TX", label: "Texas" }, { value: "UT", label: "Utah" }, { value: "VT", label: "Vermont" },
  { value: "VA", label: "Virginia" }, { value: "WA", label: "Washington" }, { value: "WV", label: "West Virginia" },
  { value: "WI", label: "Wisconsin" }, { value: "WY", label: "Wyoming" },
];

const SURFACE_TYPES = [
  { value: "", label: "Any Surface" },
  { value: "asphalt", label: "Asphalt" }, { value: "concrete", label: "Concrete" },
  { value: "acrylic", label: "Acrylic" }, { value: "modular", label: "Modular Tiles" },
  { value: "indoor_wood", label: "Indoor Wood" }, { value: "other", label: "Other" },
];

const DEFAULT_FILTERS = {
  search: "", city: "", state: "", zip_code: "",
  surface_type: "", lighting: "", indoor: "", free_to_play: "",
  sort_by: "created_at", sort_order: "DESC",
  page: 1, limit: 20,
};

function Select({ label, id, value, onChange, options, className = "" }) {
  return (
    <div className={`filter-select-wrapper ${className}`}>
      <label htmlFor={id} className="filter-label">{label}</label>
      <div className="select-wrapper">
        <select id={id} className="filter-select" value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <i className="bi bi-chevron-down select-icon" aria-hidden="true"></i>
      </div>
    </div>
  );
}

function Input({ label, id, type = "text", value, onChange, placeholder, className = "" }) {
  return (
    <div className={`filter-input-wrapper ${className}`}>
      <label htmlFor={id} className="filter-label">{label}</label>
      <input type={type} id={id} className="filter-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function CourtSearchFilters({ onSearch, initialFilters = {}, totalResults = 0 }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const debounceRef = useRef(null);

  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS, ...initialFilters }));

  const applyFilters = useCallback((newFilters) => {
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value !== "" && value !== false) params.set(key, value);
    });
    setSearchParams(params, { replace: true });
    onSearch?.(newFilters);
  }, [onSearch, setSearchParams]);

  const handleChange = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value, page: 1 };
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => applyFilters(next), 300);
      return next;
    });
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    applyFilters({});
  };

  const activeFilters = Object.entries(filters)
    .filter(([k, v]) => k !== "page" && k !== "limit" && k !== "sort_by" && k !== "sort_order" && v !== DEFAULT_FILTERS[k])
    .map(([k, v]) => ({ key: k, label: k === "search" ? v : `${k}: ${v}` }));

  const hasActiveFilters = activeFilters.length > 0;

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  if (isMobile) {
    return (
      <>
        <button className="mobile-filter-trigger" onClick={() => setExpanded(true)} aria-label="Open filters" aria-expanded={expanded}>
          <i className="bi bi-funnel" aria-hidden="true"></i>
          <span>Filters</span>
          {hasActiveFilters && <span className="filter-badge">{activeFilters.length}</span>}
        </button>

        {expanded && <div className="filter-drawer-overlay" onClick={() => setExpanded(false)} aria-hidden="true"></div>}

        <aside className={`filter-drawer ${expanded ? "open" : ""}`} aria-label="Court filters">
          <header className="drawer-header">
            <h2 className="drawer-title"><i className="bi bi-funnel" aria-hidden="true"></i> Filters</h2>
            <button className="drawer-close" onClick={() => setExpanded(false)} aria-label="Close filters"><i className="bi bi-x-lg" aria-hidden="true"></i></button>
          </header>
          <div className="drawer-body">
            <div className="filter-grid">
              <Input label="Search" id="search" placeholder="Court name, address..." value={filters.search} onChange={handleChange} className="full-width" />
              <Input label="City" id="city" placeholder="City" value={filters.city} onChange={handleChange} />
              <Select label="State" id="state" value={filters.state} onChange={handleChange} options={STATES} />
              <Select label="Surface" id="surface_type" value={filters.surface_type} onChange={handleChange} options={SURFACE_TYPES} />
              <Select label="Lighting" id="lighting" value={filters.lighting} onChange={handleChange} options={[{ value: "", label: "Any" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]} />
              <Select label="Indoor" id="indoor" value={filters.indoor} onChange={handleChange} options={[{ value: "", label: "Any" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]} />
              <Select label="Free to Play" id="free_to_play" value={filters.free_to_play} onChange={handleChange} options={[{ value: "", label: "Any" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]} />
            </div>
            {hasActiveFilters && (
              <div className="drawer-actions">
                <div className="active-chips">
                  {activeFilters.map(({ key, label }) => (
                    <span key={key} className="filter-chip" onClick={() => handleChange(key, "")}>
                      {label} <i className="bi bi-x" />
                    </span>
                  ))}
                </div>
                <button type="button" className="clear-all-btn" onClick={handleReset}>Clear all</button>
              </div>
            )}
          </div>
        </aside>
      </>
    );
  }

  return (
    <div className="filter-bar" role="search" aria-label="Court filters">
      <div className="filter-bar-inner">
        <div className="filter-row-primary">
          <Input label="Search" id="search" placeholder="Search courts..." value={filters.search} onChange={handleChange} className="search-field" />
          <Input label="City" id="city" placeholder="City" value={filters.city} onChange={handleChange} />
          <Select label="State" id="state" value={filters.state} onChange={handleChange} options={STATES} />
        </div>
        <div className="filter-row-secondary">
          <Select label="Surface" id="surface_type" value={filters.surface_type} onChange={handleChange} options={SURFACE_TYPES} />
          <Select label="Lighting" id="lighting" value={filters.lighting} onChange={handleChange} options={[{ value: "", label: "Any" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]} />
          <Select label="Indoor" id="indoor" value={filters.indoor} onChange={handleChange} options={[{ value: "", label: "Any" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]} />
          <Select label="Free" id="free_to_play" value={filters.free_to_play} onChange={handleChange} options={[{ value: "", label: "Any" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]} />
        </div>
        {hasActiveFilters && (
          <div className="filter-actions-bar">
            <div className="active-chips">
              {activeFilters.map(({ key, label }) => (
                <span key={key} className="filter-chip" onClick={() => handleChange(key, "")}>
                  {label} <i className="bi bi-x" />
                </span>
              ))}
            </div>
            <button type="button" className="clear-all-btn" onClick={handleReset}>Clear all</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function CourtList({ courts, onCourtClick, loading = false }) {
  if (loading) {
    return (
      <div className="court-list-loading">
        <div className="spinner" />
        <p>Loading courts...</p>
      </div>
    );
  }

  if (courts.length === 0) {
    return (
      <div className="court-list-empty">
        <i className="bi bi-search" />
        <h4>No courts found</h4>
        <p>Try adjusting your filters or search in a different area</p>
      </div>
    );
  }

  return (
    <div className="court-list" role="list">
      {courts.map((court) => (
        <article key={court.id} className="court-card" onClick={() => onCourtClick?.(court)}>
          <div className="court-card-header">
            <h3 className="court-name">{court.name}</h3>
            <span className={`court-status status-${court.status}`}>{court.status}</span>
          </div>
          <div className="court-meta">
            <div className="meta-row">
              <i className="bi bi-geo-alt" />
              <span>{court.address}, {court.city}, {court.state} {court.zip_code}</span>
            </div>
            {court.surface_type && (
              <div className="meta-row">
                <i className="bi bi-grid" />
                <span>Surface: {court.surface_type}</span>
              </div>
            )}
            <div className="meta-row">
              <i className="bi bi-circle" style={{ color: court.free_to_play ? "#22c55e" : "#ef4444" }} />
              <span>{court.free_to_play ? "Free to play" : "Fee required"}</span>
            </div>
            {court.lighting && <div className="meta-row"><i className="bi bi-lightbulb" /> Lights available</div>}
            {court.indoor && <div className="meta-row"><i className="bi bi-house" /> Indoor</div>}
            {court.court_count > 1 && <div className="meta-row"><i className="bi bi-grid-3x3" /> {court.court_count} courts</div>}
          </div>
          {court.description && <p className="court-description">{court.description.substring(0, 150)}...</p>}
        </article>
      ))}
    </div>
  );
}

export function CourtPagination({ pagination, onPageChange }) {
  if (pagination.totalPages <= 1) return null;

  const pages = [];
  const { page, totalPages } = pagination;
  const maxVisible = 5;
  let start = Math.max(1, page - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <nav className="pagination-nav" aria-label="Courts pagination">
      <ul className="pagination-list">
        <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
          <button className="page-btn" onClick={() => onPageChange(page - 1)} disabled={page === 1} aria-label="Previous">
            <i className="bi bi-chevron-left" />
          </button>
        </li>
        {pages.map((p) => (
          <li key={p} className={`page-item ${page === p ? "active" : ""}`}>
            <button className="page-btn" onClick={() => onPageChange(p)} aria-current={page === p ? "page" : undefined}>{p}</button>
          </li>
        ))}
        <li className={`page-item ${page === pagination.totalPages ? "disabled" : ""}`}>
          <button className="page-btn" onClick={() => onPageChange(page + 1)} disabled={page === pagination.totalPages} aria-label="Next">
            <i className="bi bi-chevron-right" />
          </button>
        </li>
      </ul>
    </nav>
  );
}