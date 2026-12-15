import { useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CalendarCheck2,
  CheckCircle2,
  History,
  LogOut,
  Users,
} from 'lucide-react';
import HistoryView from './components/HistoryView';
import JoinRosterCard from './components/JoinRosterCard';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import PracticeSheet from './components/PracticeSheet';
import RosterView from './components/RosterView';
import SignInScreen from './components/SignInScreen';
import TodayBoardView from './components/TodayBoardView';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import {
  ADMIN_EMAIL,
  AppTab,
  COACH_CODE,
  PracticeLog,
  Runner,
  SessionType,
  getNextRunnerCode,
  normalizeRunnerCode,
} from './types/racing';
import {
  getCurrentTimeString,
  getTodayDateString,
  sanitizeIdSegment,
} from './utils/dates';

function normalizeRunnerDoc(raw: Record<string, unknown>): Runner {
  const uid = String(raw.uid || '');
  const role = raw.role === 'coach' ? 'coach' : 'runner';
  const fallbackCode =
    role === 'coach'
      ? COACH_CODE
      : `AFQ-${uid.slice(0, 4).toUpperCase() || '100'}`;

  return {
    uid,
    runnerCode: String(raw.runnerCode || fallbackCode),
    claimedUid: typeof raw.claimedUid === 'string' ? raw.claimedUid : uid,
    role,
    displayName: String(raw.displayName || 'Runner'),
    squad: String(raw.squad || 'Track Team'),
    active: Boolean(raw.active),
  };
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());

  const [runners, setRunners] = useState<Runner[]>([]);
  const [runnersLoaded, setRunnersLoaded] = useState(false);
  const [logsForDate, setLogsForDate] = useState<PracticeLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const [previewRunnerId, setPreviewRunnerId] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetRunner, setSheetRunner] = useState<Runner | null>(null);
  const [sheetExistingLog, setSheetExistingLog] = useState<PracticeLog | null>(null);
  const [sheetDate, setSheetDate] = useState<string>(getTodayDateString());

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setPreviewRunnerId(null);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const uid = user?.uid || null;
  const emailVerified = Boolean(user?.emailVerified);
  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);

  // Live listener for active Al Furqan runners
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setRunners([]);
      setRunnersLoaded(false);
      return;
    }

    const path = 'runners';
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: Runner[] = snapshot.docs.map((d) =>
          normalizeRunnerDoc(d.data() as Record<string, unknown>)
        );
        setRunners(list);
        setRunnersLoaded(true);
      },
      (error) => {
        setRunnersLoaded(true);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified]);

  // Live listener for practice logs on selectedDate
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setLogsForDate([]);
      setLoadingLogs(false);
      return;
    }

    setLoadingLogs(true);
    const path = 'practiceLogs';
    const q = query(
      collection(db, path),
      where('date', '==', selectedDate),
      where('completed', '==', true),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: PracticeLog[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PracticeLog, 'id'>),
        }));
        setLogsForDate(list);
        setLoadingLogs(false);
      },
      (error) => {
        setLoadingLogs(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified, selectedDate]);

  const ownRunner = useMemo(() => {
    if (!uid) return null;
    return (
      runners.find((r) => r.claimedUid === uid) ||
      runners.find((r) => r.uid === uid) ||
      null
    );
  }, [runners, uid]);

  const currentRunner = useMemo(() => {
    if (isAdmin && previewRunnerId) {
      const target = runners.find((r) => r.uid === previewRunnerId);
      if (target) return target;
    }
    return ownRunner;
  }, [isAdmin, previewRunnerId, runners, ownRunner]);

  const isPreviewingStudent = Boolean(
    isAdmin && previewRunnerId && currentRunner && currentRunner.uid !== ownRunner?.uid
  );

  const showToast = (msg: string) => setToast(msg);

  const handleClaimByCode = async (runnerCodeInput: string) => {
    if (!uid) return;
    const code = normalizeRunnerCode(runnerCodeInput);
    const match = runners.find((r) => r.runnerCode === code);

    if (!match) {
      throw new Error(`No active runner found with ID "${code}". Ask your coach for your exact ID.`);
    }

    if (isAdmin && match.role !== 'coach') {
      setPreviewRunnerId(match.uid);
      showToast(`Previewing ${match.displayName} (${match.runnerCode})`);
      return;
    }

    if (match.claimedUid && match.claimedUid !== uid) {
      throw new Error(
        `ID ${code} is already linked to another device. Ask your coach to unlink it in Roster.`
      );
    }

    if (match.claimedUid === uid) {
      showToast(`Logged in as ${match.displayName} (${match.runnerCode})`);
      return;
    }

    const path = `runners/${match.uid}`;
    try {
      await updateDoc(doc(db, 'runners', match.uid), {
        claimedUid: uid,
        updatedAt: serverTimestamp(),
      });
      showToast(`Welcome ${match.displayName} (${match.runnerCode})`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleSelfJoin = async (displayName: string, squad: string) => {
    if (!uid) return;
    const cleanName = displayName.trim().slice(0, 50);
    const cleanSquad = squad.trim().slice(0, 40);
    const runnerCode = getNextRunnerCode(runners);
    const path = `runners/${uid}`;
    try {
      await setDoc(doc(db, 'runners', uid), {
        uid,
        runnerCode,
        claimedUid: uid,
        role: 'runner',
        displayName: cleanName,
        squad: cleanSquad,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Profile created · Your ID is ${runnerCode}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleEnterAsCoach = async (displayName: string) => {
    if (!uid || !isAdmin) return;
    const cleanName = displayName.trim().slice(0, 50) || 'Coach';
    const path = `runners/${uid}`;
    try {
      await setDoc(doc(db, 'runners', uid), {
        uid,
        runnerCode: COACH_CODE,
        claimedUid: uid,
        role: 'coach',
        displayName: cleanName,
        squad: 'Coach / Staff',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Entered Coach account (${COACH_CODE})`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleUpdateProfile = async (
    runner: Runner,
    displayName: string,
    squad: string
  ) => {
    const cleanName = displayName.trim().slice(0, 50);
    const cleanSquad = squad.trim().slice(0, 40);
    const path = `runners/${runner.uid}`;
    try {
      if (isAdmin) {
        await updateDoc(doc(db, 'runners', runner.uid), {
          runnerCode: runner.runnerCode,
          claimedUid: runner.claimedUid,
          role: runner.role,
          displayName: cleanName,
          squad: cleanSquad,
          active: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'runners', runner.uid), {
          displayName: cleanName,
          squad: cleanSquad,
          updatedAt: serverTimestamp(),
        });
      }
      showToast('Profile updated');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleSavePractice = async (payload: {
    runner: Runner;
    date: string;
    distance: string;
    durationMinutes: number;
    practiceTime: string;
    sessionType: SessionType;
    notes: string;
    isUpdate: boolean;
  }) => {
    const logId = `${payload.runner.uid}_${payload.date}`;
    const path = `practiceLogs/${logId}`;

    try {
      if (payload.isUpdate) {
        await updateDoc(doc(db, 'practiceLogs', logId), {
          runnerName: payload.runner.displayName.slice(0, 50),
          squad: payload.runner.squad.slice(0, 40),
          completed: true,
          distance: payload.distance.slice(0, 30),
          durationMinutes: Math.max(1, Math.min(360, payload.durationMinutes)),
          practiceTime: payload.practiceTime.slice(0, 5),
          sessionType: payload.sessionType,
          notes: payload.notes.slice(0, 140),
          updatedAt: serverTimestamp(),
        });
        showToast('Practice entry updated');
      } else {
        await setDoc(doc(db, 'practiceLogs', logId), {
          runnerId: payload.runner.uid,
          runnerName: payload.runner.displayName.slice(0, 50),
          squad: payload.runner.squad.slice(0, 40),
          date: payload.date,
          completed: true,
          distance: payload.distance.slice(0, 30),
          durationMinutes: Math.max(1, Math.min(360, payload.durationMinutes)),
          practiceTime: payload.practiceTime.slice(0, 5),
          sessionType: payload.sessionType,
          notes: payload.notes.slice(0, 140),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Practice ticked done');
      }
    } catch (error) {
      handleFirestoreError(
        error,
        payload.isUpdate ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeletePractice = async (log: PracticeLog) => {
    const path = `practiceLogs/${log.id}`;
    try {
      await deleteDoc(doc(db, 'practiceLogs', log.id));
      showToast('Practice entry removed');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleAdminAddRunner = async (
    displayName: string,
    squad: string,
    runnerCode: string
  ): Promise<Runner | null> => {
    const cleanName = displayName.trim().slice(0, 50);
    const cleanSquad = squad.trim().slice(0, 40);
    const cleanCode = normalizeRunnerCode(runnerCode);
    const slug = sanitizeIdSegment(cleanName.toLowerCase());
    const runnerId = `runner_${slug}_${Date.now().toString(36)}`;
    const path = `runners/${runnerId}`;

    const newRunnerPayload: Runner = {
      uid: runnerId,
      runnerCode: cleanCode,
      claimedUid: '',
      role: 'runner',
      displayName: cleanName,
      squad: cleanSquad,
      active: true,
    };

    try {
      await setDoc(doc(db, 'runners', runnerId), {
        ...newRunnerPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`${cleanName} added (${cleanCode})`);
      return newRunnerPayload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleAdminUnlinkRunner = async (runner: Runner) => {
    const path = `runners/${runner.uid}`;
    try {
      await updateDoc(doc(db, 'runners', runner.uid), {
        claimedUid: '',
        updatedAt: serverTimestamp(),
      });
      showToast(`Device unlinked for ${runner.runnerCode}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleAdminRemoveRunner = async (runner: Runner) => {
    const path = `runners/${runner.uid}`;
    try {
      await updateDoc(doc(db, 'runners', runner.uid), {
        active: false,
        updatedAt: serverTimestamp(),
      });
      if (previewRunnerId === runner.uid) {
        setPreviewRunnerId(null);
      }
      showToast(`${runner.displayName} removed from roster`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: 'Al Furqan Racing Practice',
      text: 'Join Al Furqan Racing Practice to tick your daily run and view live squad attendance:',
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share unsupported; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('App link copied — share with Al Furqan runners');
    } catch {
      showToast(shareUrl);
    }
  };

  const handleAdminSeedSquad = async () => {
    const today = getTodayDateString();
    const sampleRunners = [
      { uid: 'sample_ali_raza', runnerCode: 'AFQ-101', displayName: 'Ali Raza', squad: 'Grade 9' },
      { uid: 'sample_zain_khan', runnerCode: 'AFQ-102', displayName: 'Zain Khan', squad: 'Grade 10' },
      { uid: 'sample_usman_farooq', runnerCode: 'AFQ-103', displayName: 'Usman Farooq', squad: 'Senior Squad' },
      { uid: 'sample_hamza_siddiqui', runnerCode: 'AFQ-104', displayName: 'Hamza Siddiqui', squad: 'Grade 8' },
      { uid: 'sample_saad_malik', runnerCode: 'AFQ-105', displayName: 'Saad Malik', squad: 'Track Team' },
    ];

    try {
      const runnerBatch = writeBatch(db);
      for (const r of sampleRunners) {
        runnerBatch.set(doc(db, 'runners', r.uid), {
          uid: r.uid,
          runnerCode: r.runnerCode,
          claimedUid: '',
          role: 'runner',
          displayName: r.displayName,
          squad: r.squad,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await runnerBatch.commit();

      const logBatch = writeBatch(db);
      const completedSample = [
        {
          runner: sampleRunners[0],
          distance: '3.2 km',
          durationMinutes: 22,
          practiceTime: '06:30',
          sessionType: 'Morning Run' as SessionType,
          notes: 'Steady pace on school track',
        },
        {
          runner: sampleRunners[1],
          distance: '10 laps',
          durationMinutes: 28,
          practiceTime: '06:45',
          sessionType: 'Track Laps' as SessionType,
          notes: 'Last 2 laps sprint finish',
        },
        {
          runner: sampleRunners[2],
          distance: '5 km',
          durationMinutes: 35,
          practiceTime: getCurrentTimeString(),
          sessionType: 'Endurance' as SessionType,
          notes: '',
        },
      ];

      for (const entry of completedSample) {
        const logId = `${entry.runner.uid}_${today}`;
        logBatch.set(doc(db, 'practiceLogs', logId), {
          runnerId: entry.runner.uid,
          runnerName: entry.runner.displayName,
          squad: entry.runner.squad,
          date: today,
          completed: true,
          distance: entry.distance,
          durationMinutes: entry.durationMinutes,
          practiceTime: entry.practiceTime,
          sessionType: entry.sessionType,
          notes: entry.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await logBatch.commit();
      showToast('Sample Al Furqan squad loaded');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'runners / practiceLogs');
    }
  };

  const openPracticeSheet = (
    runner: Runner,
    existingLog: PracticeLog | null,
    dateOverride?: string
  ) => {
    setSheetRunner(runner);
    setSheetExistingLog(existingLog);
    setSheetDate(dateOverride || selectedDate);
    setSheetOpen(true);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-sm font-medium text-slate-500">
          Loading Al Furqan Racing Practice...
        </div>
      </div>
    );
  }

  if (!user) {
    return <SignInScreen />;
  }

  // Firestore rules require verified email addresses. Avoid leaving users on
  // an endless roster-loading screen when their account is not verified.
  if (!emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <section className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
          <h1 className="font-display text-lg font-bold text-slate-900">
            Verify your Google account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Al Furqan Racing Practice requires a verified email address before
            you can view the roster or save practice records. Please use a
            verified Google account, then sign in again.
          </p>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="mt-5 min-h-[44px] rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Sign out
          </button>
        </section>
      </div>
    );
  }

  const today = getTodayDateString();
  const myTodayLog =
    selectedDate === today && currentRunner
      ? logsForDate.find((l) => l.runnerId === currentRunner.uid) || null
      : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Compact Top App Bar (48px mobile, 56px desktop) */}
      <header className="sticky top-0 z-30 h-12 lg:h-14 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-6">
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Al Furqan Racing
          </span>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Desktop navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'history', label: 'My History' },
                { id: 'roster', label: 'Roster' },
              ] as Array<{ id: AppTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'text-emerald-700 border-emerald-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {currentRunner ? (
              <button
                type="button"
                onClick={() => {
                  const logForSelected =
                    logsForDate.find((l) => l.runnerId === currentRunner.uid) || null;
                  openPracticeSheet(currentRunner, logForSelected, selectedDate);
                }}
                className="min-h-[36px] lg:min-h-[40px] px-3.5 lg:px-4 inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{myTodayLog ? 'Edit Today' : 'Tick Practice'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10">
        {!runnersLoaded ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading Al Furqan roster...
          </div>
        ) : !currentRunner ? (
          <JoinRosterCard
            defaultName={user.displayName || 'Al Furqan Runner'}
            isAdmin={isAdmin}
            onClaimByCode={handleClaimByCode}
            onSelfJoin={handleSelfJoin}
            onEnterAsCoach={handleEnterAsCoach}
          />
        ) : (
          <>
            {isPreviewingStudent && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm">
                  Viewing as{' '}
                  <strong className="font-mono">{currentRunner.runnerCode}</strong>{' '}
                  ({currentRunner.displayName})
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewRunnerId(null)}
                  className="min-h-[36px] px-3 bg-white text-slate-900 text-xs font-semibold rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  Return to Coach
                </button>
              </div>
            )}

            {activeTab === 'today' && (
              <div className="space-y-5">
                <PWAInstallButton variant="card" />
                <TodayBoardView
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  runners={runners}
                  logsForDate={logsForDate}
                  currentUid={currentRunner.uid}
                  isAdmin={isAdmin}
                  loadingLogs={loadingLogs}
                  onTickRunner={(runner, log) =>
                    openPracticeSheet(runner, log, selectedDate)
                  }
                />
              </div>
            )}

            {activeTab === 'history' && (
              <HistoryView
                currentRunner={currentRunner}
                onEditLog={(runner, log) =>
                  openPracticeSheet(runner, log, log.date)
                }
                onLogToday={() => {
                  const todayLog =
                    selectedDate === today
                      ? logsForDate.find((l) => l.runnerId === currentRunner.uid) || null
                      : null;
                  openPracticeSheet(currentRunner, todayLog, today);
                }}
              />
            )}

            {activeTab === 'roster' && (
              <div className="space-y-5">
                <RosterView
                  runners={runners}
                  currentRunner={currentRunner}
                  isAdmin={isAdmin}
                  isPreviewingStudent={isPreviewingStudent}
                  onUpdateProfile={handleUpdateProfile}
                  onAdminAddRunner={handleAdminAddRunner}
                  onAdminUnlinkRunner={handleAdminUnlinkRunner}
                  onAdminRemoveRunner={handleAdminRemoveRunner}
                  onAdminSeedSquad={handleAdminSeedSquad}
                  onSwitchRunnerPreview={(runner) => {
                    setPreviewRunnerId(runner ? runner.uid : null);
                    if (runner) {
                      setActiveTab('today');
                      showToast(`Viewing as ${runner.runnerCode} (${runner.displayName})`);
                    }
                  }}
                  onSwitchRunnerByCode={handleClaimByCode}
                  onShareApp={handleShareApp}
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => signOut(auth)}
                    className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      {currentRunner && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3 items-center"
        >
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`h-full flex flex-col items-center justify-center transition-colors ${
              activeTab === 'today' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <CalendarCheck2 className="w-5 h-5" />
            <span className="text-[11px] font-semibold tracking-tight mt-0.5">
              Today
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`h-full flex flex-col items-center justify-center transition-colors ${
              activeTab === 'history' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[11px] font-semibold tracking-tight mt-0.5">
              History
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('roster')}
            className={`h-full flex flex-col items-center justify-center transition-colors ${
              activeTab === 'roster' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="text-[11px] font-semibold tracking-tight mt-0.5">
              Roster
            </span>
          </button>
        </nav>
      )}

      {/* Tick / Edit Racing Practice Bottom Sheet */}
      <PracticeSheet
        isOpen={sheetOpen}
        targetRunner={sheetRunner}
        targetDate={sheetDate}
        existingLog={sheetExistingLog}
        onClose={() => {
          setSheetOpen(false);
          setSheetRunner(null);
          setSheetExistingLog(null);
        }}
        onSave={handleSavePractice}
        onDelete={handleDeletePractice}
      />

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
