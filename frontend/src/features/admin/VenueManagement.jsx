import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { adminService } from "../../services/adminService";
import { venueService } from "../../services/venueService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const VENUE_FIELDS = [
  { name: "venue_name", label: "Venue Name", required: true },
  { name: "address", label: "Address", required: true, type: "textarea" },
  { name: "city_or_area", label: "City / Area", required: true },
  { name: "description", label: "Description", type: "textarea" },
  { name: "contact_information", label: "Contact Information" },
  { name: "website_url", label: "Website URL", type: "url" },
  { name: "is_active", label: "Active", type: "checkbox" },
];

export function VenueManagement() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm();

  const fetchVenues = async (page = 1) => {
    setLoading(true);
    try {
      const response = await venueService.list({ page, limit: 20 });
      setVenues(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load venues:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    fetchVenues(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCreateModal = () => {
    setEditingVenue(null);
    reset({
      venue_name: "",
      address: "",
      city_or_area: "",
      description: "",
      contact_information: "",
      website_url: "",
      is_active: true,
    });
    setShowModal(true);
  };

  const openEditModal = (venue) => {
    setEditingVenue(venue);
    reset({
      venue_name: venue.venue_name,
      address: venue.address,
      city_or_area: venue.city_or_area,
      description: venue.description || "",
      contact_information: venue.contact_information || "",
      website_url: venue.website_url || "",
      is_active: venue.is_active,
    });
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const venueData = {
        ...data,
        is_active: data.is_active === true || data.is_active === "true",
      };
      if (editingVenue) {
        await adminService.updateVenue(editingVenue.id, venueData);
        setVenues((prev) =>
          prev.map((v) => (v.id === editingVenue.id ? { ...v, ...venueData } : v))
        );
      } else {
        const response = await adminService.createVenue(venueData);
        setVenues((prev) => [response.data, ...prev]);
      }
      setShowModal(false);
    } catch (error) {
      alert("Failed to save venue: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (venueId) => {
    if (!confirm("Are you sure you want to delete this venue? This cannot be undone.")) return;
    try {
      await adminService.deleteVenue(venueId);
      setVenues((prev) => prev.filter((v) => v.id !== venueId));
    } catch (error) {
      alert("Failed to delete venue: " + error.message);
    }
  };

  useEffect(() => {
    fetchVenues();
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
        <h1 className="h3 fw-bold mb-0">Venue Management</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <i className="bi bi-plus-circle me-2"></i>Add Venue
        </button>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Venue</th>
                <th>Location</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {venues.map((venue) => (
                <tr key={venue.id}>
                  <td>
                    <div className="fw-medium">{venue.venue_name}</div>
                    {venue.description && <small className="text-muted">{venue.description.substring(0, 80)}...</small>}
                  </td>
                  <td>
                    <div>{venue.address}</div>
                    <small className="text-muted">{venue.city_or_area}</small>
                  </td>
                  <td>
                    <span className={`badge bg-${venue.is_active ? "success" : "secondary"}`}>
                      {venue.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{format(new Date(venue.created_at), "MMM d, yyyy")}</td>
                  <td>
                    <div className="btn-group btn-group-sm">
                      <button
                        className="btn btn-outline-primary"
                        onClick={() => openEditModal(venue)}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-outline-danger"
                        onClick={() => handleDelete(venue.id)}
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="card-footer bg-white border-0">
            <nav aria-label="Venues pagination">
              <ul className="pagination justify-content-center mb-0">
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
          </div>
        )}
      </div>

      <div className="modal fade" tabIndex="-1" aria-hidden="true" show={showModal} onHide={() => setShowModal(false)}>
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{editingVenue ? "Edit Venue" : "Add New Venue"}</h5>
              <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="row g-3">
                  {VENUE_FIELDS.map((field) => (
                    <div key={field.name} className={field.name === "description" ? "col-12" : "col-md-6"}>
                      <label htmlFor={field.name} className="form-label">
                        {field.label} {field.required && <span className="text-danger">*</span>}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea
                          className={`form-control ${errors[field.name] ? "is-invalid" : ""}`}
                          id={field.name}
                          rows={3}
                          {...register(field.name, field.required ? { required: "Required" } : {})}
                        />
                      ) : field.type === "checkbox" ? (
                        <div className="form-check mt-2">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id={field.name}
                            {...register(field.name)}
                          />
                        </div>
                      ) : (
                        <input
                          type={field.type || "text"}
                          className={`form-control ${errors[field.name] ? "is-invalid" : ""}`}
                          id={field.name}
                          {...register(field.name, field.required ? { required: "Required" } : {})}
                        />
                      )}
                      {errors[field.name] && <div className="invalid-feedback">{errors[field.name].message}</div>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving..." : (editingVenue ? "Update" : "Create")}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}