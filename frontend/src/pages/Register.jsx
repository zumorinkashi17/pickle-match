import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../contexts/AuthContext";
import { authService } from "../services/authService";
import Swal from "sweetalert2";

const passwordRequirements = [
  { label: "At least 8 characters", test: (p) => p && p.length >= 8 },
  { label: "One uppercase letter", test: (p) => p && /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p) => p && /[a-z]/.test(p) },
  { label: "One number", test: (p) => p && /\d/.test(p) },
  { label: "One special character", test: (p) => p && /[^A-Za-z0-9]/.test(p) },
];

export function Register() {
  const { register: registerUser, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [resendLoading, setResendLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const password = watch("password");

  const onSubmit = async (data) => {
    setError("");
    setLoading(true);
    try {
      const result = await registerUser(data);
      if (result.requires_verification) {
        setVerificationEmail(data.email);
        setShowVerification(true);
      } else {
        logout();
        navigate("/login", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (verificationCode.length !== 6) {
      setVerificationError("Please enter the 6-digit code");
      return;
    }
    setVerificationError("");
    setVerificationLoading(true);
    try {
      await authService.verify(verificationEmail, verificationCode);
      logout();
      setShowVerification(false);
      await Swal.fire({
        icon: "success",
        title: "Verified!",
        text: "Email verified successfully. Please log in.",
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
      setVerificationError(err.message || "Invalid code. Please try again.");
    } finally {
      setVerificationLoading(false);
    }
  };

const handleResendCode = async () => {
    setResendLoading(true);
    try {
      await authService.resendCode(verificationEmail);
      setVerificationError("");
    } catch (err) {
      setVerificationError(err.message || "Failed to resend code");
    } finally {
      setResendLoading(false);
    }
  };
    // If showing verification modal, render it instead of the form
    if (showVerification) {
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
              <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <h2 style={{ fontWeight: 700, fontSize: '1.75rem', color: '#0f172a', margin: 0 }}>PickleMatch</h2>
              </Link>
              <h3 style={{ fontWeight: 600, fontSize: '1.5rem', color: '#0f172a', margin: '1rem 0 0.5rem' }}>Verify your email</h3>
              <p style={{ color: '#64748b', margin: 0, fontSize: '1rem' }}>
                We sent a 6-digit code to <strong>{verificationEmail}</strong>
              </p>
              <p style={{ color: '#f59e0b', margin: '0.75rem 0 0', fontSize: '0.875rem' }}>
                Didn&apos;t receive it? Check your spam folder.
              </p>
            </div>

            {/* Error Alert */}
            {verificationError && (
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
                <span>{verificationError}</span>
                <button type="button" style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  marginLeft: 'auto',
                  cursor: 'pointer',
                  color: '#dc2626',
                  fontSize: '1.25rem',
                  lineHeight: 1,
                }} onClick={() => setVerificationError("")} aria-label="Close">×</button>
              </div>
            )}

            {/* Verification Code Input - 6 Boxes */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Verification Code</label>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                {Array.from({ length: 6 }, (_, i) => (
                  <input
                    key={i}
                    type="text"
                    value={verificationCode[i] || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      if (value.length <= 1) {
                        const newCode = verificationCode.split('');
                        newCode[i] = value;
                        // Auto-focus next input
                        if (value && i < 5) {
                          const nextInput = document.querySelector(`input[data-otp-index="${i + 1}"]`);
                          nextInput?.focus();
                        }
                        // Handle backspace
                        if (!value && i > 0) {
                          const prevInput = document.querySelector(`input[data-otp-index="${i - 1}"]`);
                          prevInput?.focus();
                        }
                        setVerificationCode(newCode.join(''));
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !verificationCode[i] && i > 0) {
                        const prevInput = document.querySelector(`input[data-otp-index="${i - 1}"]`);
                        prevInput?.focus();
                      }
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                      if (pasted.length === 6) {
                        setVerificationCode(pasted);
                        const lastInput = document.querySelector(`input[data-otp-index="5"]`);
                        lastInput?.focus();
                      }
                    }}
                    maxLength={1}
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    data-otp-index={i}
                    style={{
                      width: '3.5rem',
                      height: '3.5rem',
                      fontSize: '1.5rem',
                      fontWeight: 600,
                      textAlign: 'center',
                      border: `2px solid ${verificationError ? '#ef4444' : verificationCode[i] ? '#84cc16' : '#e2e8f0'}`,
                      borderRadius: '0.75rem',
                      background: '#fff',
                      color: '#0f172a',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#84cc16';
                      e.target.select();
                    }}
                    onBlur={(e) => e.target.style.borderColor = verificationError ? '#ef4444' : (verificationCode[i] ? '#84cc16' : '#e2e8f0')}
                  />
                ))}
              </div>
              {/* Hidden input for form submission/accessibility */}
              <input
                type="hidden"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
              />
            </div>

            {/* Verify Button */}
            <button
              onClick={handleVerify}
              disabled={verificationLoading || verificationCode.length !== 6}
              style={{
                width: '100%',
                padding: '1rem 1.5rem',
                fontSize: '1rem',
                fontWeight: 600,
                color: '#0f172a',
                backgroundColor: verificationCode.length === 6 ? '#84cc16' : '#cbd5e1',
                border: 'none',
                borderRadius: '0.75rem',
                cursor: verificationLoading || verificationCode.length !== 6 ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: verificationLoading ? 0.7 : 1,
              }}
              onMouseEnter={(e) => { if (!verificationLoading && verificationCode.length === 6) e.target.style.backgroundColor = '#65a30d'; }}
              onMouseLeave={(e) => { if (!verificationLoading && verificationCode.length === 6) e.target.style.backgroundColor = '#84cc16'; }}
            >
              {verificationLoading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <span style={{
                    width: '1.25rem',
                    height: '1.25rem',
                    border: '2px solid transparent',
                    borderTopColor: '#0f172a',
                    borderRadius: '50%',
                    animation: 'spin 0.6s linear infinite',
                  }} />
                  <span style={{ display: 'inline-block' }}>Verifying...</span>
                </span>
              ) : (
                "Verify"
              )}
            </button>

            {/* Resend Code */}
            <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
              <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>
                Didn't receive the code?{' '}
                <button
                  onClick={handleResendCode}
                  disabled={resendLoading}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#84cc16',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: resendLoading ? 'not-allowed' : 'pointer',
                    padding: 0,
                  }}
                  onMouseEnter={(e) => { if (!resendLoading) e.target.style.color = '#65a30d'; }}
                  onMouseLeave={(e) => { if (!resendLoading) e.target.style.color = '#84cc16'; }}
                >
                  {resendLoading ? 'Sending...' : 'Resend code'}
                </button>
              </p>
            </div>

            {/* Back to Register */}
            <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
              <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>
                <button
                  onClick={() => {
                    setShowVerification(false);
                    setVerificationCode("");
                    setVerificationError("");
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#84cc16',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  onMouseEnter={(e) => e.target.style.color = '#65a30d'}
                  onMouseLeave={(e) => e.target.style.color = '#84cc16'}
                >
                  Back to registration
                </button>
              </p>
            </div>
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
            <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.75rem', color: '#0f172a', margin: 0 }}>PickleMatch</h2>
            </Link>
            <p style={{ color: '#64748b', margin: 0, fontSize: '1rem' }}>Create your account to start finding games</p>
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
                  placeholder="picklematch@gmail.com"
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
                  onFocus={(e) => e.target.style.borderColor = '#84cc16'}
                  onBlur={(e) => e.target.style.borderColor = errors.email ? '#ef4444' : '#e2e8f0'}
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
                  {...register("password", {
                    required: "Password is required",
                    minLength: { value: 8, message: "Password must be at least 8 characters" },
                    pattern: {
                      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/,
                      message: "Must contain uppercase, lowercase, number, and special character",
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
              <label htmlFor="confirm_password" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  id="confirm_password"
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '0.625rem 1rem 0.625rem 3rem',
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
                    required: "Please confirm your password",
                    validate: (value) => value === password || "Passwords do not match",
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
                  <span style={{ display: 'inline-block' }}>Creating account...</span>
                </span>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ fontWeight: 600, color: '#84cc16', textDecoration: 'none' }} onMouseEnter={(e) => e.target.style.color = '#65a30d'} onMouseLeave={(e) => e.target.style.color = '#84cc16'}>
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}