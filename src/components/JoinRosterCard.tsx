import { useState } from 'react';
import { KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { COACH_CODE, SQUAD_OPTIONS, normalizeRunnerCode } from '../types/racing';

interface JoinRosterCardProps {
  defaultName: string;
  isAdmin: boolean;
  onClaimByCode: (runnerCode: string) => Promise<void>;
  onSelfJoin: (displayName: string, squad: string) => Promise<void>;
  onEnterAsCoach: (displayName: string) => Promise<void>;
}

export default function JoinRosterCard({
  defaultName,
  isAdmin,
  onClaimByCode,
  onSelfJoin,
  onEnterAsCoach,
}: JoinRosterCardProps) {
  const [mode, setMode] = useState<'code' | 'register'>('code');
  const [runnerCodeInput, setRunnerCodeInput] = useState('');
  const [displayName, setDisplayName] = useState(defaultName.slice(0, 50));
  const [squad, setSquad] = useState('Track Team');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeRunnerCode(runnerCodeInput);
    if (cleaned.length < 3 || cleaned.length > 20) {
      setError('Enter the Runner ID given by your coach (e.g., AFQ-101).');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onClaimByCode(cleaned);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to login with this ID.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSelfJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      setError('Name must be between 2 and 50 characters.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSelfJoin(trimmed, squad);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCoachEnter = async () => {
    setSaving(true);
    setError('');
    try {
      await onEnterAsCoach(defaultName.trim() || 'Coach');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to enter Coach account.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto my-6 space-y-4">
      {isAdmin && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Coach Account Ready ({COACH_CODE})
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Enter as Coach to add runners, assign IDs, and manage daily attendance.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCoachEnter}
            disabled={saving}
            className="min-h-[44px] px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            Enter as Coach
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('code');
              setError('');
            }}
            className={`min-h-[40px] px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'code'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Login with ID</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[40px] px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Self Register</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {mode === 'code' ? (
          <form onSubmit={handleClaimSubmit} className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Enter Your Runner ID
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Type the Al Furqan ID given by your coach (for example{' '}
                <span className="font-mono font-semibold text-slate-700">
                  AFQ-101
                </span>
                ) to access your daily racing task.
              </p>
            </div>

            <div>
              <label
                htmlFor="claim-runner-code"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Runner ID
              </label>
              <input
                id="claim-runner-code"
                type="text"
                maxLength={20}
                value={runnerCodeInput}
                onChange={(e) => setRunnerCodeInput(e.target.value.toUpperCase())}
                placeholder="AFQ-101"
                className="w-full min-h-[48px] px-3.5 text-base font-mono uppercase tracking-wider bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {saving ? 'Checking ID...' : 'Login with Runner ID'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSelfJoinSubmit} className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Create New Runner Profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                If your coach hasn&apos;t given you an ID yet, register here to receive your personal Al Furqan Runner ID.
              </p>
            </div>

            <div>
              <label
                htmlFor="join-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Your Name
              </label>
              <input
                id="join-name"
                type="text"
                minLength={2}
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Hamza Tariq"
                className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="join-squad"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Class / Squad
              </label>
              <select
                id="join-squad"
                value={squad}
                onChange={(e) => setSquad(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
              >
                {SQUAD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {saving ? 'Joining...' : 'Join Al Furqan Roster'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
