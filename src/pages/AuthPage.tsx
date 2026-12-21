import React, { useState } from 'react';
import { Eye, EyeOff, Leaf, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { UserProfile } from '../types';
import { api, PROJECT_TITLE } from '../services/api';

interface AuthPageProps {
  onAuthenticated: (user: UserProfile) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [heroBroken, setHeroBroken] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Register fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot / Reset fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCodeSent, setResetCodeSent] = useState<string | null>(null);
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setResetCodeSent(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await api.login({
        identifier,
        password: loginPassword,
        remember_me: rememberMe,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Password and Confirm Password must match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register({
        full_name: fullName,
        email,
        username,
        password: regPassword,
        confirm_password: confirmPassword,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await api.forgotPassword(forgotEmail);
      setNotice(res.message);
      if (res.local_reset_code) {
        setResetCodeSent(res.local_reset_code);
        setResetCodeInput(res.local_reset_code);
      } else {
        setResetCodeSent('REQUESTED');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not initiate password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await api.resetPassword({
        email: forgotEmail,
        reset_code: resetCodeInput,
        new_password: newPassword,
      });
      setNotice(res.message);
      setResetCodeSent(null);
      setNewPassword('');
      setIdentifier(forgotEmail);
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F9F6] dark:bg-[#091410] flex flex-col lg:flex-row">
      {/* Left editorial environmental-tech visual panel */}
      <div className="lg:w-[48%] xl:w-[50%] bg-[#0C291C] text-white relative overflow-hidden flex flex-col justify-between p-8 lg:p-12">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#16A34A] flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-medium tracking-wide text-[#A7D7B8]">
              Environmental Computer Vision Platform
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl xl:text-[34px] font-bold leading-tight tracking-tight text-white max-w-xl">
            {PROJECT_TITLE}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#C4E1CF] max-w-lg leading-relaxed">
            Object-level waste detection, mixed-waste segregation, decomposition analytics, and
            actionable recycling guidance backed by persistent SQLite reporting.
          </p>
        </div>

        {/* Hero visual frame */}
        <div className="relative z-10 my-8 rounded-2xl overflow-hidden border border-white/15 bg-[#123625]">
          {!heroBroken ? (
            <img
              src="/src/assets/images/auth_hero_recycling_1797858306402.jpg"
              alt="Sunlit modern environmental sorting studio with glass, aluminum, cardboard, and organic materials"
              referrerPolicy="no-referrer"
              onError={() => setHeroBroken(true)}
              className="w-full h-56 sm:h-72 lg:h-80 object-cover"
            />
          ) : (
            <div className="w-full h-56 sm:h-72 flex flex-col items-center justify-center bg-gradient-to-br from-[#143C29] to-[#0B2418] p-6 text-center">
              <Leaf className="w-10 h-10 text-[#22C55E] mb-3" />
              <p className="font-display text-lg font-semibold text-white">
                Multi-Object Mixed Waste Segregation
              </p>
              <p className="text-xs text-[#9CC7AD] mt-1 max-w-sm">
                Detect plastic, paper, cardboard, glass, metal, organic, e-waste, and textiles independently.
              </p>
            </div>
          )}
        </div>

        {/* Clean unboxed capability summary */}
        <div className="relative z-10 grid grid-cols-3 gap-4 pt-4 border-t border-white/15 text-xs">
          <div>
            <p className="font-mono-tabular text-lg font-semibold text-white">9</p>
            <p className="text-[#A5CCB3] mt-0.5">Waste Categories</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-semibold text-white">Multi-Box</p>
            <p className="text-[#A5CCB3] mt-0.5">Mixed Segregation</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-semibold text-white">PDF / CSV</p>
            <p className="text-[#A5CCB3] mt-0.5">Verified Reports</p>
          </div>
        </div>
      </div>

      {/* Right authentication form workspace */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md bg-white dark:bg-[#102019] border border-[#DCE7E0] dark:border-[#1E352A] rounded-2xl p-6 sm:p-8 shadow-sm">
          {/* Segmented mode toggle for Login / Sign Up */}
          {mode !== 'forgot' ? (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EEF5F0] dark:bg-[#152A20] mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#1D3A2C] text-[#0F2419] dark:text-white shadow-sm'
                    : 'text-[#486454] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#1D3A2C] text-[#0F2419] dark:text-white shadow-sm'
                    : 'text-[#486454] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] dark:text-[#4ADE80] hover:underline mb-5"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Sign In
            </button>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-200 text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0F2419] dark:text-white">
                  Welcome back
                </h2>
                <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
                  Sign in with your registered email or username to access your waste analytics.
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1.5"
                >
                  Email or Username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or username"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#527060] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#395445] dark:text-[#B4CCB9] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#B7CBC0] text-[#15803D] focus:ring-[#16A34A]"
                />
                <span>Remember me on this device</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? 'Signing in...' : 'Login'}</span>
              </button>
            </form>
          )}

          {/* SIGN UP FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0F2419] dark:text-white">
                  Create your account
                </h2>
                <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
                  Register to save waste detection records, view analytics, and export reports.
                </p>
              </div>

              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.edu"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-username"
                    className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                  >
                    Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="aarav_cse"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? 'Creating account...' : 'Register'}</span>
              </button>
            </form>
          )}

          {/* FORGOT / RESET PASSWORD FORM */}
          {mode === 'forgot' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0F2419] dark:text-white">
                  Reset your password
                </h2>
                <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
                  Enter your account email to generate a one-time reset code.
                </p>
              </div>

              {!resetCodeSent ? (
                <form onSubmit={handleRequestReset} className="space-y-4">
                  <div>
                    <label
                      htmlFor="forgot-email"
                      className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1.5"
                    >
                      Registered Email
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="you@domain.edu"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Generate Reset Code</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="space-y-4">
                  {resetCodeSent !== 'REQUESTED' && (
                    <div className="p-3 rounded-lg bg-[#EEF5F0] dark:bg-[#152A20] border border-[#CDE0D3] dark:border-[#234132] text-xs text-[#1B3A2A] dark:text-[#C5E0D0]">
                      Local verification code:{' '}
                      <strong className="font-mono-tabular text-sm">{resetCodeSent}</strong>
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="reset-code"
                      className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                    >
                      Reset Code
                    </label>
                    <input
                      id="reset-code"
                      type="text"
                      required
                      value={resetCodeInput}
                      onChange={(e) => setResetCodeInput(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reset-new-password"
                      className="block text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] mb-1"
                    >
                      New Password
                    </label>
                    <input
                      id="reset-new-password"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-[#0F2419] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Update Password</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
