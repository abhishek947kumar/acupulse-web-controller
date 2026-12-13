import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AuthScreen: React.FC = () => {
  const {
    authLoginMode,
    setAuthLoginMode,
    navigate,
    login,
    register,
    continueAsGuest,
    resetPassword,
    isLoading,
    errorMessage,
    clearError,
  } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [password, setPassword] = useState('');
  const [obscure, setObscure] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Forgot Password State
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetFeedback, setResetFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!authLoginMode && !fullName.trim()) {
      setValidationError('Enter your full name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setValidationError('Enter a valid email address');
      return;
    }
    if (!password || (!authLoginMode && password.length < 6)) {
      setValidationError(
        authLoginMode ? 'Enter your password' : 'Password must be at least 6 characters'
      );
      return;
    }

    try {
      if (authLoginMode) {
        await login(email.trim(), password);
        navigate('therapy-control');
      } else {
        const parsedAge = age.trim() ? parseInt(age, 10) : null;
        await register(
          fullName.trim(),
          email.trim(),
          password,
          Number.isFinite(parsedAge) ? parsedAge : null
        );
        navigate('select-therapy');
      }
    } catch {
      // errorMessage is populated in context
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetFeedback(null);

    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetFeedback({ type: 'err', text: 'Enter a valid account email.' });
      return;
    }
    if (resetNewPass.length < 6) {
      setResetFeedback({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (resetNewPass !== resetConfirmPass) {
      setResetFeedback({ type: 'err', text: 'Passwords do not match.' });
      return;
    }

    try {
      await resetPassword(resetEmail.trim(), resetNewPass);
      setResetFeedback({
        type: 'ok',
        text: '✓ Password reset! You can now sign in with your new password.',
      });
      setResetNewPass('');
      setResetConfirmPass('');
    } catch (err) {
      setResetFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to reset password.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-[#E5EEFF] p-8">
        <button
          onClick={() => {
            if (forgotMode) {
              setForgotMode(false);
              setResetFeedback(null);
            } else {
              navigate('welcome');
            }
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#005A71] hover:underline mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {forgotMode ? 'Back to Sign In' : 'Back'}
        </button>

        {forgotMode ? (
          <>
            <div className="w-11 h-11 rounded-2xl bg-[#E5EEFF] text-[#005A71] flex items-center justify-center mb-4">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-[#0B1C30]">Reset Password</h1>
            <p className="mt-2 text-sm text-[#3F484C]">
              Enter your registered email and choose a new password for your local AcuPulse account.
            </p>

            <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                  Account Email
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={resetConfirmPass}
                  onChange={(e) => setResetConfirmPass(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                />
              </div>

              {resetFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium ${
                    resetFeedback.type === 'ok'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border border-red-200 text-[#BA1A1A]'
                  }`}
                >
                  {resetFeedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Reset Password
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-[#0B1C30]">
              {authLoginMode ? 'Welcome Back' : 'Join AcuPulse'}
            </h1>
            <p className="mt-2 text-sm text-[#3F484C] leading-relaxed">
              {authLoginMode
                ? 'Sign in to access your therapy presets, devices, and session history.'
                : 'Create an account to personalize your acupressure intensity caps and presets.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {!authLoginMode && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full px-4 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                      Age
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="30"
                      className="w-full px-3 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D]">
                    Password
                  </label>
                  {authLoginMode && (
                    <button
                      type="button"
                      onClick={() => {
                        clearError();
                        setResetEmail(email);
                        setForgotMode(true);
                      }}
                      className="text-xs font-semibold text-[#005A71] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={obscure ? 'password' : 'text'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] focus:outline-none focus:border-[#005A71]"
                  />
                  <button
                    type="button"
                    onClick={() => setObscure(!obscure)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6F787D] hover:text-[#0B1C30] cursor-pointer"
                  >
                    {obscure ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {(validationError || errorMessage) && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-[#BA1A1A]">
                  {validationError || errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 transition cursor-pointer mt-2"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authLoginMode ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-5 text-center text-sm text-[#3F484C]">
              {authLoginMode ? "Don't have an account? " : 'Already have an account? '}
              <button
                onClick={() => {
                  clearError();
                  setValidationError(null);
                  setAuthLoginMode(!authLoginMode);
                }}
                className="text-[#005A71] font-bold hover:underline cursor-pointer"
              >
                {authLoginMode ? 'Register' : 'Sign In'}
              </button>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E5EEFF]">
              <button
                type="button"
                onClick={continueAsGuest}
                className="w-full py-2.5 px-4 rounded-xl bg-[#62FAE3]/25 hover:bg-[#62FAE3]/45 text-[#006B5F] font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Continue as Guest / Demo User
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
