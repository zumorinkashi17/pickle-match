import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";

const PLAYING_FORMATS = [{ value: "singles", label: "Singles" }, { value: "doubles", label: "Doubles" }];
const SKILL_LEVELS = [{ value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "advanced", label: "Advanced" }, { value: "expert", label: "Expert" }];

const DEFAULT_FILTERS = {
  search: "", skill_level: "", playing_format: "",
  date_from: "", date_to: "", has_open_slots: false,
};

function Select({ label, id, value, onChange, options, className = "", isActive = false }) {
  return (
    <div className={`filter-select-wrapper ${className}`}>
      <label htmlFor={id} className="filter-label">{label}</label>
      <div className={`select-wrapper ${isActive ? 'active' : ''}`}>
        <select id={id} className="filter-select" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">All {label}s</option>
          {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <i className="bi bi-chevron-down select-icon" aria-hidden="true"></i>
      </div>
    </div>
  );
}

function Input({ label, id, type = "text", value, onChange, placeholder, min, className = "", isActive = false }) {
  return (
    <div className={`filter-input-wrapper ${className}`}>
      <label htmlFor={id} className="filter-label">{label}</label>
      <input type={type} id={id} className={`filter-input ${isActive ? 'active' : ''}`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} min={min} />
    </div>
  );
}

function FilterChip({ label, onRemove }) {
  return (
    <span className="filter-chip">
      <span>{label}</span>
      <button type="button" className="chip-remove" onClick={onRemove} aria-label={`Remove ${label} filter`}>
        <i className="bi bi-x" aria-hidden="true"></i>
      </button>
    </span>
  );
}

export function SearchFilters({ onSearch, initialFilters = {}, totalSessions = 0, loading = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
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
      const next = { ...prev, [key]: value };
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        applyFilters(next);
      }, 300);
      return next;
    });
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    applyFilters({});
  };

  const removeFilter = (key) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: DEFAULT_FILTERS[key] };
      applyFilters(next);
      return next;
    });
  };

  const activeFilters = Object.entries(filters)
    .filter(([k, v]) => v !== DEFAULT_FILTERS[k])
    .map(([k, v]) => {
      const labels = {
        search: v,
        skill_level: SKILL_LEVELS.find(s => s.value === v)?.label || v,
        playing_format: PLAYING_FORMATS.find(s => s.value === v)?.label || v,
        date_from: `From ${v}`,
        date_to: `To ${v}`,
        has_open_slots: "Open slots only",
      };
      return { key: k, label: labels[k] || v };
    });

  const hasActiveFilters = activeFilters.length > 0;

  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, []);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 992;

  if (isMobile) {
    return (
      <>
        <button className="mobile-filter-trigger" onClick={() => setDrawerOpen(true)} aria-label="Open filters" aria-expanded={isDrawerOpen}>
          <i className="bi bi-funnel" aria-hidden="true"></i>
          <span>Filters</span>
          {hasActiveFilters && <span className="filter-badge" aria-label={`${activeFilters.length} active filters`}>{activeFilters.length}</span>}
        </button>

        {isDrawerOpen && (
          <div className="filter-drawer-overlay" onClick={() => setDrawerOpen(false)} aria-hidden="true"></div>
        )}

        <aside className={`filter-drawer ${isDrawerOpen ? "open" : ""}`} aria-label="Search filters">
          <header className="drawer-header">
            <h2 className="drawer-title"><i className="bi bi-funnel" aria-hidden="true"></i> Filters</h2>
            <button className="drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Close filters">
              <i className="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </header>

          <div className="drawer-body">
            <div className="filter-grid">
              <Input label="Search" id="search" placeholder="Search sessions..." value={filters.search} onChange={handleChange} className="full-width" isActive={!!filters.search} />

              <Select label="Skill Level" id="skill_level" value={filters.skill_level} onChange={handleChange} options={SKILL_LEVELS} isActive={!!filters.skill_level} />
              <Select label="Format" id="playing_format" value={filters.playing_format} onChange={handleChange} options={PLAYING_FORMATS} isActive={!!filters.playing_format} />

              <Input label="Start date" id="date_from" type="date" value={filters.date_from} onChange={handleChange} min={new Date().toISOString().split("T")[0]} className="date-field" isActive={!!filters.date_from} />
              <Input label="End date" id="date_to" type="date" value={filters.date_to} onChange={handleChange} min={new Date().toISOString().split("T")[0]} className="date-field" isActive={!!filters.date_to} />

              <div className="filter-field filter-field--checkbox full-width">
                <label className="toggle-wrapper">
                  <input type="checkbox" className="toggle-input" checked={filters.has_open_slots} onChange={(e) => handleChange("has_open_slots", e.target.checked)} />
                  <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb"></span></span>
                  <span className="toggle-label">Open slots only</span>
                </label>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="drawer-actions">
                <div className="active-chips">
                  {activeFilters.map(({ key, label }) => (
                    <FilterChip key={key} label={label} onRemove={() => removeFilter(key)} />
                  ))}
                </div>
                <button type="button" className="clear-all-btn" onClick={handleReset}>
                  Clear all
                </button>
              </div>
            )}
          </div>
        </aside>
      </>
    );
  }

  return (
    <div className="filter-bar" role="search" aria-label="Session filters">
      <div className="filter-bar-inner">
        <div className="filter-row-primary">
          <Input label="Search" id="search" placeholder="Search sessions..." value={filters.search} onChange={handleChange} className="search-field" isActive={!!filters.search} />
          <Select label="Level" id="skill_level" value={filters.skill_level} onChange={handleChange} options={SKILL_LEVELS} isActive={!!filters.skill_level} />
          <Select label="Format" id="playing_format" value={filters.playing_format} onChange={handleChange} options={PLAYING_FORMATS} isActive={!!filters.playing_format} />
        </div>

        <div className="filter-row-secondary">
          <Input label="Start date" id="date_from" type="date" value={filters.date_from} onChange={handleChange} min={new Date().toISOString().split("T")[0]} className="date-field" isActive={!!filters.date_from} />
          <Input label="End date" id="date_to" type="date" value={filters.date_to} onChange={handleChange} min={new Date().toISOString().split("T")[0]} className="date-field" isActive={!!filters.date_to} />
          <div className="filter-field filter-field--checkbox checkbox-field">
            <label className="toggle-wrapper">
              <input type="checkbox" className="toggle-input" checked={filters.has_open_slots} onChange={(e) => handleChange("has_open_slots", e.target.checked)} />
              <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb"></span></span>
              <span className="toggle-label">Open slots only</span>
            </label>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="filter-actions-bar">
            <div className="active-chips">
              {activeFilters.map(({ key, label }) => (
                <FilterChip key={key} label={label} onRemove={() => removeFilter(key)} />
              ))}
            </div>
            <button type="button" className="clear-all-btn" onClick={handleReset}>
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
}