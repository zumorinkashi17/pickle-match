import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { pickleballCourtService } from "../../services/pickleballCourtService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

export function VenueManagement() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({ search: "", status: "" });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const fetchVenues = async (page = 1, filterOverrides = null) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters, ...filterOverrides };
      Object.keys(params).forEach((key) => {
        if (params[key] === "") delete params[key];
      });
      const response = await pickleballCourtService.list(params);
      setVenues(response.courts);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load venues:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    fetchVenues(1, { [key]: value });
  };

  const handlePageChange = (page) => {
    fetchVenues(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCreateModal = () => {
    setEditingVenue(null);
    reset({ name: "", address: "", latitude: "", longitude: "" });
    setShowModal(true);
  };

  const openEditModal = (venue) => {
    setEditingVenue(venue);
    reset({
      name: venue.name || venue.venue_name || "",
      address: venue.address || "",
      latitude: venue.latitude || "",
      longitude: venue.longitude || "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingVenue(null);
  };

  const handleToggleStatus = async (venue) => {
    const newStatus = venue.status === "active" ? "closed" : "active";
    try {
      await pickleballCourtService.update(venue.id, { status: newStatus });
      setVenues((prev) => prev.map((v) => (v.id === venue.id ? { ...v, status: newStatus } : v)));
      await Swal.fire({
        icon: "success",
        title: newStatus === "active" ? "Venue Activated!" : "Venue Deactivated!",
        text: newStatus === "active" ? "The venue is now active." : "The venue has been deactivated.",
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        position: "center",
        toast: true,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "Failed to update status. Please try again.",
      });
    }
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const venueData = {
        ...data,
        latitude: data.latitude ? parseFloat(data.latitude) : null,
        longitude: data.longitude ? parseFloat(data.longitude) : null,
      };
      if (editingVenue) {
        await pickleballCourtService.update(editingVenue.id, venueData);
        setVenues((prev) => prev.map((v) => (v.id === editingVenue.id ? { ...v, ...venueData } : v)));
        await Swal.fire({
          icon: "success",
          title: "Venue Updated!",
          text: "The venue has been updated successfully.",
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          position: "center",
          toast: true,
        });
      } else {
        const response = await pickleballCourtService.create(venueData);
        setVenues((prev) => [response.data, ...prev]);
        await Swal.fire({
          icon: "success",
          title: "Venue Added!",
          text: "The new venue has been added successfully.",
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          position: "center",
          toast: true,
        });
      }
      closeModal();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "Failed to save venue. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    fetchVenues();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-text)]">Venue Management</h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Add, edit, and remove pickleball courts across the platform.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <i className="bi bi-plus-lg"></i> Add Venue
        </button>
      </div>

      <div className="card p-3">
        <form onSubmit={(e) => { e.preventDefault(); handleFilterChange("search", e.target.search.value); }}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative min-w-[16rem]">
              <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-subtle)] text-sm"></i>
              <input
                type="text"
                name="search"
                className="input pl-9 h-8 py-1 text-sm w-full"
                placeholder="Search by name or address..."
                defaultValue={filters.search}
              />
            </div>
            <label className="toggle-wrapper whitespace-nowrap flex-shrink-0" style={{ width: "auto" }}>
              <input
                id="venue-status-filter"
                className="toggle-input"
                type="checkbox"
                checked={filters.status === "closed"}
                onChange={(e) => {
                  handleFilterChange("status", e.target.checked ? "closed" : "");
                }}
              />
              <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb"></span></span>
              <span className="toggle-label text-sm text-[var(--color-text-muted)]">Show inactive venues</span>
            </label>
          </div>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)]">
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">Court</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">Address</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">Coordinates</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">Status</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">Added</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {venues.map((venue) => (
                <tr key={venue.id} className="hover:bg-[var(--color-bg-muted)] last:border-b-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--color-text)]">{venue.name || venue.venue_name}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--color-text-muted)] max-w-[200px] truncate">{venue.address}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs text-[var(--color-text-muted)] font-mono">
                      <span className="block">{parseFloat(venue.latitude).toFixed(5)}</span>
                      <span className="block">{parseFloat(venue.longitude).toFixed(5)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`status-badge text-xs border ${
                      venue.status === "active"
                        ? "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] border-[var(--color-lime-light)]"
                        : venue.status === "pending"
                        ? "bg-[#fef3c7] text-[#b45309] border-[#fde68a]"
                        : venue.status === "closed"
                        ? "bg-[#fee2e2] text-[#b91c1c] border-[#fca5a5]"
                        : "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)] border-[var(--color-border)]"
                    }`}>
                      {venue.status.charAt(0).toUpperCase() + venue.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--color-text-muted)]">
                    {format(new Date(venue.created_at), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        className="btn btn-ghost size-9 text-[var(--color-text)] hover:text-[var(--color-lime-hover)] hover:bg-[var(--color-lime-bg)] rounded-md"
                        onClick={() => openEditModal(venue)}
                        title="Edit venue"
                        aria-label="Edit venue"
                      >
                        <i className="bi bi-pencil text-sm"></i>
                      </button>
                      <button
                        className={`btn btn-ghost size-9 rounded-md ${
                          venue.status === "active"
                            ? "text-[var(--color-text-muted)] hover:text-red-600 hover:bg-[#fee2e2]"
                            : "text-[var(--color-text-muted)] hover:text-green-600 hover:bg-[#dcfce7]"
                        }`}
                        onClick={() => handleToggleStatus(venue)}
                        title={venue.status === "active" ? "Deactivate venue" : "Activate venue"}
                        aria-label={venue.status === "active" ? "Deactivate venue" : "Activate venue"}
                      >
                        <i className={`bi ${venue.status === "active" ? "bi-slash-circle text-sm" : "bi-check-circle text-sm"}`}></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {venues.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                    No venues found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="border-t border-[var(--color-border)] p-3">
            <nav className="pagination-nav" aria-label="Venues pagination" style={{ marginTop: 0 }}>
              <ul className="pagination-list">
                <li className={`page-item ${pagination.page === 1 ? "opacity-50 pointer-events-none" : ""}`}>
                  <button className="page-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1} aria-label="Previous page">
                    <i className="bi bi-chevron-left" aria-hidden="true"></i>
                  </button>
                </li>
                {(() => {
                  const pages = [];
                  const total = pagination.totalPages;
                  const current = pagination.page;
                  if (total <= 5) {
                    for (let i = 1; i <= total; i++) pages.push(i);
                  } else {
                    pages.push(1);
                    if (current > 3) pages.push("...");
                    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
                    if (current < total - 2) pages.push("...");
                    pages.push(total);
                  }
                  return pages.map((p, idx) =>
                    p === "..." ? (
                      <li key={`ellipsis-${idx}`} className="page-item">
                        <span className="page-btn pointer-events-none text-[var(--color-text-muted)]">…</span>
                      </li>
                    ) : (
                      <li key={p} className="page-item">
                        <button
                          className={`page-btn ${pagination.page === p ? "bg-[var(--color-lime)] border-[var(--color-lime)] text-[var(--color-dark-blue)]" : ""}`}
                          onClick={() => handlePageChange(p)}
                          aria-current={pagination.page === p ? "page" : undefined}
                        >
                          {p}
                        </button>
                      </li>
                    )
                  );
                })()}
                <li className={`page-item ${pagination.page === pagination.totalPages ? "opacity-50 pointer-events-none" : ""}`}>
                  <button className="page-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.totalPages} aria-label="Next page">
                    <i className="bi bi-chevron-right" aria-hidden="true"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-4 pt-4"
          onClick={closeModal}
          role="presentation"
        >
          <div
            className="card relative w-full max-w-md p-0 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[var(--color-bg-muted)] px-6 pt-6 pb-5 rounded-t-[inherit]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--color-text)] leading-tight">
                    {editingVenue ? "Edit Venue" : "Add New Venue"}
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1">
                    {editingVenue ? "Update the court details below." : "Fill in the details to add a new court."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="size-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center hover:text-[var(--color-text)] transition-colors flex-shrink-0"
                  aria-label="Close"
                >
                  <i className="bi bi-x text-base"></i>
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="px-6 py-4 space-y-3">
                <div>
                  <label htmlFor="name" className="label">Court Name <span className="text-red-500">*</span></label>
                  <input
                    id="name"
                    type="text"
                    className={`input ${errors.name ? "border-red-500" : ""}`}
                    placeholder="e.g. SM Mall Pickleball Court"
                    {...register("name", { required: "Court name is required" })}
                  />
                  {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
                </div>

                <div>
                  <label htmlFor="address" className="label">Address <span className="text-red-500">*</span></label>
                  <textarea
                    id="address"
                    rows={2}
                    className={`input resize-none ${errors.address ? "border-red-500" : ""}`}
                    placeholder="Full address of the court"
                    {...register("address", { required: "Address is required" })}
                  />
                  {errors.address && <p className="text-xs text-red-500 mt-1">{errors.address.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="latitude" className="label">Latitude <span className="text-red-500">*</span></label>
                    <input
                      id="latitude"
                      type="number"
                      step="any"
                      className={`input font-mono text-sm ${errors.latitude ? "border-red-500" : ""}`}
                      placeholder="e.g. 14.5995"
                      {...register("latitude", { required: "Required" })}
                    />
                    {errors.latitude && <p className="text-xs text-red-500 mt-1">{errors.latitude.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="longitude" className="label">Longitude <span className="text-red-500">*</span></label>
                    <input
                      id="longitude"
                      type="number"
                      step="any"
                      className={`input font-mono text-sm ${errors.longitude ? "border-red-500" : ""}`}
                      placeholder="e.g. 120.9842"
                      {...register("longitude", { required: "Required" })}
                    />
                    {errors.longitude && <p className="text-xs text-red-500 mt-1">{errors.longitude.message}</p>}
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[var(--color-border)] flex justify-end gap-3">
                <button type="button" className="btn btn-ghost text-sm px-4 py-1.5" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary text-sm px-4 py-1.5" disabled={submitting}>
                  {submitting ? "Saving..." : editingVenue ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
