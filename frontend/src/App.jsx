import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { PublicLayout } from "./layouts/PublicLayout";
import { UserLayout } from "./layouts/UserLayout";
import { AdminLayout } from "./layouts/AdminLayout";
import { ProtectedRoute, PublicRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./contexts/AuthContext";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import { BrowseSessions } from "./pages/BrowseSessions";
import { SessionDetails } from "./pages/SessionDetails";
import { Dashboard } from "./pages/Dashboard";
import { CreateSession } from "./pages/CreateSession";
import { MySessions } from "./pages/MySessions";
import { Notifications } from "./pages/Notifications";
import { Profile } from "./pages/Profile";
import { Venues } from "./pages/Venues";
import { PlayerProfile } from "./pages/PlayerProfile";
import { Onboarding } from "./pages/Onboarding";
import { NotFound } from "./pages/NotFound";
import { AdminDashboard } from "./features/admin/AdminDashboard";
import { UserManagement } from "./features/admin/UserManagement";
import { VenueManagement } from "./features/admin/VenueManagement";
import { SessionMonitoring } from "./features/admin/SessionMonitoring";
import { ReportManagement } from "./features/admin/ReportManagement";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPassword />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            }
          />
          <Route path="/browse" element={<BrowseSessions />} />
          <Route path="/venues" element={<Venues />} />
          <Route path="/sessions/:id" element={<SessionDetails />} />
          <Route path="/players/:id" element={<PlayerProfile />} />
        </Route>

        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <Onboarding />
            </ProtectedRoute>
          }
        />

        <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/create-session" element={<CreateSession />} />
          <Route path="/edit-session/:id" element={<CreateSession />} />
          <Route path="/my-sessions" element={<MySessions />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/venues" element={<VenueManagement />} />
          <Route path="/admin/sessions" element={<SessionMonitoring />} />
          <Route path="/admin/reports" element={<ReportManagement />} />
        </Route>

        <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;