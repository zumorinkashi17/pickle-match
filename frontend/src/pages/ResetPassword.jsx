import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { apiRequest } from "../services/api";
import Swal from "sweetalert2";

export function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validToken, setValidToken] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const password = watch("password");

  useEffect(() => {
    if (!token) {
      setError("Invalid or missing reset token");
      setValidToken(false);
    } else {
      setValidToken(true);
    }
  }, [token]);

  const onSubmit = async (data) => {
    if (!token) return;
    setError("");
    setLoading(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password: data.password }),
      });
      await Swal.fire({
        icon: "success",
        title: "Password Reset!",
        text: "Your password has been reset successfully.",
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false,
        position: "center",
        toast: true,
        customClass: {
          popup: "swal-small",
        },
      });
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

const passwordRequirements = [
  { label: "At least 8 characters", test: (p) => p && p.length >= 8 },
  { label: "One uppercase letter", test: (p) => p && /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p) => p && /[a-z]/.test(p) },
  { label: "One number", test: (p) => p && /\d/.test(p) },
  { label: "One special character", test: (p) => p && /[^A-Za-z0-9]/.test(p) },
];

  if (!validToken) {
    return (
      <div style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc',
        padding: '2rem 1rem',
      }}>
        <div style={{
          width: '100%',
          maxWidth: '420px',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '1.5rem',
            boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
            padding: '2.5rem',
            border: '1px solid #e2e8f0',
            textAlign: 'center',
          }}>
            <Link to="/" style={{ textDecoration: 'none', marginBottom: '1rem', display: 'block' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.75rem', color: '#0f172a', margin: 0 }}>PickleMatch</h2>
            </Link>
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              padding: '1rem',
              borderRadius: '0.75rem',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
            }}>
              {error || "Invalid or missing reset token"}
            </div>
            <Link to="/forgot-password" style={{
              display: 'inline-block',
              padding: '0.75rem 1.5rem',
              fontSize: '1rem',
              fontWeight: 600,
              color: '#fff',
              backgroundColor: '#84cc16',
              border: 'none',
              borderRadius: '0.75rem',
              textDecoration: 'none',
              transition: 'background-color 0.2s ease',
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#65a30d'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#84cc16'}>
              Request New Link
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f8fafc',
      padding: '2rem 1rem',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
      }}>
        <div style={{
          background: '#fff',
          borderRadius: '1.5rem',
          boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
          padding: '2.5rem',
          border: '1px solid #e2e8f0',
        }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <Link to="/" style={{ textDecoration: 'none', marginBottom: '1rem', display: 'block' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.75rem', color: '#0f172a', margin: 0 }}>PickleMatch</h2>
            </Link>
            <p style={{ color: '#64748b', margin: 0, fontSize: '1rem' }}>Create a new password for your account</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              padding: '0.875rem 1rem',
              borderRadius: '0.75rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.875rem',
            }} role="alert">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
              <button type="button" style={{
                background: 'none',
                border: 'none',
                padding: 0,
                marginLeft: 'auto',
                cursor: 'pointer',
                color: '#dc2626',
                fontSize: '1.25rem',
                lineHeight: 1,
              }} onClick={() => setError("")} aria-label="Close">×</button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* Password */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="password" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>New Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '0.625rem 3rem 0.625rem 3rem',
                    fontSize: '1rem',
                    border: `1.5px solid ${errors.password ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '0.75rem',
                    background: '#fff',
                    color: '#0f172a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#84cc16'}
                  onBlur={(e) => e.target.style.borderColor = errors.password ? '#ef4444' : '#e2e8f0'}
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 8,
                      message: "Password must be at least 8 characters",
                    },
                    pattern: {
                      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/,
                      message: "Password must contain uppercase, lowercase, number, and special character",
                    },
                  })}
                />
                <span style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    padding: '0.25rem',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '0.25rem',
                    transition: 'color 0.2s ease',
                  }}
                  onClick={() => setShowPassword(!showPassword)}
                  onMouseEnter={(e) => e.target.style.color = '#0f172a'}
                  onMouseLeave={(e) => e.target.style.color = '#94a3b8'}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.375rem', marginBottom: 0 }}>{errors.password.message}</p>}

              {/* Password Requirements */}
              <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: '#f8fafc', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155', margin: '0 0 0.375rem 0' }}>Password must contain:</p>
                <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.75rem' }}>
                  {passwordRequirements.map((req, i) => (
                    <li key={i} style={{ 
                      color: req.test(password) ? '#166534' : '#94a3b8',
                      listStyle: 'none',
                      position: 'relative',
                      paddingLeft: '1rem',
                      marginBottom: '0.125rem'
                    }}>
                      <span style={{
                        position: 'absolute',
                        left: 0,
                        color: req.test(password) ? '#166534' : '#94a3b8'
                      }}>
                        {req.test(password) ? '✓' : '○'}
                      </span>
                      {req.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Confirm Password */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="confirm_password" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Confirm New Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirm_password"
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '0.625rem 3rem 0.625rem 3rem',
                    fontSize: '1rem',
                    border: `1.5px solid ${errors.confirm_password ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '0.75rem',
                    background: '#fff',
                    color: '#0f172a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#84cc16'}
                  onBlur={(e) => e.target.style.borderColor = errors.confirm_password ? '#ef4444' : '#e2e8f0'}
                  {...register("confirm_password", {
                    required: "Confirm password is required",
                    validate: value => value === password || "Passwords do not match",
                  })}
                />
                <span style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    padding: '0.25rem',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '0.25rem',
                    transition: 'color 0.2s ease',
                  }}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  onMouseEnter={(e) => e.target.style.color = '#0f172a'}
                  onMouseLeave={(e) => e.target.style.color = '#94a3b8'}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.confirm_password && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.375rem', marginBottom: 0 }}>{errors.confirm_password.message}</p>}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '1rem 1.5rem',
                fontSize: '1rem',
                fontWeight: 600,
                color: '#0f172a',
                backgroundColor: '#84cc16',
                border: 'none',
                borderRadius: '0.75rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: loading ? 0.7 : 1,
              }}
              onMouseEnter={(e) => { if (!loading) e.target.style.backgroundColor = '#65a30d'; }}
              onMouseLeave={(e) => { if (!loading) e.target.style.backgroundColor = '#84cc16'; }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <span style={{
                    width: '1.25rem',
                    height: '1.25rem',
                    border: '2px solid transparent',
                    borderTopColor: '#0f172a',
                    borderRadius: '50%',
                    animation: 'spin 0.6s linear infinite',
                  }} />
                  <span style={{ display: 'inline-block' }}>Resetting...</span>
                </span>
              ) : (
                "Reset Password"
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>
              Remember your password?{' '}
              <Link to="/login" style={{ fontWeight: 600, color: '#84cc16', textDecoration: 'none' }} onMouseEnter={(e) => e.target.style.color = '#65a30d'} onMouseLeave={(e) => e.target.style.color = '#84cc16'}>
                Back to Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}