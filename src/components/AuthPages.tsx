import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Shield,
  GraduationCap,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import {
  CICS_PROGRAMS,
  YEAR_LEVELS,
  type SerializedUser,
} from '../models/ReTraceModels';
import { api, setAuthToken } from '../services/api';
import { FlamingHorseLogo } from './FlamingHorseLogo';
import { ThemeToggleButton } from './ThemeContext';

interface LoginPageProps {
  onSuccess: (user: SerializedUser) => void;
  onBackHome: () => void;
  onGoRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onSuccess,
  onBackHome,
  onGoRegister,
}) => {
  const [loginType, setLoginType] = useState<'normal_user' | 'administrator'>('normal_user');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Admin first-run inline setup state (only active when ADMIN_PASSCODE is unset and no admin hash saved)
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => {
        setAdminNeedsSetup(res.needsSetup);
      })
      .catch(() => {
        // ignore
      });
  }, []);

  const switchMode = (mode: 'normal_user' | 'administrator') => {
    setLoginType(mode);
    setIdentifier('');
    setPassword('');
    setSetupEmail('');
    setSetupPassword('');
    setSetupConfirm('');
    setError('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login({
        loginType,
        identifier,
        password,
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.claimAdmin({
        email: setupEmail,
        password: setupPassword,
        confirmPassword: setupConfirm,
      });
      setAuthToken(res.token);
      setAdminNeedsSetup(false);
      onSuccess(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoStudent = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.demoStudentLogin();
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen retrace-gradient flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FFB347]/15 blur-3xl"
      />

      <div className="relative max-w-md w-full mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-white/90 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <ThemeToggleButton variant="hero" />
        </div>

        <div className="bg-white dark:bg-[#171516] rounded-2xl shadow-xl border border-white/20 dark:border-neutral-800 p-7 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <FlamingHorseLogo size="lg" showText layout="vertical" variant="dark" featured />
            <h1 className="font-display text-lg font-bold text-[#231F20] dark:text-neutral-100">
              {loginType === 'administrator'
                ? 'CICS Administrator Sign In'
                : 'Welcome back to ReTrace'}
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {loginType === 'administrator'
                ? 'Restricted to pre-authorized CICS Lost & Found officers.'
                : 'Sign in with your student account to report or track items.'}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-3.5 py-3 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loginType === 'administrator' && adminNeedsSetup ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div className="rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                  <KeyRound className="w-4 h-4" />
                  Initial Administrator Activation
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Enter your pre-authorized CICS administrator email and set a strong password.
                  This setup locks permanently once completed.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                  Pre-Authorized Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="Enter pre-authorized administrator email"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                  Create Admin Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                  Confirm Admin Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  placeholder="Type password again"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl retrace-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                {loading ? 'Activating Admin...' : 'Save Password & Enter Admin Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                  {loginType === 'administrator'
                    ? 'Administrator Email'
                    : 'Your SR Code or University Email'}
                </label>
                <input
                  type={loginType === 'administrator' ? 'email' : 'text'}
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    loginType === 'administrator'
                      ? 'Enter administrator email'
                      : 'e.g., 23-04182 or name@g.batstate-u.edu.ph'
                  }
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl retrace-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                {loading
                  ? 'Signing In...'
                  : loginType === 'administrator'
                    ? 'Sign In as Administrator'
                    : 'Sign In'}
              </button>
            </form>
          )}

          {loginType === 'normal_user' ? (
            <div className="space-y-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                disabled={loading}
                onClick={handleDemoStudent}
                className="glass-tint-subtle w-full flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                One-Click Demo Student Login (Simulated)
              </button>

              <p className="text-center text-xs text-neutral-600 dark:text-neutral-300">
                Don&apos;t have an account yet?{' '}
                <button
                  type="button"
                  onClick={onGoRegister}
                  className="font-semibold text-[#B91C23] dark:text-[#F87171] hover:text-[#69191C] dark:hover:text-[#FCA5A5]"
                >
                  Create Student Account
                </button>
              </p>

              <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-center">
                <button
                  type="button"
                  onClick={() => switchMode('administrator')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-400 dark:text-neutral-500 hover:text-[#69191C] dark:hover:text-[#FCA5A5] transition-colors"
                >
                  <Shield className="w-3 h-3" />
                  CICS Officer Portal
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 text-center space-y-2">
              <button
                type="button"
                onClick={() => switchMode('normal_user')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C23] dark:text-[#F87171] hover:text-[#69191C] dark:hover:text-[#FCA5A5]"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Back to Student Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface RegisterPageProps {
  onSuccess: (user: SerializedUser) => void;
  onBackHome: () => void;
  onGoLogin: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onSuccess,
  onBackHome,
  onGoLogin,
}) => {
  const [fullName, setFullName] = useState('');
  const [srCode, setSrCode] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState<string>(CICS_PROGRAMS[0]);
  const [yearLevel, setYearLevel] = useState<string>(YEAR_LEVELS[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmationMsg, setConfirmationMsg] = useState('');
  const [registeredPayload, setRegisteredPayload] = useState<{
    token: string;
    user: SerializedUser;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!/^\d{2}-\d{5}$/.test(srCode.trim())) {
      setError('SR Code should look like XX-XXXXX (example: 24-01945).');
      return;
    }
    if (password.length < 8) {
      setError('Please choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Your two passwords do not match. Please check and try again.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register({
        fullName,
        srCode,
        email,
        program,
        yearLevel,
        password,
        confirmPassword,
      });
      setAuthToken(res.token);
      setRegisteredPayload({ token: res.token, user: res.user });
      setConfirmationMsg(res.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen retrace-gradient flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-white/90 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <ThemeToggleButton variant="hero" />
        </div>

        <div className="bg-white dark:bg-[#171516] rounded-2xl shadow-xl border border-white/20 dark:border-neutral-800 p-7 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <FlamingHorseLogo size="md" showText layout="vertical" variant="dark" />
            <h1 className="font-display text-xl font-bold text-[#231F20] dark:text-neutral-100">
              Create Your Student Account
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Takes less than a minute. Only CICS students &amp; normal users register here.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-3.5 py-3 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {confirmationMsg && registeredPayload ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 p-4 text-sm text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Account Ready!</p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1">
                    {confirmationMsg}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSuccess(registeredPayload.user)}
                className="w-full py-3 rounded-xl retrace-gradient text-white text-sm font-semibold hover:opacity-95"
              >
                Go to My Dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    Full Name <span className="text-[#ED1C24]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Maria Clara Santos"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    SR Code <span className="text-[#ED1C24]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={srCode}
                    onChange={(e) => setSrCode(e.target.value)}
                    placeholder="e.g., 24-01945"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm font-mono-code focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    University Email <span className="text-[#ED1C24]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@g.batstate-u.edu.ph"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    Program <span className="text-[#ED1C24]">*</span>
                  </label>
                  <select
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2.5 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 focus:outline-none focus:border-[#B91C23]"
                  >
                    {CICS_PROGRAMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    Year Level <span className="text-[#ED1C24]">*</span>
                  </label>
                  <select
                    value={yearLevel}
                    onChange={(e) => setYearLevel(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2.5 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 focus:outline-none focus:border-[#B91C23]"
                  >
                    {YEAR_LEVELS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    Password <span className="text-[#ED1C24]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 pl-3.5 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100 mb-1">
                    Confirm Password <span className="text-[#ED1C24]">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Type password again"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl retrace-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                {loading ? 'Creating Account...' : 'Create My Account'}
              </button>
            </form>
          )}

          <p className="text-center text-xs text-neutral-600 dark:text-neutral-300 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onGoLogin}
              className="font-semibold text-[#B91C23] dark:text-[#F87171] hover:text-[#69191C] dark:hover:text-[#FCA5A5]"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
