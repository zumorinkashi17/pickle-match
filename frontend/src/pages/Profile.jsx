import { useState, useMemo, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../contexts/AuthContext";
import { API_ORIGIN } from "../services/api";
import { userService } from "../services/userService";
import { RatingStars } from "../components/RatingStars";
import { PHILIPPINE_REGIONS } from "../data/philippineCities";

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

function FieldError({ message }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-red-600">{message}</p>;
}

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
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`input flex items-center justify-between gap-2 text-left ${
          error ? "border-red-400" : ""
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={value ? "" : "text-[var(--color-text-subtle)]"}>
          {value || "Select your city"}
        </span>
        <i
          className="bi bi-chevron-down text-[var(--color-text-subtle)]"
          aria-hidden="true"
        ></i>
      </button>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-lg)]">
          <div className="border-b border-[var(--color-border)] p-2.5">
            <input
              autoFocus
              type="text"
              placeholder="Search city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input px-3 py-2 text-sm"
            />
          </div>
          <div className="max-h-60 overflow-y-auto" role="listbox">
            {filteredRegions.map((r) => (
              <div key={r.region}>
                <div className="bg-[var(--color-bg-muted)] px-4 py-2 text-[0.7rem] font-bold uppercase tracking-wide text-[var(--color-text-subtle)]">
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
                    className={`block w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-[var(--color-bg-muted)] ${
                      c === value
                        ? "bg-[var(--color-lime-bg)] font-semibold text-[var(--color-lime-hover)]"
                        : "text-[var(--color-text)]"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            ))}
            {filteredRegions.length === 0 && (
              <div className="px-4 py-3.5 text-sm text-[var(--color-text-subtle)]">
                No cities found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Feedback({ type, text, onDismiss }) {
  if (!text) return null;
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`mb-5 flex items-start gap-2 rounded-[var(--radius-md)] border px-4 py-3 text-sm font-medium ${
        type === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-[var(--color-lime)] bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)]"
      }`}
    >
      <i
        className={`bi ${type === "error" ? "bi-exclamation-circle" : "bi-check-circle"} mt-0.5`}
        aria-hidden="true"
      ></i>
      <span className="flex-1">{text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="transition-opacity hover:opacity-70"
      >
        <i className="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </div>
  );
}

function PasswordRequirements({ password }) {
  const requirements = useMemo(() => {
    if (!password) {
      return [
        { label: "At least 8 characters", met: false },
        { label: "One uppercase letter (A-Z)", met: false },
        { label: "One lowercase letter (a-z)", met: false },
        { label: "One number (0-9)", met: false },
        { label: "One special character (!@#$%^&*)", met: false },
      ];
    }

    return [
      { label: "At least 8 characters", met: password.length >= 8 },
      { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
      { label: "One lowercase letter (a-z)", met: /[a-z]/.test(password) },
      { label: "One number (0-9)", met: /[0-9]/.test(password) },
      { label: "One special character (!@#$%^&*)", met: /[^A-Za-z0-9]/.test(password) },
    ];
  }, [password]);

  if (!password) return null;

  return (
    <div className="mt-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-subtle)]">
        Password requirements
      </p>
      <div className="flex flex-col gap-1.5">
        {requirements.map((req) => (
          <div
            key={req.label}
            className={`flex items-center gap-2 text-xs ${
              req.met ? "text-[var(--color-lime-hover)]" : "text-[var(--color-text-subtle)]"
            }`}
          >
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border ${
                req.met
                  ? "border-[var(--color-lime)] bg-[var(--color-lime)]"
                  : "border-[var(--color-border-strong)]"
              }`}
              aria-hidden="true"
            >
              {req.met && <i className="bi bi-check text-[10px] text-[var(--color-dark-blue)]"></i>}
            </span>
            <span className={req.met ? "font-medium" : ""}>{req.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PasswordStrengthMeter({ password }) {
  const strength = useMemo(() => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score += 25;
    if (/[A-Z]/.test(password)) score += 25;
    if (/[a-z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 20;
    if (/[^A-Za-z0-9]/.test(password)) score += 15;
    return Math.min(score, 100);
  }, [password]);

  if (!password) return null;

  const config =
    strength < 30
      ? { label: "Weak", color: "#ef4444" }
      : strength < 60
        ? { label: "Fair", color: "#f59e0b" }
        : strength < 85
          ? { label: "Good", color: "#06b6d4" }
          : { label: "Strong", color: "#84cc16" };

  const thresholds = [0, 30, 60, 85];

  return (
    <div className="mt-2">
      <div
        className="mb-1 flex h-1.5 gap-1"
        role="progressbar"
        aria-valuenow={strength}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {thresholds.map((threshold) => (
          <div
            key={threshold}
            className="flex-1 rounded-full transition-all duration-300"
            style={{
              backgroundColor: strength > threshold ? config.color : "var(--color-bg-muted)",
            }}
          />
        ))}
      </div>
      <span className="text-xs font-medium" style={{ color: config.color }}>
        Password strength: {config.label}
      </span>
    </div>
  );
}

const TABS = [
  { key: "profile", label: "Profile", icon: "bi-person" },
  { key: "reviews", label: "Reviews", icon: "bi-star" },
  { key: "password", label: "Password", icon: "bi-lock" },
];

function apiImage(path) {
  if (!path) return null;
  return /^https?:\/\//i.test(path) ? path : `${API_ORIGIN}${path}`;
}

function ReviewModal({ review, onClose }) {
  const image = apiImage(review?.reviewer?.profile_image);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Review from ${review?.reviewer?.display_name || "Player"}`}
        className="card w-full max-w-md p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {image ? (
              <img src={image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-muted)] text-[var(--color-text-subtle)]"
                aria-hidden="true"
              >
                <i className="bi bi-person-fill"></i>
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--color-text)]">
                {review?.reviewer?.display_name || "Player"}
              </p>
              <RatingStars rating={review?.rating} size={15} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 text-[var(--color-text-subtle)] transition-colors hover:text-[var(--color-text)]"
            aria-label="Close"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        {review?.comment ? (
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-muted)]">
            {review.comment}
          </p>
        ) : (
          <p className="mt-4 text-sm italic text-[var(--color-text-subtle)]">
            No written review was provided.
          </p>
        )}

        {review?.created_at && (
          <p className="mt-4 text-xs text-[var(--color-text-subtle)]">
            {new Date(review.created_at).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        )}
      </div>
    </div>
  );
}

function PasswordField({ id, label, registration, error, show, onToggle, autoComplete, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          className={`input pr-11 ${error ? "border-red-400" : ""}`}
          {...registration}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          tabIndex={-1}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-subtle)] transition-colors hover:text-[var(--color-text)]"
        >
          <i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true"></i>
        </button>
      </div>
      {children}
      <FieldError message={error} />
    </div>
  );
}

export function Profile() {
  const { user, updateProfile, updatePassword, updateAvatar } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [reviews, setReviews] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [selectedReview, setSelectedReview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [avatarHover, setAvatarHover] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const avatarInputRef = useRef(null);

  const togglePassword = (key) =>
    setShowPassword((prev) => ({ ...prev, [key]: !prev[key] }));

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      display_name: user?.display_name || "",
      general_location: user?.general_location || "",
      skill_level: user?.skill_level || "",
      bio: user?.bio || "",
    },
  });

  const location = watch("general_location");

  const passwordForm = useForm();
  const password = passwordForm.watch("new_password");

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    const loadReviews = async () => {
      setReviewsLoading(true);
      try {
        const response = await userService.getProfile(user.id);
        if (!cancelled) {
          setReviews(response.data);
          setReviewsError("");
        }
      } catch (err) {
        if (!cancelled) setReviewsError(err.message || "Failed to load reviews");
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    };
    loadReviews();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!selectedReview) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedReview(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedReview]);

  const avatarSrc = user?.profile_image
    ? user.profile_image.startsWith("http")
      ? user.profile_image
      : `${API_ORIGIN}${user.profile_image}`
    : null;

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { year: "numeric", month: "long" })
    : "—";

  const skillLabel =
    SKILL_LEVELS.find((level) => level.value === user?.skill_level)?.label || null;

  const completionFields = [
    user?.display_name,
    user?.skill_level,
    user?.general_location,
    user?.bio,
    user?.profile_image,
  ];
  const completionPct = Math.round(
    (completionFields.filter(Boolean).length / completionFields.length) * 100
  );

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      setSuccess("");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5MB.");
      setSuccess("");
      return;
    }

    setError("");
    setSuccess("");
    setAvatarUploading(true);
    try {
      await updateAvatar(file);
      setSuccess("Profile photo updated!");
    } catch (err) {
      setError(err.message || "Failed to upload image");
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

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
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Manage your public player profile and account security.
        </p>
      </header>

      <Feedback type="error" text={error} onDismiss={() => setError("")} />
      <Feedback type="success" text={success} onDismiss={() => setSuccess("")} />

      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        {/* Identity summary */}
        <aside>
          <div className="card p-6">
            <div className="flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                onMouseEnter={() => setAvatarHover(true)}
                onMouseLeave={() => setAvatarHover(false)}
                onFocus={() => setAvatarHover(true)}
                onBlur={() => setAvatarHover(false)}
                disabled={avatarUploading}
                className="group relative h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--color-border)] bg-[var(--color-bg-muted)] shadow-[var(--shadow-sm)]"
                aria-label="Upload profile photo"
              >
                {avatarSrc ? (
                  <img src={avatarSrc} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-[var(--color-text-subtle)]">
                    <i className="bi bi-person-fill text-4xl" aria-hidden="true"></i>
                  </span>
                )}
                <span
                  className={`absolute inset-0 flex items-center justify-center bg-black/45 text-white transition-opacity ${
                    avatarHover || avatarUploading ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {avatarUploading ? (
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <i className="bi bi-camera text-xl" aria-hidden="true"></i>
                  )}
                </span>
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />

              <h2 className="mt-4 text-lg font-semibold text-[var(--color-text)]">
                {user?.display_name}
              </h2>
              <p className="w-full truncate text-sm text-[var(--color-text-muted)]">{user?.email}</p>

              {(skillLabel || user?.general_location) && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {skillLabel && (
                    <span className="tag">
                      <i className="bi bi-trophy" aria-hidden="true"></i>
                      {skillLabel}
                    </span>
                  )}
                  {user?.general_location && (
                    <span className="tag">
                      <i className="bi bi-geo-alt" aria-hidden="true"></i>
                      {user.general_location}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-[var(--color-border)] pt-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
                  Profile completeness
                </span>
                <span className="font-semibold text-[var(--color-text)]">{completionPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
                <div
                  className="h-full rounded-full bg-[var(--color-lime)] transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            <dl className="mt-5 space-y-3 border-t border-[var(--color-border)] pt-5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--color-text-muted)]">Member since</dt>
                <dd className="font-medium text-[var(--color-text)]">{memberSince}</dd>
              </div>
            </dl>
          </div>
        </aside>

        {/* Settings panel */}
        <div className="card overflow-hidden">
          <div
            role="tablist"
            aria-label="Profile settings"
            className="flex gap-1 border-b border-[var(--color-border)] px-3 sm:px-4"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-4 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-[var(--color-lime)] text-[var(--color-text)]"
                      : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  <i className={`bi ${tab.icon}`} aria-hidden="true"></i>
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6">
            {activeTab === "profile" ? (
              <form onSubmit={handleSubmit(onProfileSubmit)} noValidate>
                <div className="mb-5">
                  <h3 className="text-base font-semibold text-[var(--color-text)]">Public profile</h3>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    This information is shown to other players.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="display_name" className="label">
                      Display Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="display_name"
                      className={errors.display_name ? "input border-red-400" : "input"}
                      {...register("display_name", {
                        required: "Display name is required",
                        minLength: { value: 2, message: "Name must be at least 2 characters" },
                        maxLength: { value: 100, message: "Name must be less than 100 characters" },
                      })}
                    />
                    <FieldError message={errors.display_name?.message} />
                  </div>

                  <div>
                    <label htmlFor="general_location" className="label">
                      Location
                    </label>
                    <CityPicker
                      value={location}
                      error={errors.general_location}
                      onChange={(value) =>
                        setValue("general_location", value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                    />
                    <input
                      type="hidden"
                      {...register("general_location", {
                        maxLength: {
                          value: 100,
                          message: "Location must be less than 100 characters",
                        },
                      })}
                    />
                    <FieldError message={errors.general_location?.message} />
                  </div>

                  <div>
                    <label htmlFor="skill_level" className="label">
                      Skill Level
                    </label>
                    <select
                      id="skill_level"
                      className={errors.skill_level ? "input border-red-400" : "input"}
                      {...register("skill_level")}
                    >
                      <option value="">Not specified</option>
                      {SKILL_LEVELS.map((level) => (
                        <option key={level.value} value={level.value}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors.skill_level?.message} />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="bio" className="label">
                      Bio
                    </label>
                    <textarea
                      id="bio"
                      rows={4}
                      placeholder="Tell others about yourself..."
                      className={errors.bio ? "input border-red-400" : "input"}
                      {...register("bio", {
                        maxLength: { value: 500, message: "Bio must be less than 500 characters" },
                      })}
                    />
                    <FieldError message={errors.bio?.message} />
                  </div>
                </div>

                <div className="mt-6 flex justify-end border-t border-[var(--color-border)] pt-5">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            ) : activeTab === "password" ? (
              <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} noValidate>
                <div className="mb-5">
                  <h3 className="text-base font-semibold text-[var(--color-text)]">Change password</h3>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    Use a strong password you do not reuse elsewhere.
                  </p>
                </div>

                <div className="grid gap-4">
                  <PasswordField
                    id="current_password"
                    label="Current Password"
                    autoComplete="current-password"
                    show={showPassword.current}
                    onToggle={() => togglePassword("current")}
                    registration={passwordForm.register("current_password", {
                      required: "Current password is required",
                    })}
                    error={passwordForm.formState.errors.current_password?.message}
                  />

                  <PasswordField
                    id="new_password"
                    label="New Password"
                    autoComplete="new-password"
                    show={showPassword.new}
                    onToggle={() => togglePassword("new")}
                    registration={passwordForm.register("new_password", {
                      required: "New password is required",
                      minLength: { value: 8, message: "Password must be at least 8 characters" },
                      pattern: {
                        value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/,
                        message: "Must contain uppercase, lowercase, number, and special character",
                      },
                    })}
                    error={passwordForm.formState.errors.new_password?.message}
                  >
                    <PasswordStrengthMeter password={password} />
                    <PasswordRequirements password={password} />
                  </PasswordField>

                  <PasswordField
                    id="confirm_password"
                    label="Confirm New Password"
                    autoComplete="new-password"
                    show={showPassword.confirm}
                    onToggle={() => togglePassword("confirm")}
                    registration={passwordForm.register("confirm_password", {
                      required: "Please confirm your password",
                      validate: (value) => value === password || "Passwords do not match",
                    })}
                    error={passwordForm.formState.errors.confirm_password?.message}
                  />
                </div>

                <div className="mt-6 flex justify-end border-t border-[var(--color-border)] pt-5">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? "Changing..." : "Change Password"}
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <div className="mb-5">
                  <h3 className="text-base font-semibold text-[var(--color-text)]">Your reviews</h3>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    Ratings and feedback other players have left you after sessions.
                  </p>
                </div>

                {reviewsLoading ? (
                  <p className="text-sm text-[var(--color-text-muted)]">Loading reviews...</p>
                ) : reviewsError ? (
                  <p role="alert" className="text-sm text-red-600">
                    {reviewsError}
                  </p>
                ) : reviews?.total_reviews > 0 ? (
                  <>
                    <div className="mb-5 flex items-center gap-5 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] p-5">
                      <div className="text-center">
                        <p className="text-4xl font-bold leading-none text-[var(--color-text)]">
                          {parseFloat(reviews.average_rating).toFixed(1)}
                        </p>
                        <div className="mt-2">
                          <RatingStars rating={reviews.average_rating} size={16} />
                        </div>
                      </div>
                      <div className="text-sm text-[var(--color-text-muted)]">
                        Based on {reviews.total_reviews} review
                        {reviews.total_reviews !== 1 ? "s" : ""}
                      </div>
                    </div>

                    <ul className="divide-y divide-[var(--color-border)]">
                      {reviews.recent_reviews?.map((review) => {
                        const image = apiImage(review.reviewer?.profile_image);
                        return (
                          <li key={review.id} className="py-4">
                            <div className="flex items-center gap-3">
                              {image ? (
                                <img
                                  src={image}
                                  alt=""
                                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                                />
                              ) : (
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-muted)] text-[var(--color-text-subtle)]"
                                  aria-hidden="true"
                                >
                                  <i className="bi bi-person-fill"></i>
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedReview(review)}
                                  className="block max-w-full truncate text-left text-sm font-medium text-[var(--color-text)] transition-colors hover:text-[var(--color-lime-hover)]"
                                >
                                  {review.reviewer?.display_name || "Player"}
                                </button>
                                <RatingStars rating={review.rating} size={13} />
                              </div>
                              {review.created_at && (
                                <span className="shrink-0 text-xs text-[var(--color-text-subtle)]">
                                  {new Date(review.created_at).toLocaleDateString(undefined, {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="py-2 text-sm text-[var(--color-text-muted)]">
                    You have no reviews yet. Reviews appear after you complete sessions with other
                    players.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedReview && (
        <ReviewModal review={selectedReview} onClose={() => setSelectedReview(null)} />
      )}
    </div>
  );
}
