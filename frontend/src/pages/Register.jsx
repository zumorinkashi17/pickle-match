import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../hooks/useAuth";
import { authService } from "../services/authService";

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

function PasswordRequirements({ password }) {
  const requirements = useMemo(() => {
    if (!password) return [
      { label: 'At least 8 characters', met: false },
      { label: 'One uppercase letter (A-Z)', met: false },
      { label: 'One lowercase letter (a-z)', met: false },
      { label: 'One number (0-9)', met: false },
      { label: 'One special character (!@#$%^&*)', met: false },
    ];

    return [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'One uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
      { label: 'One lowercase letter (a-z)', met: /[a-z]/.test(password) },
      { label: 'One number (0-9)', met: /[0-9]/.test(password) },
      { label: 'One special character (!@#$%^&*)', met: /[^A-Za-z0-9]/.test(password) },
    ];
  }, [password]);

  if (!password) return null;

  return (
    <div style={{ marginTop: '0.75rem' }}>
      <p style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Password requirements</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
        {requirements.map((req, index) => (
          <div key={index} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.75rem',
            color: req.met ? '#84cc16' : '#94a3b8',
            transition: 'all 0.2s ease',
          }}>
            <div style={{
              width: '1rem',
              height: '1rem',
              borderRadius: '0.25rem',
              border: `1.5px solid ${req.met ? '#84cc16' : '#cbd5e1'}`,
              backgroundColor: req.met ? '#84cc16' : 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.2s ease',
            }}>
              {req.met && (
                <svg width="0.75rem" height="0.75rem" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
            <span style={{ fontWeight: req.met ? 500 : 400 }}>{req.label}</span>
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

  const getStrengthConfig = () => {
    if (strength < 30) return { label: "Weak", color: "#ef4444", bgColor: "#ef4444" };
    if (strength < 60) return { label: "Fair", color: "#f59e0b", bgColor: "#f59e0b" };
    if (strength < 85) return { label: "Good", color: "#06b6d4", bgColor: "#06b6d4" };
    return { label: "Strong", color: "#84cc16", bgColor: "#84cc16" };
  };

  const config = getStrengthConfig();

  return (
    <div style={{ marginTop: '0.5rem' }}>
      <div style={{
        display: 'flex',
        gap: '0.25rem',
        marginBottom: '0.25rem',
        height: '6px',
      }} role="progressbar" aria-valuenow={strength} aria-valuemin={0} aria-valuemax={100}>
        <div style={{
          flex: 1,
          borderRadius: '3px 0 0 3px',
          backgroundColor: strength > 0 ? config.bgColor : '#e2e8f0',
          transition: 'all 0.3s ease',
        }} />
        <div style={{
          flex: 1,
          backgroundColor: strength > 30 ? config.bgColor : '#e2e8f0',
          transition: 'all 0.3s ease',
        }} />
        <div style={{
          flex: 1,
          backgroundColor: strength > 60 ? config.bgColor : '#e2e8f0',
          transition: 'all 0.3s ease',
        }} />
        <div style={{
          flex: 1,
          borderRadius: '0 3px 3px 0',
          backgroundColor: strength > 85 ? config.bgColor : '#e2e8f0',
          transition: 'all 0.3s ease',
        }} />
      </div>
      <span style={{ fontSize: '0.7rem', color: config.color, fontWeight: 500 }}>Password strength: {config.label}</span>
    </div>
  );
}

export function Register() {
  const { register: registerUser } = useAuth();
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
  const [countdown, setCountdown] = useState(900); // 15 minutes in seconds
  const [countdownActive, setCountdownActive] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const password = watch("password");

  // Countdown timer effect
  useEffect(() => {
    if (!countdownActive) return;
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setCountdownActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [countdownActive]);

  // Auto-resend when 30 seconds remaining
  useEffect(() => {
    if (countdown === 30 && countdownActive) {
      handleResendCode();
    }
  }, [countdown, countdownActive]);

  const startCountdown = () => {
    setCountdown(900);
    setCountdownActive(true);
  };

  const resetCountdown = () => {
    setCountdown(900);
    setCountdownActive(false);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const onSubmit = async (data) => {
    setError("");
    setLoading(true);
    try {
      const result = await registerUser(data);
      if (result.requires_verification) {
        setVerificationEmail(data.email);
        setShowVerification(true);
        startCountdown();
      } else {
        navigate("/dashboard", { replace: true });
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
      navigate("/dashboard", { replace: true });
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
    } catch (err) {
      setVerificationError(err.message || "Failed to resend code");
    } finally {
      setResendLoading(false);
    }
resetCountdown();
      startCountdown();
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
              {countdownActive && (
                <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#84cc16" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    color: countdown <= 60 ? '#ef4444' : '#84cc16',
                    fontFamily: 'monospace',
                    fontVariantNumeric: 'tabular-nums',
                  }}>
                    {formatTime(countdown)}
                  </span>
                  {countdown <= 30 && (
                    <span style={{ fontSize: '0.75rem', color: '#f59e0b' }}>Auto-resending...</span>
                  )}
                </div>
              )}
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
              <PasswordStrengthMeter password={password} />
              <PasswordRequirements password={password} />
              {errors.password && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.375rem', marginBottom: 0 }}>{errors.password.message}</p>}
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

            {/* Skill Level */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="skill_level" style={{ display: 'block', fontWeight: 500, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                Skill Level <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: '0.8rem' }}>(Optional)</span>
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="skill_level"
                  style={{
                    width: '100%',
                    padding: '0.625rem 3rem 0.625rem 1rem',
                    fontSize: '1rem',
                    border: `1.5px solid ${errors.skill_level ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '0.75rem',
                    background: '#fff',
                    color: '#0f172a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                    appearance: 'none',
                    cursor: 'pointer',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#84cc16'}
                  onBlur={(e) => e.target.style.borderColor = errors.skill_level ? '#ef4444' : '#e2e8f0'}
                  {...register("skill_level")}
                >
                  <option value="">Select your level</option>
                  {SKILL_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>{level.label}</option>
                  ))}
                </select>
                <span style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 17l10 5 10-5" />
                    <path d="M2 12l10 5 10-5" />
                  </svg>
                </span>
              </div>
              {errors.skill_level && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.375rem', marginBottom: 0 }}>{errors.skill_level.message}</p>}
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