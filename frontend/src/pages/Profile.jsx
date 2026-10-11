import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../hooks/useAuth";
import { userService } from "../services/userService";
import { LoadingSpinner } from "../components/LoadingSpinner";

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

export function Profile() {
  const { user, updateProfile, updatePassword } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      display_name: user?.display_name || "",
      general_location: user?.general_location || "",
      skill_level: user?.skill_level || "",
      bio: user?.bio || "",
      preferred_playing_times: user?.preferred_playing_times || [],
    },
  });

  const passwordForm = useForm();
  const password = watch("password", passwordForm);

  const onProfileSubmit = async (data) => {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await updateProfile(data);
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const onPasswordSubmit = async (data) => {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await updatePassword(data.current_password, data.new_password);
      setSuccess("Password changed successfully!");
      passwordForm.reset();
    } catch (err) {
      setError(err.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "800px" }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 fw-bold mb-0">Profile Settings</h1>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white border-0">
          <ul className="nav nav-tabs card-header-tabs" id="profileTabs" role="tablist">
            <li className="nav-item" role="presentation">
              <button
                className={`nav-link ${activeTab === "profile" ? "active" : ""}`}
                onClick={() => setActiveTab("profile")}
                role="tab"
              >
                <i className="bi bi-person me-1"></i>Profile
              </button>
            </li>
            <li className="nav-item" role="presentation">
              <button
                className={`nav-link ${activeTab === "password" ? "active" : ""}`}
                onClick={() => setActiveTab("password")}
                role="tab"
              >
                <i className="bi bi-lock me-1"></i>Password
              </button>
            </li>
          </ul>
        </div>
        <div className="card-body">
          {error && (
            <div className="alert alert-danger alert-dismissible fade show mb-3" role="alert">
              {error}
              <button type="button" className="btn-close" onClick={() => setError("")}></button>
            </div>
          )}
          {success && (
            <div className="alert alert-success alert-dismissible fade show mb-3" role="alert">
              {success}
              <button type="button" className="btn-close" onClick={() => setSuccess("")}></button>
            </div>
          )}

          {activeTab === "profile" && (
            <form onSubmit={handleSubmit(onProfileSubmit)} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="display_name" className="form-label">Display Name <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    className={`form-control ${errors.display_name ? "is-invalid" : ""}`}
                    id="display_name"
                    {...register("display_name", {
                      required: "Display name is required",
                      minLength: { value: 2, message: "Name must be at least 2 characters" },
                      maxLength: { value: 100, message: "Name must be less than 100 characters" },
                    })}
                  />
                  {errors.display_name && <div className="invalid-feedback">{errors.display_name.message}</div>}
                </div>

                <div className="col-md-6">
                  <label htmlFor="general_location" className="form-label">Location</label>
                  <input
                    type="text"
                    className={`form-control ${errors.general_location ? "is-invalid" : ""}`}
                    id="general_location"
                    placeholder="City, Area"
                    {...register("general_location", {
                      maxLength: { value: 100, message: "Location must be less than 100 characters" },
                    })}
                  />
                  {errors.general_location && <div className="invalid-feedback">{errors.general_location.message}</div>}
                </div>

                <div className="col-md-6">
                  <label htmlFor="skill_level" className="form-label">Skill Level</label>
                  <select
                    className={`form-select ${errors.skill_level ? "is-invalid" : ""}`}
                    id="skill_level"
                    {...register("skill_level")}
                  >
                    <option value="">Not specified</option>
                    {SKILL_LEVELS.map((level) => (
                      <option key={level.value} value={level.value}>{level.label}</option>
                    ))}
                  </select>
                  {errors.skill_level && <div className="invalid-feedback">{errors.skill_level.message}</div>}
                </div>

                <div className="col-12">
                  <label htmlFor="bio" className="form-label">Bio</label>
                  <textarea
                    className={`form-control ${errors.bio ? "is-invalid" : ""}`}
                    id="bio"
                    rows={4}
                    placeholder="Tell others about yourself..."
                    {...register("bio", {
                      maxLength: { value: 500, message: "Bio must be less than 500 characters" },
                    })}
                  />
                  {errors.bio && <div className="invalid-feedback">{errors.bio.message}</div>}
                </div>

                <div className="col-12">
                  <label className="form-label">Preferred Playing Times</label>
                  <div className="d-flex flex-wrap gap-2">
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => (
                      <label key={day} className="btn btn-outline-primary btn-sm">
                        <input
                          type="checkbox"
                          value={day}
                          className="btn-check"
                          {...register("preferred_playing_times")}
                        />
                        {day}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="col-12">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === "password" && (
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} noValidate>
              <div className="mb-3">
                <label htmlFor="current_password" className="form-label">Current Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="current_password"
                  {...passwordForm.register("current_password", { required: "Current password is required" })}
                />
              </div>
              <div className="mb-3">
                <label htmlFor="new_password" className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="new_password"
                  {...passwordForm.register("new_password", {
                    required: "New password is required",
                    minLength: { value: 8, message: "Password must be at least 8 characters" },
                    pattern: {
                      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                      message: "Must contain uppercase, lowercase, and number",
                    },
                  })}
                />
              </div>
              <div className="mb-3">
                <label htmlFor="confirm_password" className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="confirm_password"
                  {...passwordForm.register("confirm_password", {
                    required: "Please confirm your password",
                    validate: (value) => value === password || "Passwords do not match",
                  })}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Changing..." : "Change Password"}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0">
          <h5 className="mb-0">Account Information</h5>
        </div>
        <div className="card-body">
          <dl className="row mb-0">
            <dt className="col-sm-3 text-muted">Email</dt>
            <dd className="col-sm-9">{user?.email}</dd>
            <dt className="col-sm-3 text-muted">Role</dt>
            <dd className="col-sm-9">
              <span className="badge bg-primary">{user?.role}</span>
            </dd>
            <dt className="col-sm-3 text-muted">Member Since</dt>
            <dd className="col-sm-9">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : "N/A"}</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}