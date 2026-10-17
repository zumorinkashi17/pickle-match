import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { notificationService } from "../services/notificationService";
import { API_ORIGIN } from "../services/api";
import Swal from "sweetalert2";
import { Bell, User, SignOut, List, X, CaretDown, CalendarBlank } from "@phosphor-icons/react";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const firstName = user?.display_name?.split(" ")[0] || "";
  const avatarUrl = user?.profile_image
    ? user.profile_image.startsWith("http")
      ? user.profile_image
      : `${API_ORIGIN}${user.profile_image}`
    : null;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Log out?",
      text: "You'll need to log in again to continue.",
      showCancelButton: true,
      confirmButtonText: "Log out",
      cancelButtonText: "Cancel",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        popup: "swal-mini",
        confirmButton: "swal-mini-btn swal-mini-confirm",
        cancelButton: "swal-mini-btn swal-mini-cancel",
      },
    });
    if (result.isConfirmed) {
      setProfileOpen(false);
      logout();
      navigate("/");
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!isAuthenticated) return;
      try {
        const response = await notificationService.getUnreadCount();
        if (!cancelled) setNotificationCount(response.data.unread_count);
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };
    load();
    const interval = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  const fetchRecentNotifications = async () => {
    if (!isAuthenticated) return;
    setLoadingNotifications(true);
    try {
      const response = await notificationService.list({ page: 1, limit: 3 });
      setRecentNotifications(response.data);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const toggleNotifications = () => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    setProfileOpen(false);
    if (next) fetchRecentNotifications();
  };

  const handleNotificationClick = async (notification) => {
    setNotificationsOpen(false);
    if (!notification.is_read) {
      try {
        await notificationService.markAsRead(notification.id);
        setNotificationCount((count) => Math.max(0, count - 1));
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }
    navigate("/notifications");
  };

  const navLinks = [
    { path: "/browse", label: "Find a Game", public: true },
    { path: "/venues", label: "Venues", public: true },
  ];

  const userLinks = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/create-session", label: "Create Session" },
  ];

  const adminLinks = [
    { path: "/admin", label: "Admin Dashboard" },
    { path: "/admin/users", label: "User Management" },
    { path: "/admin/venues", label: "Venue Management" },
    { path: "/admin/sessions", label: "Session Monitoring" },
    { path: "/admin/reports", label: "Reports" },
  ];

  const isActive = (path) =>
    path === "/admin"
      ? location.pathname === "/admin"
      : location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <nav className="fixed top-0 left-0 right-0 z-[1050] bg-[var(--color-bg-elevated)]/90 backdrop-blur-md border-b border-[var(--color-border)]">
      <div className="container-page">
        <div className="flex items-center justify-between h-16 lg:h-18">
          <Link to="/" className="flex items-center gap-2 font-display font-semibold text-xl text-[var(--color-text)]" aria-label="PickleMatch Home">
            <img src="/logo.png" alt="PickleMatch" className="h-8 w-auto" />
            <span>PickleMatch</span>
          </Link>

          <div className="hidden lg:flex items-center gap-6">
            {user?.role !== "admin" && navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors ${
                  isActive(link.path)
                    ? "text-[var(--color-lime-hover)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated && user?.role !== "admin" && userLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors ${
                  isActive(link.path)
                    ? "text-[var(--color-lime-hover)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated && user?.role === "admin" && adminLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors ${
                  isActive(link.path)
                    ? "text-[var(--color-lime-hover)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <div className="relative">
                  <button
                    className="relative p-2 rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)] transition-colors"
                    onClick={toggleNotifications}
                    aria-label={`Notifications${notificationCount > 0 ? `, ${notificationCount} unread` : ""}`}
                    aria-expanded={notificationsOpen}
                  >
                    <Bell size={20} weight="regular" />
                    {notificationCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-[var(--color-lime)] text-[var(--color-dark-blue)] text-[10px] font-semibold w-5 h-5 rounded-full flex items-center justify-center">
                        {notificationCount > 9 ? "9+" : notificationCount}
                      </span>
                    )}
                  </button>

                  {notificationsOpen && (
                    <div className="fixed inset-x-4 top-[4.5rem] z-[1050] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-xl animate-scale-in sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
                      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--color-border)]">
                        <h3 className="text-sm font-semibold text-[var(--color-text)]">Notifications</h3>
                        {notificationCount > 0 && (
                          <span className="text-xs font-medium text-[var(--color-lime-hover)]">
                            {notificationCount} unread
                          </span>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto">
                        {loadingNotifications ? (
                          <p className="px-4 py-6 text-center text-sm text-[var(--color-text-muted)]">
                            Loading...
                          </p>
                        ) : recentNotifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-sm text-[var(--color-text-muted)]">
                            You&apos;re all caught up.
                          </p>
                        ) : (
                          recentNotifications.map((notification) => (
                            <button
                              key={notification.id}
                              type="button"
                              onClick={() => handleNotificationClick(notification)}
                              className={`flex w-full items-start gap-3 border-b border-[var(--color-border)] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[var(--color-bg-muted)] ${
                                !notification.is_read ? "bg-[var(--color-lime-bg)]/40" : ""
                              }`}
                            >
                              <span
                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                  notification.is_read ? "bg-transparent" : "bg-[var(--color-lime)]"
                                }`}
                                aria-hidden="true"
                              ></span>
                              <span className="min-w-0 flex-1">
                                <span
                                  className={`block truncate text-sm ${
                                    notification.is_read
                                      ? "font-medium text-[var(--color-text)]"
                                      : "font-semibold text-[var(--color-text)]"
                                  }`}
                                >
                                  {notification.title}
                                </span>
                                <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">
                                  {notification.message}
                                </span>
                                <span className="mt-1 block text-[11px] text-[var(--color-text-subtle)]">
                                  {formatDistanceToNow(new Date(notification.created_at), {
                                    addSuffix: true,
                                  })}
                                </span>
                              </span>
                            </button>
                          ))
                        )}
                      </div>

                      <Link
                        to="/notifications"
                        className="block border-t border-[var(--color-border)] px-4 py-2.5 text-center text-sm font-medium text-[var(--color-lime-hover)] transition-colors hover:bg-[var(--color-bg-muted)]"
                        onClick={() => setNotificationsOpen(false)}
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    className="flex items-center gap-2 p-1.5 rounded-full hover:bg-[var(--color-bg-muted)] transition-colors"
                    onClick={() => {
                      setProfileOpen(!profileOpen);
                      setNotificationsOpen(false);
                    }}
                    aria-expanded={profileOpen}
                    aria-label="User menu"
                  >
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[var(--color-accent-bg)] flex items-center justify-center">
                        <User size={16} weight="bold" className="text-[var(--color-accent)]" />
                      </div>
                    )}
                    <span className="hidden sm:block text-sm font-medium text-[var(--color-text)]">{firstName}</span>
                    <CaretDown size={14} weight="regular" className="text-[var(--color-text-subtle)]" />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-xl py-2 z-50 animate-scale-in">
                      <div className="px-4 py-3 border-b border-[var(--color-border)]">
                        <p className="text-sm font-semibold text-[var(--color-text)]">{user?.display_name}</p>
                        <p className="text-xs text-[var(--color-text-subtle)] truncate">{user?.email}</p>
                      </div>
                      <Link to="/profile" className="flex items-center gap-2 px-4 py-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)]" onClick={() => setProfileOpen(false)}>
                        <User size={16} weight="regular" />
                        Profile
                      </Link>
                      {user?.role !== "admin" && (
                        <Link to="/my-sessions" className="flex items-center gap-2 px-4 py-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)]" onClick={() => setProfileOpen(false)}>
                          <CalendarBlank size={16} weight="regular" />
                          My Sessions
                        </Link>
                      )}
                      <hr className="my-2 border-[var(--color-border)]" />
                      <button onClick={handleLogout} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700" type="button">
                        <SignOut size={16} weight="regular" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden lg:flex items-center gap-2">
                <Link to="/login" className="btn-ghost">Login</Link>
                <Link to="/register" className="btn-primary">Sign Up</Link>
              </div>
            )}

            <button
              className="lg:hidden p-2 rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)] transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={24} weight="regular" /> : <List size={24} weight="regular" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-[var(--color-border)] animate-slide-up">
            <div className="flex flex-col gap-2">
              {user?.role !== "admin" && navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-[var(--radius-md)] text-base font-medium transition-colors ${
                    isActive(link.path)
                      ? "bg-[var(--color-accent-bg)] text-[var(--color-accent)]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)]"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              {isAuthenticated && user?.role !== "admin" && userLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-[var(--radius-md)] text-base font-medium transition-colors ${
                    isActive(link.path)
                      ? "bg-[var(--color-accent-bg)] text-[var(--color-accent)]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)]"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              {isAuthenticated && user?.role === "admin" && adminLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-[var(--radius-md)] text-base font-medium transition-colors ${
                    isActive(link.path)
                      ? "bg-[var(--color-accent-bg)] text-[var(--color-accent)]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)]"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              {!isAuthenticated && (
                <div className="flex flex-col gap-2 pt-2 border-t border-[var(--color-border)]">
                  <Link to="/login" className="btn-secondary text-center" onClick={() => setMobileMenuOpen(false)}>Login</Link>
                  <Link to="/register" className="btn-primary text-center" onClick={() => setMobileMenuOpen(false)}>Sign Up</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}