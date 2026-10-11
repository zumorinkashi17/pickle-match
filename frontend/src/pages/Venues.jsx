import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { venueService } from "../services/venueService";
import { LoadingSpinner } from "../components/LoadingSpinner";

export function Venues() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });

  const fetchVenues = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 12, is_active: "true" };
      searchParams.forEach((value, key) => {
        if (key !== "page") params[key] = value;
      });
      const response = await venueService.list(params);
      setVenues(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load venues:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const params = new URLSearchParams();
    formData.forEach((value, key) => {
      if (value) params.set(key, value);
    });
    setSearchParams(params);
    fetchVenues(1);
  };

  const handlePageChange = (page) => {
    const params = Object.fromEntries(searchParams);
    fetchVenues(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    fetchVenues(1);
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
          <h1 className="h3 fw-bold mb-1">Pickleball Venues</h1>
          <p className="text-muted mb-0">Find courts near you</p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mb-4">
        <div className="row g-3">
          <div className="col-md-4">
            <input
              type="text"
              name="search"
              className="form-control"
              placeholder="Search venues..."
              defaultValue={searchParams.get("search") || ""}
            />
          </div>
          <div className="col-md-3">
            <input
              type="text"
              name="city_or_area"
              className="form-control"
              placeholder="City / Area"
              defaultValue={searchParams.get("city_or_area") || ""}
            />
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-primary w-100">
              <i className="bi bi-search me-1"></i>Search
            </button>
          </div>
          <div className="col-md-2">
            <button type="button" className="btn btn-outline-secondary w-100" onClick={() => setSearchParams({})}>
              Clear
            </button>
          </div>
        </div>
      </form>

      {venues.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-geo-alt text-muted" style={{ fontSize: "4rem" }}></i>
          <h4 className="mt-3 text-muted">No venues found</h4>
          <p className="text-muted">Try adjusting your search criteria</p>
        </div>
      ) : (
        <>
          <div className="row g-4">
            {venues.map((venue) => (
              <div key={venue.id} className="col-md-6 col-lg-4">
                <div className="card h-100 shadow-sm border-0">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h5 className="card-title mb-0">{venue.venue_name}</h5>
                      <span className="badge bg-success">Active</span>
                    </div>
                    <p className="text-muted small mb-2">
                      <i className="bi bi-geo-alt me-1"></i>{venue.address}, {venue.city_or_area}
                    </p>
                    {venue.description && (
                      <p className="text-muted small mb-3">{venue.description}</p>
                    )}
                    {venue.contact_information && (
                      <p className="text-muted small mb-2">
                        <i className="bi bi-telephone me-1"></i>{venue.contact_information}
                      </p>
                    )}
                    {venue.website_url && (
                      <a href={venue.website_url} target="_blank" rel="noopener noreferrer" className="text-primary small">
                        <i className="bi bi-globe me-1"></i>Website
                      </a>
                    )}
                  </div>
                  <div className="card-footer bg-white border-0 pt-0">
                    <div className="d-grid gap-2">
                      <a href={`/browse?venue_id=${venue.id}`} className="btn btn-outline-primary btn-sm">
                        <i className="bi bi-calendar-check me-1"></i>View Sessions
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav aria-label="Venues pagination" className="mt-4">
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
    </div>
  );
}