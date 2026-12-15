import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { CheckCircle2, Clock, Flag, Users } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { PWAInstallButton } from './PWAInstallButton';

export default function SignInScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in right now.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in was cancelled. Tap below to try again.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-3xl w-full mx-auto pt-2 flex items-center justify-between">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900">
          Al Furqan
        </span>
      </header>

      <main className="max-w-3xl w-full mx-auto my-auto py-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-3">
            <Flag className="w-4 h-4" />
            <span>Al Furqan School Athletics</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
            Al Furqan Racing Practice
          </h1>

          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Daily track check-in for all Al Furqan runners. Tick your practice when you finish, record your distance and time, and see live who completed today&apos;s run.
          </p>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-slate-100 py-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">1-Tap Tick</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Mark today&apos;s practice done in seconds
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Distance &amp; Time</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Log laps, km, duration &amp; exact time
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Shared Board</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Everyone sees who ran today &amp; who didn&apos;t
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full sm:w-auto min-h-[48px] px-7 inline-flex items-center justify-center gap-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <span>{loading ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            <PWAInstallButton />
          </div>
        </div>
      </main>

      <footer className="max-w-3xl w-full mx-auto pb-2 text-xs text-slate-400">
        Al Furqan Racing Practice · Shared Daily Attendance
      </footer>
    </div>
  );
}
