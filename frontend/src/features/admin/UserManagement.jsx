import { useState, useEffect } from "react";
import { format } from "date-fns";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const ROLE_BADGES = {
  admin: "danger",
  organizer: "warning",
  player: "primary",
};

export function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [filters, setFilters] = useState({ role: "", is_active: "", search: "" });

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 20, ...filters };
      Object.keys(params).forEach((key) => {
        if (params[key] === "") delete params[key];
      });
      const response = await adminService.listUsers(params);
      setUsers(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    fetchUsers(1);
  };

  const handlePageChange = (page) => {
    fetchUsers(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminService.updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } catch (error) {
      alert("Failed to update role: " + error.message);
    }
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

  useEffect(() => {
    fetchUsers();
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
      <h1 className="h3 fw-bold mb-4">User Management</h1>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <form onSubmit={(e) => { e.preventDefault(); handleFilterChange("search", e.target.search.value); }}>
            <div className="row g-3">
              <div className="col-md-4">
                <input
                  type="text"
                  name="search"
                  className="form-control"
                  placeholder="Search by name or email..."
                  defaultValue={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                />
              </div>
              <div className="col-md-3">
                <select
                  className="form-select"
                  defaultValue={filters.role}
                  onChange={(e) => handleFilterChange("role", e.target.value)}
                >
                  <option value="">All Roles</option>
                  <option value="player">Player</option>
                  <option value="organizer">Organizer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="col-md-3">
                <select
                  className="form-select"
                  defaultValue={filters.is_active}
                  onChange={(e) => handleFilterChange("is_active", e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      {user.profile_image ? (
                        <img src={user.profile_image} alt={user.display_name} className="rounded-circle" style={{ width: 36, height: 36 }} />
                      ) : (
                        <div className="bg-secondary bg-opacity-25 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 36, height: 36 }}>
                          <i className="bi bi-person-fill text-secondary"></i>
                        </div>
                      )}
                      <div className="fw-medium">{user.display_name}</div>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`badge bg-${ROLE_BADGES[user.role] || "secondary"}`}>
                      {user.role}
                    </span>
                  </td>
                  <td>
                    <span className={`badge bg-${user.is_active ? "success" : "secondary"}`}>
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{format(new Date(user.created_at), "MMM d, yyyy")}</td>
                  <td>
                    <div className="btn-group btn-group-sm">
                      <select
                        className="form-select form-select-sm"
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        style={{ width: "auto" }}
                      >
                        <option value="player">Player</option>
                        <option value="organizer">Organizer</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        className="btn btn-outline-secondary"
                        onClick={() => handleStatusChange(user.id, !user.is_active)}
                      >
                        <i className={`bi ${user.is_active ? "bi-person-x" : "bi-person-check"}`}></i>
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
            <nav aria-label="Users pagination">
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
    </div>
  );
}