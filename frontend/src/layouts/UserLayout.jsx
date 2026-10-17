import { Outlet, Navigate, useLocation } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";
import { useAuth } from "../contexts/AuthContext";
import { PageSkeleton, DashboardSkeleton } from "../components/Skeleton";

export function UserLayout() {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container-page pt-24 pb-8">
        {location.pathname === "/dashboard" ? <DashboardSkeleton /> : <PageSkeleton />}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const adminBlockedRoutes = ["/dashboard", "/create-session", "/edit-session", "/my-sessions"];
  if (user?.role === "admin" && adminBlockedRoutes.some((path) => location.pathname.startsWith(path))) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 pt-16 lg:pt-18">
        <div className="container-page py-8">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}