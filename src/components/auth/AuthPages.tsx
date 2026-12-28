import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  forgotPasswordSchema,
  getAuthErrorMessage,
  loginSchema,
  registerSchema,
} from '../../lib/validation';

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const AuthErrorBanner: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="alert"
    className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 leading-relaxed"
  >
    <p>{message}</p>
  </div>
);

const AuthShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const { navigate, storeSettings } = useStore();
  return (
    <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-7 sm:p-9 shadow-sm">
        <div className="mb-7">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="font-display text-lg font-bold text-zinc-950 tracking-tight mb-4 block"
          >
            {storeSettings.storeName}
          </button>
          <h1 className="font-display text-2xl font-bold text-zinc-950 tracking-tight">{title}</h1>
          <p className="text-sm text-zinc-500 mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { loginWithEmail, loginWithGoogle, redirectAfterAuth, navigate } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please enter a valid email and password.');
      return;
    }
    setLoading(true);
    try {
      const role = await loginWithEmail(parsed.data.email, parsed.data.password, remember);
      redirectAfterAuth(role);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const role = await loginWithGoogle(remember);
      redirectAfterAuth(role);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Customers return to shopping; staff open their assigned workspace.">
      <div className="space-y-5">
        {error && <AuthErrorBanner message={error} />}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-zinc-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => navigate({ page: 'forgot-password' })}
                className="text-xs font-medium text-[#0F4C3A] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 accent-[#0F4C3A] rounded border-zinc-300"
            />
            Remember me on this device
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-zinc-200" />
          <span className="px-3 text-xs text-zinc-400">or</span>
          <div className="flex-grow border-t border-zinc-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-medium text-zinc-900 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-60"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <p className="text-center text-xs text-zinc-600 pt-2">
          New to SomMarket?{' '}
          <button
            type="button"
            onClick={() => navigate({ page: 'register' })}
            className="font-semibold text-[#0F4C3A] hover:underline"
          >
            Create an account
          </button>
        </p>
      </div>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { registerWithEmail, loginWithGoogle, redirectAfterAuth, navigate } = useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your registration details.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail(
        parsed.data.fullName,
        parsed.data.email,
        parsed.data.password,
        parsed.data.phone
      );
      redirectAfterAuth('customer');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const role = await loginWithGoogle(true);
      redirectAfterAuth(role);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Your cart and wishlist are automatically preserved.">
      <div className="space-y-5">
        {error && <AuthErrorBanner message={error} />}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Amina Hassan"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Phone Number
            </label>
            <input
              id="reg-phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+252 61 234 5678"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-zinc-200" />
          <span className="px-3 text-xs text-zinc-400">or</span>
          <div className="flex-grow border-t border-zinc-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-medium text-zinc-900 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-60"
        >
          <GoogleIcon />
          Sign up with Google
        </button>

        <p className="text-center text-xs text-zinc-600 pt-2">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="font-semibold text-[#0F4C3A] hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset, navigate } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setSent(true);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Forgot password" subtitle="Enter your email address and we will send a secure reset link.">
      {sent ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-700" />
            <p>
              If an account matches <strong>{email.trim()}</strong>, a password reset link has been sent to your inbox.
            </p>
          </div>
          <button type="button" onClick={() => navigate({ page: 'reset-password' })} className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg">
            Enter Reset Code
          </button>
          <button type="button" onClick={() => navigate({ page: 'login' })} className="w-full py-2.5 text-sm font-medium border border-zinc-300 text-zinc-800 rounded-lg">
            Back to Sign In
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <AuthErrorBanner message={error} />}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-zinc-700 mb-1.5">Email Address</label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <button type="submit" disabled={loading} className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg disabled:opacity-60">
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <button type="button" onClick={() => navigate({ page: 'login' })} className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-950">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC<{ initialCode?: string }> = ({ initialCode }) => {
  const { completePasswordReset, navigate } = useStore();
  const [oobCode, setOobCode] = useState(initialCode || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!oobCode.trim()) return setError('Paste the reset code from your email link.');
    if (newPassword.length < 6) return setError('Password must be at least 6 characters.');
    if (newPassword !== confirmPassword) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await completePasswordReset(oobCode, newPassword);
      setDone(true);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset password" subtitle="Set a new password for your SomMarket account.">
      {done ? (
        <div className="space-y-5 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#0F4C3A] mx-auto" />
          <p className="text-sm text-zinc-700">Your password has been updated successfully.</p>
          <button type="button" onClick={() => navigate({ page: 'login' })} className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg">
            Sign In Now
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <AuthErrorBanner message={error} />}
          <div>
            <label htmlFor="reset-code" className="block text-xs font-medium text-zinc-700 mb-1.5">Reset Code</label>
            <input
              id="reset-code"
              type="text"
              required
              value={oobCode}
              onChange={(e) => setOobCode(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div>
            <label htmlFor="reset-password" className="block text-xs font-medium text-zinc-700 mb-1.5">New Password</label>
            <div className="relative">
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reset-confirm" className="block text-xs font-medium text-zinc-700 mb-1.5">Confirm New Password</label>
            <input
              id="reset-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <button type="submit" disabled={loading} className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg disabled:opacity-60">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
};
