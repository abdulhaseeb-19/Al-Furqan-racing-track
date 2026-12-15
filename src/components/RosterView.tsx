import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  KeyRound,
  Link2Off,
  Plus,
  Share2,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  Runner,
  SQUAD_OPTIONS,
  getNextRunnerCode,
  normalizeRunnerCode,
} from '../types/racing';
import { PWAInstallButton } from './PWAInstallButton';

interface RosterViewProps {
  runners: Runner[];
  currentRunner: Runner;
  isAdmin: boolean;
  isPreviewingStudent: boolean;
  onUpdateProfile: (
    runner: Runner,
    displayName: string,
    squad: string
  ) => Promise<void>;
  onAdminAddRunner: (
    displayName: string,
    squad: string,
    runnerCode: string
  ) => Promise<Runner | null>;
  onAdminUnlinkRunner: (runner: Runner) => Promise<void>;
  onAdminRemoveRunner: (runner: Runner) => Promise<void>;
  onAdminSeedSquad: () => Promise<void>;
  onSwitchRunnerPreview: (runner: Runner | null) => void;
  onSwitchRunnerByCode: (code: string) => Promise<void>;
  onShareApp: () => void;
}

export default function RosterView({
  runners,
  currentRunner,
  isAdmin,
  isPreviewingStudent,
  onUpdateProfile,
  onAdminAddRunner,
  onAdminUnlinkRunner,
  onAdminRemoveRunner,
  onAdminSeedSquad,
  onSwitchRunnerPreview,
  onSwitchRunnerByCode,
  onShareApp,
}: RosterViewProps) {
  const [myName, setMyName] = useState(currentRunner.displayName);
  const [mySquad, setMySquad] = useState(currentRunner.squad);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState(false);

  const [newRunnerName, setNewRunnerName] = useState('');
  const [newRunnerSquad, setNewRunnerSquad] = useState('Grade 9');
  const [newRunnerCode, setNewRunnerCode] = useState(() =>
    getNextRunnerCode(runners)
  );
  const [addingRunner, setAddingRunner] = useState(false);
  const [lastCreatedRunner, setLastCreatedRunner] = useState<Runner | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [switchCodeInput, setSwitchCodeInput] = useState('');
  const [switchingCode, setSwitchingCode] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setMyName(currentRunner.displayName);
    setMySquad(currentRunner.squad);
  }, [currentRunner.uid, currentRunner.displayName, currentRunner.squad]);

  useEffect(() => {
    setNewRunnerCode(getNextRunnerCode(runners));
  }, [runners]);

  const copyRunnerPass = async (runner: Runner) => {
    const shareUrl = window.location.origin;
    const text = `Al Furqan Racing Practice\nRunner: ${runner.displayName} (${runner.squad})\nYour ID: ${runner.runnerCode}\nOpen app & enter your ID to tick daily practice: ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(runner.uid);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = myName.trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      setError('Display name must be 2 to 50 characters.');
      return;
    }
    setSavingProfile(true);
    setError('');
    try {
      await onUpdateProfile(currentRunner, trimmed, mySquad);
      setSavedProfile(true);
      setTimeout(() => setSavedProfile(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddRunner = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRunnerName.trim();
    const cleanCode = normalizeRunnerCode(newRunnerCode);
    if (trimmed.length < 2 || trimmed.length > 50) {
      setError('Runner name must be 2 to 50 characters.');
      return;
    }
    if (cleanCode.length < 3 || cleanCode.length > 20) {
      setError('Runner ID must be 3 to 20 characters (e.g., AFQ-101).');
      return;
    }
    if (runners.some((r) => r.runnerCode === cleanCode)) {
      setError(`ID ${cleanCode} is already assigned to another runner.`);
      return;
    }

    setAddingRunner(true);
    setError('');
    try {
      const created = await onAdminAddRunner(trimmed, newRunnerSquad, cleanCode);
      setNewRunnerName('');
      if (created) {
        setLastCreatedRunner(created);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add runner.');
    } finally {
      setAddingRunner(false);
    }
  };

  const handleSwitchCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeRunnerCode(switchCodeInput);
    if (clean.length < 3) {
      setError('Enter a valid Runner ID (e.g., AFQ-101).');
      return;
    }
    setSwitchingCode(true);
    setError('');
    try {
      await onSwitchRunnerByCode(clean);
      setSwitchCodeInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not switch to ID.');
    } finally {
      setSwitchingCode(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setError('');
    try {
      await onAdminSeedSquad();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add sample squad.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleRemoveRunner = async (runner: Runner) => {
    setError('');
    try {
      await onAdminRemoveRunner(runner);
      setConfirmRemoveId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove runner.');
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Active ID Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">
            Active {currentRunner.role === 'coach' ? 'Coach ID' : 'Runner ID'}
          </div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="font-mono text-xl font-bold text-emerald-700 tracking-tight">
              {currentRunner.runnerCode}
            </span>
            <span className="text-sm font-semibold text-slate-900">
              {currentRunner.displayName}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {currentRunner.squad} ·{' '}
            {currentRunner.role === 'coach'
              ? 'Coach / Admin Access'
              : 'Student Runner Access'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPreviewingStudent && (
            <button
              type="button"
              onClick={() => onSwitchRunnerPreview(null)}
              className="min-h-[44px] px-4 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap"
            >
              Back to Coach View
            </button>
          )}
          <button
            type="button"
            onClick={() => copyRunnerPass(currentRunner)}
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
          >
            {copiedId === currentRunner.uid ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy My ID</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Share & Install App Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Al Furqan App &amp; Invite
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Install on your phone or share the link so teammates can log in with their ID.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onShareApp}
            className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>Share App Link</span>
          </button>

          <PWAInstallButton />
        </div>
      </section>

      {/* Admin / Coach Tools */}
      {isAdmin && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Coach Roster &amp; ID Generator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Add any student to generate their unique Runner ID. Share the ID so they can log in and complete their daily racing task.
              </p>
            </div>

            {runners.length <= 1 && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>
                  {seeding ? 'Adding Squad...' : 'Load Sample Al Furqan Squad'}
                </span>
              </button>
            )}
          </div>

          <form
            onSubmit={handleAddRunner}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label
                htmlFor="new-runner-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Student / Runner Name
              </label>
              <input
                id="new-runner-name"
                type="text"
                minLength={2}
                maxLength={50}
                value={newRunnerName}
                onChange={(e) => setNewRunnerName(e.target.value)}
                placeholder="e.g., Bilal Ahmed"
                className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="new-runner-squad"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Class / Squad
              </label>
              <select
                id="new-runner-squad"
                value={newRunnerSquad}
                onChange={(e) => setNewRunnerSquad(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700"
              >
                {SQUAD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="new-runner-code"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Assigned ID
              </label>
              <input
                id="new-runner-code"
                type="text"
                minLength={3}
                maxLength={20}
                value={newRunnerCode}
                onChange={(e) => setNewRunnerCode(e.target.value.toUpperCase())}
                className="w-full min-h-[44px] px-3.5 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={addingRunner}
                className="w-full min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{addingRunner ? 'Adding...' : 'Add'}</span>
              </button>
            </div>
          </form>

          {lastCreatedRunner && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-emerald-800">
                  Runner ID Generated
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {lastCreatedRunner.displayName} ({lastCreatedRunner.squad}) —{' '}
                  <span className="font-mono text-emerald-800">
                    {lastCreatedRunner.runnerCode}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyRunnerPass(lastCreatedRunner)}
                className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
              >
                {copiedId === lastCreatedRunner.uid ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied Pass</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy ID &amp; Instructions</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Switch Runner ID (Useful for shared phone or Coach preview) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-display text-base font-bold text-slate-900">
          Switch Runner ID
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isAdmin
            ? 'Enter any student ID (e.g., AFQ-101) to preview their view or test logging their task.'
            : 'Using a shared school device? Enter another unassigned Runner ID to switch.'}
        </p>

        <form
          onSubmit={handleSwitchCodeSubmit}
          className="mt-3 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              maxLength={20}
              value={switchCodeInput}
              onChange={(e) => setSwitchCodeInput(e.target.value.toUpperCase())}
              placeholder="Enter ID (e.g., AFQ-101)"
              aria-label="Switch to Runner ID"
              className="w-full min-h-[44px] pl-10 pr-3.5 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700"
            />
          </div>
          <button
            type="submit"
            disabled={switchingCode}
            className="min-h-[44px] px-5 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap"
          >
            {switchingCode ? 'Switching...' : 'Open ID'}
          </button>
        </form>
      </section>

      {/* Edit Current Profile */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-display text-base font-bold text-slate-900">
          Edit Profile ({currentRunner.runnerCode})
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Update display name or squad on the Al Furqan daily board.
        </p>

        <form
          onSubmit={handleSaveMyProfile}
          className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              minLength={2}
              maxLength={50}
              value={myName}
              onChange={(e) => setMyName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="profile-squad"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Class / Squad
            </label>
            <select
              id="profile-squad"
              value={mySquad}
              onChange={(e) => setMySquad(e.target.value)}
              className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700"
            >
              {SQUAD_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap"
            >
              {savedProfile ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Saved</span>
                </>
              ) : (
                <span>{savingProfile ? 'Saving...' : 'Update Profile'}</span>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Full Al Furqan Roster */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
            Active Al Furqan Runners
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {runners.length} members
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {runners.map((r) => {
            const isMe = r.uid === currentRunner.uid;
            const confirming = confirmRemoveId === r.uid;
            const isLinked = Boolean(r.claimedUid);

            return (
              <div
                key={r.uid}
                className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <span className="truncate">
                      {r.displayName}
                      {isMe && (
                        <span className="ml-1.5 text-xs font-normal text-slate-500">
                          (Active)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-semibold text-slate-800">
                      {r.runnerCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{r.squad}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        r.role === 'coach'
                          ? 'text-emerald-700 font-medium'
                          : isLinked
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                      }
                    >
                      {r.role === 'coach'
                        ? 'Coach'
                        : isLinked
                          ? 'ID Linked'
                          : 'Waiting for student login'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => copyRunnerPass(r)}
                        aria-label={`Copy ID for ${r.displayName}`}
                        title="Copy ID & login instructions"
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        {copiedId === r.uid ? (
                          <Check className="w-4 h-4 text-emerald-700" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      {r.role !== 'coach' && (
                        <button
                          type="button"
                          onClick={() => onSwitchRunnerPreview(r)}
                          aria-label={`Preview as ${r.displayName}`}
                          title="Preview as this runner"
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}

                      {isLinked && r.role !== 'coach' && (
                        <button
                          type="button"
                          onClick={() => onAdminUnlinkRunner(r)}
                          aria-label={`Unlink device for ${r.displayName}`}
                          title="Unlink phone so student can login on a new phone"
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                        >
                          <Link2Off className="w-4 h-4" />
                        </button>
                      )}

                      {!isMe && r.role !== 'coach' && (
                        confirming ? (
                          <div className="flex items-center gap-1.5 ml-1">
                            <button
                              type="button"
                              onClick={() => handleRemoveRunner(r)}
                              className="min-h-[36px] px-3 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(null)}
                              className="min-h-[36px] px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(r.uid)}
                            aria-label={`Remove ${r.displayName} from roster`}
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
