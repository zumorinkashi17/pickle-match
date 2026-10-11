import { useState, useEffect } from "react";
import { format } from "date-fns";
import { notificationService } from "../services/notificationService";
import { LoadingSpinner } from "../components/LoadingSpinner";

export function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [filter, setFilter] = useState("all");

  const fetchNotifications = async (page = 1, filterParam = filter) => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (filterParam !== "all") {
        params.is_read = filterParam === "unread" ? "false" : "true";
      }
      const response = await notificationService.list(params);
      setNotifications(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(1, filter);
  }, [filter]);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const handlePageChange = (page) => {
    fetchNotifications(page, filter);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 fw-bold mb-0">Notifications</h1>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
          >
            <i className="bi bi-check-all me-1"></i>Mark All Read
          </button>
        </div>
      </div>

      <div className="btn-group mb-4" role="group">
        <button
          type="button"
          className={`btn ${filter === "all" ? "btn-primary" : "btn-outline-primary"}`}
          onClick={() => setFilter("all")}
        >
          All
        </button>
        <button
          type="button"
          className={`btn ${filter === "unread" ? "btn-primary" : "btn-outline-primary"}`}
          onClick={() => setFilter("unread")}
        >
          Unread {unreadCount > 0 && <span className="badge bg-light text-primary ms-1">{unreadCount}</span>}
        </button>
        <button
          type="button"
          className={`btn ${filter === "read" ? "btn-primary" : "btn-outline-primary"}`}
          onClick={() => setFilter("read")}
        >
          Read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-bell-slash text-muted" style={{ fontSize: "4rem" }}></i>
          <h4 className="mt-3 text-muted">No notifications</h4>
          <p className="text-muted">You're all caught up!</p>
        </div>
      ) : (
        <>
          <div className="list-group list-group-flush">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`list-group-item ${!notification.is_read ? "fw-bold bg-light" : ""}`}
              >
                <div className="d-flex w-100 justify-content-between">
                  <h6 className="mb-1">{notification.title}</h6>
                  <small className="text-muted">{format(new Date(notification.created_at), "MMM d, yyyy h:mm a")}</small>
                </div>
                <p className="mb-1">{notification.message}</p>
                <div className="d-flex justify-content-between align-items-center">
                  {!notification.is_read && (
                    <span className="badge bg-primary">New</span>
                  )}
                  {!notification.is_read && (
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      Mark as Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav aria-label="Notifications pagination" className="mt-4">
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