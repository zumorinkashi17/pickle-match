import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../contexts/AuthContext";
import { authService } from "../services/authService";
import { API_ORIGIN } from "../services/api";
import { PHILIPPINE_REGIONS } from "../data/philippineCities";
import Swal from "sweetalert2";

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

const labelStyle = {
  display: "block",
  fontWeight: 500,
  color: "#0f172a",
  marginBottom: "0.5rem",
  fontSize: "0.875rem",
};

const fieldBase = {
  width: "100%",
  padding: "0.75rem 1rem",
  fontSize: "1rem",
  border: "1.5px solid #e2e8f0",
  borderRadius: "0.75rem",
  background: "#fff",
  color: "#0f172a",
  outline: "none",
  transition: "all 0.2s ease",
  boxSizing: "border-box",
};

const errorTextStyle = {
  color: "#ef4444",
  fontSize: "0.8rem",
  marginTop: "0.375rem",
  marginBottom: 0,
};

function CityPicker({ value, onChange, error }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const query = search.trim().toLowerCase();
  const filteredRegions = PHILIPPINE_REGIONS.map((r) => ({
    ...r,
    cities: r.cities.filter((c) => c.toLowerCase().includes(query)),
  })).filter((r) => r.cities.length > 0);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((open) => !open)}
        style={{
          ...fieldBase,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          cursor: "pointer",
          borderColor: errorsBorder(error),
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span style={{ color: value ? "#0f172a" : "#94a3b8" }}>
          {value || "Select your city"}
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {error && <p style={errorTextStyle}>{error}</p>}

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 0.375rem)",
            left: 0,
            right: 0,
            zIndex: 30,
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "0.75rem",
            boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "0.625rem", borderBottom: "1px solid #f1f5f9" }}>
            <input
              autoFocus
              type="text"
              placeholder="Search city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...fieldBase, padding: "0.5rem 0.75rem", fontSize: "0.875rem" }}
            />
          </div>
          <div style={{ maxHeight: "15rem", overflowY: "auto" }}>
            {filteredRegions.map((r) => (
              <div key={r.region}>
                <div style={{ padding: "0.5rem 1rem", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#94a3b8", background: "#f8fafc" }}>
                  {r.region}
                </div>
                {r.cities.map((c) => (
                  <button
                    type="button"
                    key={`${r.region}-${c}`}
                    onClick={() => {
                      onChange(c);
                      setOpen(false);
                      setSearch("");
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "0.625rem 1rem",
                      fontSize: "0.9rem",
                      color: c === value ? "#166534" : "#0f172a",
                      fontWeight: c === value ? 600 : 400,
                      background: c === value ? "#f7fee7" : "#fff",
                      border: "none",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#f1f5f9"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = c === value ? "#f7fee7" : "#fff"; }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            ))}
            {filteredRegions.length === 0 && (
              <div style={{ padding: "0.875rem 1rem", color: "#94a3b8", fontSize: "0.875rem" }}>
                No cities found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function errorsBorder(error) {
  return error ? "#ef4444" : "#e2e8f0";
}

export function Onboarding() {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarHover, setAvatarHover] = useState(false);
  const fileInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      display_name: user?.display_name || "",
      skill_level: user?.skill_level || "",
      general_location: user?.general_location || "",
    },
  });

  const city = watch("general_location");

  const existingImage = user?.profile_image
    ? user.profile_image.startsWith("http")
      ? user.profile_image
      : `${API_ORIGIN}${user.profile_image}`
    : null;
  const avatarSrc = avatarPreview || existingImage;

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({ icon: "error", title: "Invalid file", text: "Please choose an image file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      Swal.fire({ icon: "error", title: "Image too large", text: "Maximum size is 5MB." });
      return;
    }

    setAvatarFile(file);
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      if (avatarFile) {
        await authService.uploadAvatar(avatarFile);
      }
      await updateProfile({
        display_name: data.display_name,
        skill_level: data.skill_level,
        general_location: data.general_location,
      });
      await Swal.fire({
        icon: "success",
        title: "Profile Complete!",
        text: "Your profile has been set up successfully.",
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        position: "center",
        toast: true,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Failed to update profile. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#f8fafc" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.5rem", borderBottom: "1px solid #e2e8f0", background: "#fff" }}>
        <Link to="/" style={{ textDecoration: "none" }}>
          <span style={{ fontWeight: 700, fontSize: "1.25rem", color: "#0f172a" }}>PickleMatch</span>
        </Link>
        <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Profile Setup
        </span>
      </header>

      <div style={{ flex: 1, display: "flex", flexWrap: "wrap" }}>
        <aside
          style={{
            position: "relative",
            overflow: "hidden",
            flex: "1 1 340px",
            background: "linear-gradient(160deg, #f7fee7 0%, #ecfccb 45%, #d9f99d 100%)",
            padding: "3rem 2.5rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "1.25rem",
          }}
        >
          <img
            src="/logo.png"
            alt=""
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              opacity: 0.1,
              padding: "2.5rem",
              pointerEvents: "none",
            }}
          />
          <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <h1 style={{ fontSize: "2rem", fontWeight: 700, color: "#0f172a", margin: 0, lineHeight: 1.2 }}>
              Set up your player profile
            </h1>
            <p style={{ fontSize: "1rem", color: "#3f6212", margin: 0, maxWidth: "38ch" }}>
              Let others get to know you and match you with the right games around the Philippines.
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: "1rem 0 0", display: "flex", flexDirection: "column", gap: "0.875rem" }}>
              {[
                "Add a profile photo so players recognize you",
                "Share your full name",
                "Set your skill level",
                "Pick the city where you play",
              ].map((item) => (
                <li key={item} style={{ display: "flex", alignItems: "center", gap: "0.625rem", color: "#365314", fontSize: "0.95rem" }}>
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "1.5rem", height: "1.5rem", borderRadius: "50%", background: "#84cc16", flexShrink: 0 }}>
                    <svg width="0.9rem" height="0.9rem" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <main style={{ flex: "1 1 420px", display: "flex", justifyContent: "center", padding: "3rem 1.5rem" }}>
          <div style={{ width: "100%", maxWidth: "460px" }}>
            <div style={{ marginBottom: "2rem" }}>
              <h2 style={{ fontWeight: 700, fontSize: "1.5rem", color: "#0f172a", margin: "0 0 0.375rem" }}>
                Complete Your Profile
              </h2>
              <p style={{ color: "#64748b", margin: 0, fontSize: "0.95rem" }}>
                This information is shown to other players.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              {/* Profile image */}
              <div style={{ marginBottom: "1.75rem", textAlign: "center" }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onMouseEnter={() => setAvatarHover(true)}
                  onMouseLeave={() => setAvatarHover(false)}
                  onFocus={() => setAvatarHover(true)}
                  onBlur={() => setAvatarHover(false)}
                  style={{ position: "relative", width: "120px", height: "120px", margin: "0 auto", padding: 0, borderRadius: "50%", border: "3px solid #fff", background: "#e2e8f0", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", cursor: "pointer", overflow: "hidden", display: "block" }}
                  aria-label="Upload profile photo"
                >
                  {avatarSrc ? (
                    <img src={avatarSrc} alt="Profile preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", color: "#94a3b8" }}>
                      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                  )}
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "rgba(15, 23, 42, 0.45)",
                      color: "#ffffff",
                      opacity: avatarHover ? 1 : 0,
                      transition: "opacity 0.2s ease",
                      pointerEvents: "none",
                    }}
                  >
                    <svg width="2rem" height="2rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
                <p style={{ fontSize: "0.8rem", color: "#64748b", margin: "0.75rem 0 0" }}>
                  {avatarSrc ? "Click to change your photo" : "Click to upload a photo (max 5MB)"}
                </p>
              </div>

              {/* Full name */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label htmlFor="display_name" style={labelStyle}>
                  Full Name <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  type="text"
                  id="display_name"
                  placeholder="Juan Dela Cruz"
                  style={{ ...fieldBase, borderColor: errorsBorder(errors.display_name) }}
                  onFocus={(e) => { e.target.style.borderColor = "#84cc16"; }}
                  onBlur={(e) => { e.target.style.borderColor = errorsBorder(errors.display_name); }}
                  {...register("display_name", {
                    required: "Full name is required",
                    minLength: { value: 2, message: "Name must be at least 2 characters" },
                    maxLength: { value: 100, message: "Name must be less than 100 characters" },
                  })}
                />
                {errors.display_name && <p style={errorTextStyle}>{errors.display_name.message}</p>}
              </div>

              {/* Skill level */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label htmlFor="skill_level" style={labelStyle}>
                  Skill Level <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <select
                  id="skill_level"
                  style={{ ...fieldBase, borderColor: errorsBorder(errors.skill_level), cursor: "pointer" }}
                  onFocus={(e) => { e.target.style.borderColor = "#84cc16"; }}
                  onBlur={(e) => { e.target.style.borderColor = errorsBorder(errors.skill_level); }}
                  {...register("skill_level", { required: "Please select your skill level" })}
                >
                  <option value="">Select your skill level</option>
                  {SKILL_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>{level.label}</option>
                  ))}
                </select>
                {errors.skill_level && <p style={errorTextStyle}>{errors.skill_level.message}</p>}
              </div>

              {/* City */}
              <div style={{ marginBottom: "1.75rem" }}>
                <label style={labelStyle}>
                  City <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <CityPicker
                  value={city}
                  error={errors.general_location?.message}
                  onChange={(value) => setValue("general_location", value, { shouldValidate: true, shouldDirty: true })}
                />
                <input type="hidden" {...register("general_location", { required: "Please select your city" })} />
                <p style={{ fontSize: "0.75rem", color: "#64748b", margin: "0.5rem 0 0" }}>
                  This helps others find games near you
                </p>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "1rem 1.5rem",
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: "#0f172a",
                  backgroundColor: "#84cc16",
                  border: "none",
                  borderRadius: "0.75rem",
                  cursor: loading ? "not-allowed" : "pointer",
                  transition: "all 0.2s ease",
                  opacity: loading ? 0.7 : 1,
                }}
                onMouseEnter={(e) => { if (!loading) e.target.style.backgroundColor = "#65a30d"; }}
                onMouseLeave={(e) => { if (!loading) e.target.style.backgroundColor = "#84cc16"; }}
              >
                {loading ? (
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                    <span style={{ width: "1.25rem", height: "1.25rem", border: "2px solid transparent", borderTopColor: "#0f172a", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
                    <span style={{ display: "inline-block" }}>Saving...</span>
                  </span>
                ) : (
                  "Complete Setup"
                )}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
