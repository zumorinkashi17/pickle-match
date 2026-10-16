import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { apiRequest } from "../services/api";

export function ForgotPassword() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setSuccess("If the email exists, a password reset link has been sent");
    } catch (err) {
      setError(err.message || "Failed to send reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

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
            <p style={{ color: '#64748b', margin: 0, fontSize: '1rem' }}>Enter your email to receive a password reset link</p>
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

          {/* Success Alert */}
          {success && (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #86efac',
              color: '#166534',
              padding: '0.875rem 1rem',
              borderRadius: '0.75rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.875rem',
            }} role="alert">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>{success}</span>
              <button type="button" style={{
                background: 'none',
                border: 'none',
                padding: 0,
                marginLeft: 'auto',
                cursor: 'pointer',
                color: '#166534',
                fontSize: '1.25rem',
                lineHeight: 1,
              }} onClick={() => setSuccess("")} aria-label="Close">×</button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* Email */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="email" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Email</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  id="email"
                  placeholder="picklematch@gmail.com"
                  onFocus={(e) => e.target.style.borderColor = '#84cc16'}
                  onBlur={(e) => e.target.style.borderColor = errors.email ? '#ef4444' : '#e2e8f0'}
                  style={{
                    width: '100%',
                    padding: '0.625rem 1rem 0.625rem 3rem',
                    fontSize: '1rem',
                    border: `1.5px solid ${errors.email ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '0.75rem',
                    background: '#fff',
                    color: '#0f172a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                  }}
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: "Invalid email address",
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
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
              </div>
              {errors.email && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.375rem', marginBottom: 0 }}>{errors.email.message}</p>}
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
                color: '#fff',
                backgroundColor: '#0f172a',
                border: 'none',
                borderRadius: '0.75rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: loading ? 0.7 : 1,
              }}
              onMouseEnter={(e) => { if (!loading) e.target.style.backgroundColor = '#334155'; }}
              onMouseLeave={(e) => { if (!loading) e.target.style.backgroundColor = '#0f172a'; }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <span style={{
                    width: '1.25rem',
                    height: '1.25rem',
                    border: '2px solid transparent',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin 0.6s linear infinite',
                  }} />
                  <span style={{ display: 'inline-block' }}>Sending...</span>
                </span>
              ) : (
                "Send Reset Link"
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