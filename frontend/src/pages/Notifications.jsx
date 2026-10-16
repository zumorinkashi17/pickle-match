import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { notificationService } from "../services/notificationService";
import { PageSkeleton } from "../components/Skeleton";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "read", label: "Read" },
];

export function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [filter, setFilter] = useState("all");
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async (page = 1, filterParam = filter) => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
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
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = { page: 1, limit: 10 };
        if (filter !== "all") {
          params.is_read = filter === "unread" ? "false" : "true";
        }
        const response = await notificationService.list(params);
        if (!cancelled) {
          setNotifications(response.data);
          setPagination(response.pagination);
        }
      } catch (error) {
        console.error("Failed to load notifications:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await notificationService.getUnreadCount();
        if (!cancelled) setUnreadCount(response.data.unread_count);
      } catch (error) {
        console.error("Failed to fetch unread count:", error);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    } finally {
      setMarkingAll(false);
    }
  };

  const handlePageChange = (page) => {
    fetchNotifications(page, filter);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return <PageSkeleton />;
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
    <div>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Updates on your sessions, join requests, and more.
          </p>
        </div>
        <button
          type="button"
          onClick={handleMarkAllAsRead}
          disabled={unreadCount === 0 || markingAll}
          className="btn btn-secondary text-sm"
        >
          <i className="bi bi-check2-all" aria-hidden="true"></i>
          Mark all as read
        </button>
      </header>

      <div
        role="tablist"
        className="mb-5 inline-flex w-full gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-muted)] p-1 sm:w-auto"
      >
        {FILTERS.map((tab) => {
          const isActive = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter(tab.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-sm)] px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              }`}
            >
              {tab.label}
              {tab.key === "unread" && unreadCount > 0 && (
                <span
                  className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-[var(--radius-full)] px-1.5 text-xs font-semibold ${
                    isActive
                      ? "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
                      : "bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]"
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {notifications.length === 0 ? (
        <div className="browse-empty">
          <div className="browse-empty__icon" aria-hidden="true">
            <i className="bi bi-bell-slash"></i>
          </div>
          <h3>No notifications</h3>
          <p>
            {filter === "unread" ? "You're all caught up!" : "Nothing to show here yet."}
          </p>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3" role="list">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`card p-4 sm:p-5 ${
                  notification.is_read
                    ? ""
                    : "border-l-4 border-l-[var(--color-lime)]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${
                      notification.is_read
                        ? "bg-[var(--color-bg-muted)] text-[var(--color-text-subtle)]"
                        : "bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
                    }`}
                    aria-hidden="true"
                  >
                    <i className={`bi ${notification.is_read ? "bi-bell" : "bi-bell-fill"}`}></i>
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <h2
                        className={`text-sm ${
                          notification.is_read
                            ? "font-medium text-[var(--color-text)]"
                            : "font-semibold text-[var(--color-text)]"
                        }`}
                      >
                        {notification.title}
                      </h2>
                      <span className="text-xs text-[var(--color-text-subtle)]">
                        {format(new Date(notification.created_at), "MMM d, yyyy h:mm a")}
                      </span>
                    </div>

                    <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                      {notification.message}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-4">
                      {!notification.is_read && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(notification.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-lime-hover)] transition-colors hover:underline"
                        >
                          <i className="bi bi-check2" aria-hidden="true"></i>
                          Mark as read
                        </button>
                      )}
                      {notification.related_session_id && (
                        <Link
                          to={`/sessions/${notification.related_session_id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)]"
                        >
                          <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                          View session
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {pagination.totalPages > 1 && (
            <nav aria-label="Notifications pagination" className="pagination-nav">
              <ul className="pagination-list">
                <li className={`page-item ${pagination.page === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    aria-label="Previous page"
                  >
                    <i className="bi bi-chevron-left" aria-hidden="true"></i>
                  </button>
                </li>
                {pageNumbers.map((pageNum) => (
                  <li
                    key={pageNum}
                    className={`page-item ${pagination.page === pageNum ? "active" : ""}`}
                  >
                    <button className="page-btn" onClick={() => handlePageChange(pageNum)}>
                      {pageNum}
                    </button>
                  </li>
                ))}
                <li
                  className={`page-item ${
                    pagination.page === pagination.totalPages ? "disabled" : ""
                  }`}
                >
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
          )}
        </>
      )}
    </div>
  );
}
