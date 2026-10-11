import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { sessionService } from "../services/sessionService";
import { venueService } from "../services/venueService";
import { SearchFilters } from "../components/SearchFilters";
import { SessionCard } from "../components/SessionCard";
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

export function BrowseSessions() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [venues, setVenues] = useState([]);

  const initialFilters = {};
  searchParams.forEach((value, key) => {
    initialFilters[key] = value;
  });

  useEffect(() => {
    const loadVenues = async () => {
      try {
        const response = await venueService.list({ limit: 100, is_active: "true" });
        setVenues(response.data);
      } catch (error) {
        console.error("Failed to load venues:", error);
      }
    };
    loadVenues();
  }, []);

  const fetchSessions = async (params = {}) => {
    setLoading(true);
    try {
      const queryParams = {
        page: params.page || 1,
        limit: 12,
        ...params,
      };
      Object.keys(queryParams).forEach((key) => {
        if (queryParams[key] === "" || queryParams[key] === false) {
          delete queryParams[key];
        }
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
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== false) {
        params.set(key, value);
      }
    });
    setSearchParams(params);
    fetchSessions({ ...filters, page: 1 });
  };

  const handlePageChange = (page) => {
    const params = Object.fromEntries(searchParams);
    fetchSessions({ ...params, page });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    fetchSessions(initialFilters);
  }, []);

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Find a Game</h1>
          <p className="text-muted mb-0">Discover pickleball sessions near you</p>
        </div>
        <div className="text-muted small">
          {pagination.total} session{pagination.total !== 1 ? "s" : ""} found
        </div>
      </div>

      <div className="row">
        <aside className="col-lg-3 mb-4">
          <SearchFilters onSearch={handleSearch} initialFilters={initialFilters} />
        </aside>

        <main className="col-lg-9">
          {sessions.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-search text-muted" style={{ fontSize: "4rem" }}></i>
              <h4 className="mt-3 text-muted">No sessions found</h4>
              <p className="text-muted">Try adjusting your filters or create a new session</p>
            </div>
          ) : (
            <>
              <div className="row g-4">
                {sessions.map((session) => (
                  <div key={session.id} className="col-md-6 col-lg-4">
                    <SessionCard session={session} />
                  </div>
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <nav aria-label="Sessions pagination" className="mt-4">
                  <ul className="pagination justify-content-center">
                    <li className={`page-item ${pagination.page === 1 ? "disabled" : ""}`}>
                      <button
                        className="page-link"
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                      >
                        <i className="bi bi-chevron-left"></i>
                      </button>
                    </li>
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      let pageNum;
                      if (pagination.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (pagination.page <= 3) {
                        pageNum = i + 1;
                      } else if (pagination.page >= pagination.totalPages - 2) {
                        pageNum = pagination.totalPages - 4 + i;
                      } else {
                        pageNum = pagination.page - 2 + i;
                      }
                      return (
                        <li key={pageNum} className={`page-item ${pagination.page === pageNum ? "active" : ""}`}>
                          <button className="page-link" onClick={() => handlePageChange(pageNum)}>
                            {pageNum}
                          </button>
                        </li>
                      );
                    })}
                    <li className={`page-item ${pagination.page === pagination.totalPages ? "disabled" : ""}`}>
                      <button
                        className="page-link"
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                      >
                        <i className="bi bi-chevron-right"></i>
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}