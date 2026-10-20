import { useState, useEffect } from "react";
import { format } from "date-fns";
import { adminService } from "../../services/adminService";
import { API_ORIGIN } from "../../services/api";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { useAuth } from "../../contexts/AuthContext";

export function UserManagement() {
  const { user } = useAuth();
  const currentUserId = user?.id;
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewLoading, setViewLoading] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [viewedUser, setViewedUser] = useState(null);
  const [viewError, setViewError] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [filters, setFilters] = useState({ is_active: "", search: "" });

  const fetchUsers = async (page = 1, filterOverrides = null) => {
    setLoading(true);
    try {
      const params = { page, limit: 20, ...filters, ...filterOverrides };
      Object.keys(params).forEach((key) => {
        if (params[key] === "") delete params[key];
      });
      const response = await adminService.listUsers(params);
      setUsers(response.data.filter((u) => u.id !== currentUserId));
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    fetchUsers(1, { [key]: value });
  };

  const handlePageChange = (page) => {
    fetchUsers(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStatusChange = async (userId, isActive) => {
    try {
      await adminService.updateUserStatus(userId, isActive);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: isActive } : u))
      );
    } catch (error) {
      alert("Failed to update status: " + error.message);
    }
  };

  const handleViewUser = async (userId) => {
    setViewLoading(true);
    setViewError(null);
    try {
      const response = await adminService.getUser(userId);
      setViewedUser(response.data);
    } catch (error) {
      setViewError("Failed to load user details: " + error.message);
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewedUser(null);
    setViewError(null);
  };

  useEffect(() => {
    fetchUsers();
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
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--color-text)]">User Management</h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Manage platform users, roles, and account status.
        </p>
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
                placeholder="Search by name or email..."
                defaultValue={filters.search}
              />
            </div>
            <label className="toggle-wrapper whitespace-nowrap flex-shrink-0" style={{ width: "auto" }}>
              <input
                id="user-status-filter"
                className="toggle-input"
                type="checkbox"
                checked={filters.is_active === "false"}
                onChange={(e) => {
                  handleFilterChange("is_active", e.target.checked ? "false" : "");
                }}
              />
              <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb"></span></span>
              <span className="toggle-label">Show inactive users</span>
            </label>
          </div>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-muted)]">
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  User
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Email
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Joined
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--color-text-subtle)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-muted)]"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {user.profile_image ? (
                        <img
                          src={user.profile_image.startsWith("http") ? user.profile_image : `${API_ORIGIN}${user.profile_image}`}
                          alt={user.display_name}
                          className="size-9 rounded-full object-cover"
                        />
                      ) : (
                        <div className="size-9 rounded-full bg-[var(--color-bg-muted)] flex items-center justify-center text-[var(--color-text-subtle)]">
                          <i className="bi bi-person-fill text-sm"></i>
                        </div>
                      )}
                      <div className="font-medium text-[var(--color-text)]">{user.display_name}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text)]">{user.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`status-badge text-xs border ${user.is_active ? "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] border-[var(--color-lime-light)]" : "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)] border-[var(--color-border)]"}`}
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-muted)]">
                    {format(new Date(user.created_at), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-muted)]"
                        onClick={() => handleViewUser(user.id)}
                        title="View user details"
                        aria-label="View user details"
                        disabled={viewLoading}
                      >
                        <i className={`bi bi-eye text-xs ${viewLoading ? "opacity-50" : ""}`}></i>
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="border-t border-[var(--color-border)] p-3">
            <nav className="pagination-nav" aria-label="Users pagination" style={{ marginTop: 0 }}>
              <ul className="pagination-list">
                <li className={`page-item ${pagination.page === 1 ? "opacity-50 pointer-events-none" : ""}`}>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    aria-label="Previous page"
                  >
                    <i className="bi bi-chevron-left" aria-hidden="true"></i>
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
                    <li key={pageNum} className="page-item">
                      <button
                        className={`page-btn ${pagination.page === pageNum ? "bg-[var(--color-lime)] border-[var(--color-lime)] text-[var(--color-dark-blue)]" : ""}`}
                        onClick={() => handlePageChange(pageNum)}
                        aria-current={pagination.page === pageNum ? "page" : undefined}
                      >
                        {pageNum}
                      </button>
                    </li>
                  );
                })}
                <li className={`page-item ${pagination.page === pagination.totalPages ? "opacity-50 pointer-events-none" : ""}`}>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                    aria-label="Next page"
                  >
                    <i className="bi bi-chevron-right" aria-hidden="true"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      {viewedUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-4 pt-4"
          onClick={closeViewModal}
          role="presentation"
        >
          <div
            className="card relative w-full max-w-sm p-0 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Hero header */}
            <div className="relative bg-[var(--color-bg-muted)] px-6 pt-6 pb-6 rounded-t-[inherit]">
              <button
                type="button"
                onClick={closeViewModal}
                className="absolute top-4 right-4 size-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center hover:text-[var(--color-text)] transition-colors"
                aria-label="Close"
              >
                <i className="bi bi-x text-base"></i>
              </button>
              <div className="flex flex-col items-center text-center gap-3">
                <div className="size-20 rounded-full overflow-hidden ring-4 ring-[var(--color-bg-elevated)] shadow-lg flex-shrink-0">
                  {viewedUser.profile_image ? (
                    <img
                      src={viewedUser.profile_image.startsWith("http") ? viewedUser.profile_image : `${API_ORIGIN}${viewedUser.profile_image}`}
                      alt={viewedUser.display_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[var(--color-bg-elevated)] text-[var(--color-text-subtle)]">
                      <i className="bi bi-person-fill text-3xl"></i>
                    </div>
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--color-text)] leading-tight">
                    {viewedUser.display_name}
                  </h2>
                  <p className="text-sm text-[var(--color-text-muted)] mt-0.5">{viewedUser.email}</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border ${
                    viewedUser.is_active
                      ? "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] border-[var(--color-lime-light)]"
                      : "bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border-[var(--color-border)]"
                  }`}>
                    <i className={`bi ${viewedUser.is_active ? "bi-circle-fill text-[0.45rem]" : "bi-circle text-[0.45rem]"}`}></i>
                    {viewedUser.is_active ? "Active" : "Inactive"}
                  </span>
                  {viewedUser.skill_level && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border-[var(--color-border)]">
                      <i className="bi bi-trophy-fill text-amber-500 text-[0.6rem]"></i>
                      {viewedUser.skill_level.charAt(0).toUpperCase() + viewedUser.skill_level.slice(1)}
                    </span>
                  )}
                  {viewedUser.general_location && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] border-[var(--color-border)]">
                      <i className="bi bi-geo-alt-fill text-[0.6rem]"></i>
                      {viewedUser.general_location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="mx-4 mt-3 grid grid-cols-3 gap-2">
              {[
                { label: "Rating", value: viewedUser.total_reviews === 0 ? "—" : viewedUser.average_rating, sub: `${viewedUser.total_reviews} review${viewedUser.total_reviews !== 1 ? "s" : ""}`, icon: "bi-star-fill", iconColor: "text-amber-500" },
                { label: "Organized", value: viewedUser.organized_count || 0, sub: "sessions", icon: "bi-calendar2-check-fill", iconColor: "text-[var(--color-lime-hover)]" },
                { label: "Played", value: viewedUser.participated_count || 0, sub: "sessions", icon: "bi-controller", iconColor: "text-[var(--color-text-muted)]" },
              ].map(({ label, value, sub, icon, iconColor }) => (
                <div key={label} className="card bg-[var(--color-bg-elevated)] p-3 flex flex-col items-center text-center gap-1 shadow-md">
                  <i className={`bi ${icon} text-sm ${iconColor}`}></i>
                  <p className="text-base font-bold text-[var(--color-text)] leading-none">{value}</p>
                  <p className="text-[0.65rem] text-[var(--color-text-muted)] leading-tight">{sub}</p>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 flex items-center justify-between mt-2">
              <span className="text-xs text-[var(--color-text-subtle)] flex items-center gap-1">
                <i className="bi bi-calendar3"></i>
                Joined {format(new Date(viewedUser.created_at), "MMM d, yyyy")}
              </span>
              <button
                type="button"
                onClick={async () => {
                  setDeactivating(true);
                  try {
                    await handleStatusChange(viewedUser.id, !viewedUser.is_active);
                    closeViewModal();
                  } finally {
                    setDeactivating(false);
                  }
                }}
                className={`btn text-sm px-4 py-1.5 disabled:opacity-50 disabled:pointer-events-none ${viewedUser.is_active ? "bg-red-600 text-white hover:bg-red-700" : "bg-[var(--color-lime)] text-[var(--color-dark-blue)] hover:bg-[var(--color-lime-hover)]"} disabled={deactivating}`}
              >
                {deactivating ? "Updating..." : viewedUser.is_active ? "Deactivate user" : "Activate user"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
