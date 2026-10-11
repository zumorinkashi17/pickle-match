import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { notificationService } from "../services/notificationService";
import { Bell, User, SignOut, List, X, CaretDown } from "@phosphor-icons/react";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const fetchNotificationCount = async () => {
    if (isAuthenticated) {
      try {
        const response = await notificationService.getUnreadCount();
        setNotificationCount(response.data.unread_count);
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    }
  };

  useEffect(() => {
    fetchNotificationCount();
    const interval = setInterval(fetchNotificationCount, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const navLinks = [
    { path: "/browse", label: "Find a Game", public: true },
    { path: "/venues", label: "Venues", public: true },
  ];

  const userLinks = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/create-session", label: "Create Session" },
    { path: "/my-sessions", label: "My Sessions" },
    { path: "/notifications", label: "Notifications" },
    { path: "/profile", label: "Profile" },
  ];

  const adminLinks = [
    { path: "/admin", label: "Admin Dashboard" },
    { path: "/admin/users", label: "User Management" },
    { path: "/admin/venues", label: "Venue Management" },
    { path: "/admin/sessions", label: "Session Monitoring" },
    { path: "/admin/reports", label: "Reports" },
  ];

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[var(--color-bg-elevated)]/90 backdrop-blur-md border-b border-[var(--color-border)]">
      <div className="container-page">
        <div className="flex items-center justify-between h-16 lg:h-18">
          <Link to="/" className="flex items-center gap-2 font-display font-semibold text-xl text-[var(--color-text)]" aria-label="PickleMatch Home">
            <img src="/logo.png" alt="PickleMatch" className="h-8 w-auto" />
            <span>PickleMatch</span>
          </Link>

          <div className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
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

            {isAuthenticated && userLinks.map((link) => (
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
                    onClick={() => setNotificationsOpen(!notificationsOpen)}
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
                    <div className="absolute right-0 mt-2 w-72 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-xl py-2 z-50 animate-scale-in">
                      <div className="px-4 py-2 border-b border-[var(--color-border)]">
                        <h3 className="text-sm font-semibold text-[var(--color-text)]">Notifications</h3>
                      </div>
                      <Link
                        to="/notifications"
                        className="block px-4 py-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-accent)] hover:bg-[var(--color-bg-muted)]"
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
                    onClick={() => setProfileOpen(!profileOpen)}
                    aria-expanded={profileOpen}
                    aria-label="User menu"
                  >
                    {user?.profile_image ? (
                      <img src={user.profile_image} alt="" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[var(--color-accent-bg)] flex items-center justify-center">
                        <User size={16} weight="bold" className="text-[var(--color-accent)]" />
                      </div>
                    )}
                    <span className="hidden sm:block text-sm font-medium text-[var(--color-text)]">{user?.display_name}</span>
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
                      <Link to="/my-sessions" className="flex items-center gap-2 px-4 py-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-muted)]" onClick={() => setProfileOpen(false)}>
                        <svg size={16} weight="regular" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        My Sessions
                      </Link>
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
              {navLinks.map((link) => (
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
              {isAuthenticated && userLinks.map((link) => (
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