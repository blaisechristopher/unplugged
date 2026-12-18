import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Compass, Clock, BookOpen, CheckSquare } from 'lucide-react';
import { PIXEL_EASE, PIXEL_HOVER, PIXEL_SPRING, PIXEL_TAP } from '../utils/motion';
import { BrandMark } from './BrandMark';

interface AuthLandingProps {
  firebaseReady: boolean;
  onDemoLogin: () => void;
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, password: string, isSignUp: boolean) => Promise<void>;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  firebaseReady,
  onDemoLogin,
  onGoogleLogin,
  onEmailLogin,
}) => {
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    if (!firebaseReady) {
      setErrorMsg(
        'Firebase credentials are still placeholders. Add your Firebase keys in src/services/firebaseClient.ts or tap "Try Demo Mode" below.',
      );
      return;
    }
    try {
      setLoading(true);
      await onGoogleLogin();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firebaseReady) {
      setErrorMsg(
        'Firebase credentials are still placeholders. Replace firebaseConfig in src/services/firebaseClient.ts or use Demo Mode.',
      );
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      await onEmailLogin(cleanEmail, password, isSignUp);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1B18] flex flex-col justify-between px-4 py-8 sm:px-8 lg:px-12">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandMark size={36} />
          <span className="font-editorial text-2xl font-semibold tracking-tight text-[#1C1B18]">
            Unplugged
          </span>
        </div>
        <span className="text-xs font-medium text-[#6E6A63]">
          Live more, scroll less
        </span>
      </header>

      <main className="max-w-5xl w-full mx-auto my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: PIXEL_EASE }}
          className="lg:col-span-7 space-y-6"
        >
          <p className="text-sm font-medium text-[#D96B43] tracking-wide">
            Field Journal &amp; Offline Companion
          </p>
          <h1
            className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.1] tracking-tight text-[#1C1B18]"
            style={{ textWrap: 'balance' }}
          >
            Put the phone down. Step into the day you actually remember.
          </h1>
          <p className="text-base sm:text-lg text-[#6E6A63] leading-relaxed max-w-xl">
            Discover all-ages, free real-world activities you can start in five minutes, then set a calm Present Mode timer and collect your offline memories in a personal scrapbook.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.04, ease: PIXEL_EASE }}
              whileHover={PIXEL_HOVER}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
            >
              <Compass className="w-5 h-5 text-[#D96B43] mb-2" />
              <h2 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                Side Quest Roulette
              </h2>
              <p className="text-sm text-[#6E6A63] mt-1">
                500 screen-free ideas filtered by setting, vibe, and time.
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.08, ease: PIXEL_EASE }}
              whileHover={PIXEL_HOVER}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
            >
              <Clock className="w-5 h-5 text-[#2D4F3E] mb-2" />
              <h2 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                Present Mode Timer
              </h2>
              <p className="text-sm text-[#6E6A63] mt-1">
                Set a gentle focus window, step away, and log how it felt.
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.12, ease: PIXEL_EASE }}
              whileHover={PIXEL_HOVER}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
            >
              <BookOpen className="w-5 h-5 text-[#D96B43] mb-2" />
              <h2 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                Reclaimed Scrapbook
              </h2>
              <p className="text-sm text-[#6E6A63] mt-1">
                Track offline hours, streaks, and tactile memory index cards.
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.16, ease: PIXEL_EASE }}
              whileHover={PIXEL_HOVER}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
            >
              <CheckSquare className="w-5 h-5 text-[#2D4F3E] mb-2" />
              <h2 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                IRL Bucket List
              </h2>
              <p className="text-sm text-[#6E6A63] mt-1">
                Save skills and neighborhood adventures to check off later.
              </p>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06, ease: PIXEL_EASE }}
          className="lg:col-span-5"
        >
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-[0_6px_28px_rgba(28,27,24,0.06)] space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
                Open your journal
              </h2>
              <p className="text-sm text-[#6E6A63]">
                {firebaseReady
                  ? 'Sign in to sync your quests, memories, and bucket list across devices.'
                  : 'Preview the full experience instantly in Demo Mode, or connect Firebase later.'}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#D96B43]/10 border border-[#D96B43]/30 text-sm text-[#1C1B18]"
              >
                {errorMsg}
              </div>
            )}

            <div className="space-y-3">
              <motion.button
                type="button"
                onClick={handleGoogleClick}
                disabled={loading}
                whileHover={loading ? undefined : PIXEL_HOVER}
                whileTap={loading ? undefined : PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors duration-200 cursor-pointer disabled:opacity-60"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                </span>
                <span>Sign in with Google</span>
              </motion.button>

              <motion.button
                type="button"
                onClick={onDemoLogin}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E8E4DC] text-[#1C1B18] font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer"
              >
                <span>Try Demo Mode</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="pt-2 border-t border-[#E8E4DC]">
              <motion.button
                type="button"
                onClick={() => {
                  setShowEmailForm((prev) => !prev);
                  setErrorMsg(null);
                }}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="w-full min-h-[44px] text-sm font-medium text-[#6E6A63] hover:text-[#1C1B18] transition-colors cursor-pointer"
              >
                {showEmailForm ? 'Hide email sign-in' : 'Use email & password instead'}
              </motion.button>

              <AnimatePresence initial={false}>
                {showEmailForm && (
                  <motion.form
                    onSubmit={handleEmailSubmit}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.22, ease: PIXEL_EASE }}
                    className="mt-4 space-y-3"
                  >
                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-medium text-[#6E6A63] mb-1"
                      >
                        Email address
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-medium text-[#6E6A63] mb-1"
                      >
                        Password
                      </label>
                      <input
                        id="auth-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                        required
                      />
                    </div>
                    <motion.button
                      type="submit"
                      disabled={loading}
                      whileHover={loading ? undefined : PIXEL_HOVER}
                      whileTap={loading ? undefined : PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-sm font-semibold transition-colors duration-200 cursor-pointer disabled:opacity-60"
                    >
                      {isSignUp ? 'Create Account' : 'Sign In'}
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => setIsSignUp((prev) => !prev)}
                      className="w-full text-xs text-[#6E6A63] hover:text-[#1C1B18] py-1 cursor-pointer"
                    >
                      {isSignUp
                        ? 'Already have an account? Sign in'
                        : 'New here? Create an email account'}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-[#6E6A63] flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#E8E4DC]">
        <span>All built-in quests are all-ages, screen-free, and free.</span>
        <span>Demo Mode saves privately in your browser.</span>
      </footer>
    </div>
  );
};
