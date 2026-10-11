import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../hooks/useAuth";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from = location.state?.from?.pathname || "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setError("");
    setLoading(true);
    try {
      await login(data.email, data.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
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
            <p style={{ color: '#64748b', margin: 0, fontSize: '1rem' }}>Welcome back! Please login to your account.</p>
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
            {/* Email */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="email" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Email</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  id="email"
                  placeholder="you@example.com"
                  style={{
                    width: '100%',
                    padding: '0.625rem 1rem 0.625rem 3rem',
                    fontSize: '1rem',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '0.75rem',
                    background: '#fff',
                    color: '#0f172a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                  }}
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

            {/* Password */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="password" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Password</label>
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
                  {...register("password", { required: "Password is required" })}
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
            </div>

            {/* Remember me & Forgot password */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', color: '#334155' }}>
                <input type="checkbox" name="remember" style={{ width: '1.125rem', height: '1.125rem', accentColor: '#84cc16', border: '1.5px solid #cbd5e1', borderRadius: '0.25rem' }} />
                <span>Remember me</span>
              </label>
              <Link to="/forgot-password" style={{ fontSize: '0.875rem', fontWeight: 500, color: '#84cc16', textDecoration: 'none' }} onMouseEnter={(e) => e.target.style.color = '#65a30d'} onMouseLeave={(e) => e.target.style.color = '#84cc16'}>
                Forgot password?
              </Link>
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
                transform: loading ? 'none' : 'translateY(0)',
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
                  <span style={{ display: 'inline-block' }}>Logging in...</span>
                  
                </span>
              ) : (
                "Login"
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>
              Don't have an account?{' '}
              <Link to="/register" style={{ fontWeight: 600, color: '#84cc16', textDecoration: 'none' }} onMouseEnter={(e) => e.target.style.color = '#65a30d'} onMouseLeave={(e) => e.target.style.color = '#84cc16'}>
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}