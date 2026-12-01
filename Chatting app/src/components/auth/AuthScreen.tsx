import React, { useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { KairoLogo } from '../icons/KairoIcons';
import { compressImageToBase64 } from '../../utils/formatters';

export const AuthScreen: React.FC = () => {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [about, setAbout] = useState('Available');
  const [photoURL, setPhotoURL] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToBase64(file, 256, 0.75);
      setPhotoURL(compressed);
    } catch {
      setError('Could not process image. Please try another.');
    }
  };

  const formatFirebaseError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Invalid email or password.';
    }
    if (msg.includes('auth/user-not-found')) {
      return 'No account found with this email.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password should be at least 6 characters.';
    }
    if (msg.includes('auth/invalid-email')) {
      return 'Please enter a valid email address.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Sign-in popup was closed.';
    }
    if (msg.includes('auth/operation-not-allowed')) {
      return 'This sign-in method is not enabled in Firebase Console.';
    }
    return msg.replace('Firebase: ', '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else if (mode === 'signup') {
        if (!displayName.trim()) {
          setError('Please enter your name.');
          setSubmitting(false);
          return;
        }
        await signUp({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
          about,
          photoURL,
        });
      } else if (mode === 'forgot') {
        await resetPassword(email.trim());
        setInfoMsg('Password reset email sent. Check your inbox.');
      }
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-y-auto bg-[var(--wa-bg-app)] flex flex-col items-center">
      {/* Top Indigo Banner */}
      <div className="w-full h-44 sm:h-48 bg-gradient-to-br from-[#4f46e5] to-[#3730a3] shrink-0 flex justify-center">
        <div className="w-full max-w-[960px] px-5 pt-6 flex items-start gap-3 text-white">
          <KairoLogo className="w-8 h-8 shrink-0 shadow-md rounded-lg" />
          <div>
            <h1 className="text-base font-bold tracking-tight">Kairo</h1>
            <p className="text-[11px] text-white/80">Fast, private messaging</p>
          </div>
        </div>
      </div>

      {/* Floating Auth Card */}
      <div className="w-full max-w-[390px] px-4 -mt-24 pb-8 z-10 animate-wa-slide-up">
        <div className="bg-[var(--wa-bg-panel)] rounded-2xl shadow-xl border border-[var(--wa-border)] overflow-hidden">
          {mode !== 'forgot' ? (
            <div className="relative flex border-b border-[var(--wa-border)] bg-[var(--wa-bg-panel-header)]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`flex-1 py-3.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'text-[#4f46e5] dark:text-[#818cf8]'
                    : 'text-[var(--wa-text-secondary)] hover:text-[var(--wa-text-primary)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`flex-1 py-3.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'text-[#4f46e5] dark:text-[#818cf8]'
                    : 'text-[var(--wa-text-secondary)] hover:text-[var(--wa-text-primary)]'
                }`}
              >
                Create Account
              </button>
              <div
                className="absolute bottom-0 h-[2.5px] w-1/2 bg-[#4f46e5] transition-transform duration-200 ease-out"
                style={{ transform: mode === 'signin' ? 'translateX(0%)' : 'translateX(100%)' }}
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-[var(--wa-border)] bg-[var(--wa-bg-panel-header)]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[var(--wa-text-secondary)] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-[13.5px] font-semibold text-[var(--wa-text-primary)]">
                Reset Password
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-3.5">
            {error && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs animate-wa-pop">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#4f46e5]/10 border border-[#4f46e5]/25 text-[#4338ca] dark:text-[#818cf8] text-xs animate-wa-pop">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {mode === 'signup' && (
              <>
                <div className="flex flex-col items-center gap-1.5 pb-0.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="relative group w-16 h-16 rounded-full bg-[var(--wa-bg-search)] border-2 border-dashed border-[var(--wa-border-strong)] flex items-center justify-center overflow-hidden hover:border-[#4f46e5] transition-colors cursor-pointer"
                  >
                    {photoURL ? (
                      <img src={photoURL} alt="Avatar preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-[var(--wa-text-secondary)] group-hover:text-[#4f46e5] transition-colors" />
                    )}
                    <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-4 h-4 text-white" />
                    </div>
                  </button>
                  <span className="text-[11px] text-[var(--wa-text-secondary)]">
                    Add photo (optional)
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--wa-text-secondary)] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-3.5 h-3.5 text-[var(--wa-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--wa-bg-search)] text-[13px] text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] border border-transparent focus:border-[#4f46e5] focus:bg-[var(--wa-bg-panel)] outline-none transition-all"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-medium text-[var(--wa-text-secondary)] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[var(--wa-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--wa-bg-search)] text-[13px] text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] border border-transparent focus:border-[#4f46e5] focus:bg-[var(--wa-bg-panel)] outline-none transition-all"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-[var(--wa-text-secondary)]">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError(null);
                      }}
                      className="text-[11px] text-[#4f46e5] dark:text-[#818cf8] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-[var(--wa-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2 rounded-xl bg-[var(--wa-bg-search)] text-[13px] text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] border border-transparent focus:border-[#4f46e5] focus:bg-[var(--wa-bg-panel)] outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--wa-text-secondary)] hover:text-[var(--wa-text-primary)] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-medium text-[var(--wa-text-secondary)] mb-1">
                  Status
                </label>
                <input
                  type="text"
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="Available"
                  maxLength={120}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--wa-bg-search)] text-[13px] text-[var(--wa-text-primary)] placeholder:text-[var(--wa-text-muted)] border border-transparent focus:border-[#4f46e5] focus:bg-[var(--wa-bg-panel)] outline-none transition-all"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#4f46e5] hover:bg-[#4338ca] active:scale-[0.99] text-white font-semibold text-[13px] shadow-sm transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>

            {mode !== 'forgot' && (
              <>
                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[var(--wa-border)]" />
                  <span className="shrink-0 px-3 text-[11px] text-[var(--wa-text-muted)]">or</span>
                  <div className="flex-grow border-t border-[var(--wa-border)]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="w-full py-2 px-4 rounded-xl border border-[var(--wa-border-strong)] bg-[var(--wa-bg-panel)] hover:bg-[var(--wa-bg-hover)] text-[var(--wa-text-primary)] font-medium text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </button>
              </>
            )}
          </form>
        </div>

        <p className="text-center text-[11px] text-[var(--wa-text-secondary)] mt-4">
          Kairo Messenger &middot; Kairo Labs
        </p>
      </div>
    </div>
  );
};
