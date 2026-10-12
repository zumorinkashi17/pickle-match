import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { sessionService } from "../services/sessionService";
import { SessionCard } from "../components/SessionCard";
import { SearchFilters } from "../components/SearchFilters";

export function BrowseSessions() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [hasActiveFilters, setHasActiveFilters] = useState(false);

  const initialFilters = {};
  searchParams.forEach((value, key) => { initialFilters[key] = value; });

  const fetchSessions = async (params = {}) => {
    setLoading(true);
    try {
      const queryParams = { page: params.page || 1, limit: 12, ...params };
      Object.keys(queryParams).forEach((key) => {
        if (queryParams[key] === "" || queryParams[key] === false) delete queryParams[key];
      });
      const response = await sessionService.list(queryParams);
      setSessions(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (filters) => {
    const params = new URLSearchParams();
    let activeCount = 0;
    Object.entries(filters).forEach(([key, value]) => { 
      if (value !== "" && value !== false) { 
        params.set(key, value);
        activeCount++;
      }
    });
    setHasActiveFilters(activeCount > 0);
    setSearchParams(params, { replace: true });
    fetchSessions({ ...filters, page: 1 });
  };

  const handleReset = () => {
    setSearchParams({}, { replace: true });
    setHasActiveFilters(false);
    fetchSessions({});
  };

  const handlePageChange = (page) => {
    const params = Object.fromEntries(searchParams);
    fetchSessions({ ...params, page });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => { fetchSessions(initialFilters); }, []);

  if (loading) {
    return (
      <div className="browse-loading">
        <div className="spinner" aria-label="Loading sessions..." />
      </div>
    );
  }

  const pageNumbers = [];
  if (pagination.totalPages <= 5) {
    for (let i = 1; i <= pagination.totalPages; i++) pageNumbers.push(i);
  } else if (pagination.page <= 3) {
    for (let i = 1; i <= 5; i++) pageNumbers.push(i);
  } else if (pagination.page >= pagination.totalPages - 2) {
    for (let i = pagination.totalPages - 4; i <= pagination.totalPages; i++) pageNumbers.push(i);
  } else {
    for (let i = pagination.page - 2; i <= pagination.page + 2; i++) pageNumbers.push(i);
  }

  return (
    <div className="browse-sessions">
      <header className="browse-header">
        <div className="header-content">
          <h1 className="browse-title">Find a Game</h1>
          <p className="browse-subtitle">Discover pickleball sessions near you</p>
        </div>
        <div className="browse-count">
          {pagination.total} session{pagination.total !== 1 ? "s" : ""} found
        </div>
      </header>

      <SearchFilters onSearch={handleSearch} initialFilters={initialFilters} totalSessions={pagination.total} loading={loading} />

      <main className="browse-main">
        {sessions.length === 0 ? (
          <div className={`browse-empty ${hasActiveFilters ? 'browse-empty--filtered' : ''}`}>
            <div className="browse-empty__icon" aria-hidden="true">
              <i className="bi bi-search" aria-hidden="true"></i>
            </div>
            <h3>No sessions found</h3>
            <p>
              {hasActiveFilters
                ? "No sessions match your current filters."
                : "There are no sessions available at the moment."}
            </p>
            {hasActiveFilters && (
              <button type="button" className="browse-empty__action" onClick={handleReset}>
                <i className="bi bi-x-circle" aria-hidden="true"></i> Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="sessions-grid" role="list">
              {sessions.map((session) => (
                <div key={session.id} className="grid-item" role="listitem">
                  <SessionCard session={session} />
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <nav className="pagination-nav" aria-label="Sessions pagination">
                <ul className="pagination-list">
                  <li className={`page-item ${pagination.page === 1 ? "disabled" : ""}`}>
                    <button className="page-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1} aria-label="Previous page">
                      <i className="bi bi-chevron-left" aria-hidden="true"></i>
                    </button>
                  </li>
                  {pageNumbers.map((pageNum) => (
                    <li key={pageNum} className={`page-item ${pagination.page === pageNum ? "active" : ""}`}>
                      <button className="page-btn" onClick={() => handlePageChange(pageNum)} aria-label={`Page ${pageNum}`} aria-current={pagination.page === pageNum ? "page" : undefined}>
                        {pageNum}
                      </button>
                    </li>
                  ))}
                  <li className={`page-item ${pagination.page === pagination.totalPages ? "disabled" : ""}`}>
                    <button className="page-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.totalPages} aria-label="Next page">
                      <i className="bi bi-chevron-right" aria-hidden="true"></i>
                    </button>
                  </li>
                </ul>
              </nav>
            )}
          </>
        )}
      </main>
    </div>
  );
}