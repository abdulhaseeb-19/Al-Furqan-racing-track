import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Check, CheckCircle2, Pencil } from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { PracticeLog, Runner } from '../types/racing';
import {
  formatReadableDate,
  formatTime12Hour,
  getLastNDaysScroller,
  getTodayDateString,
  offsetDateString,
} from '../utils/dates';

interface HistoryViewProps {
  currentRunner: Runner;
  onEditLog: (runner: Runner, log: PracticeLog) => void;
  onLogToday: () => void;
}

export default function HistoryView({
  currentRunner,
  onEditLog,
  onLogToday,
}: HistoryViewProps) {
  const [myLogs, setMyLogs] = useState<PracticeLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'practiceLogs';
    const q = query(
      collection(db, path),
      where('runnerId', '==', currentRunner.uid),
      where('completed', '==', true),
      limit(30)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: PracticeLog[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<PracticeLog, 'id'>),
        }));
        rows.sort((a, b) => b.date.localeCompare(a.date));
        setMyLogs(rows);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [currentRunner.uid]);

  const completedDatesSet = useMemo(
    () => new Set(myLogs.map((l) => l.date)),
    [myLogs]
  );

  const last7Days = useMemo(() => getLastNDaysScroller(7), [myLogs]);

  const currentStreak = useMemo(() => {
    let streak = 0;
    const today = getTodayDateString();
    const startOffset = completedDatesSet.has(today) ? 0 : 1;

    for (let i = startOffset; i < 30; i++) {
      const d = offsetDateString(i);
      if (completedDatesSet.has(d)) {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }, [completedDatesSet]);

  const totalMinutes = useMemo(
    () => myLogs.reduce((sum, l) => sum + (l.durationMinutes || 0), 0),
    [myLogs]
  );

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">Sessions</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {myLogs.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {currentRunner.displayName}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">Streak</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700 font-mono tabular-nums">
            {currentStreak}
            <span className="text-xs font-normal text-slate-500 ml-1">days</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Consecutive</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">Total Time</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {totalMinutes}
            <span className="text-xs font-normal text-slate-500 ml-1">m</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Last 30 logs</div>
        </div>
      </section>

      {/* 7-Day Consistency Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Last 7 Days Check-In Strip
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {last7Days.filter((d) => completedDatesSet.has(d.date)).length}/7 days
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {last7Days.map((day) => {
            const done = completedDatesSet.has(day.date);
            return (
              <div
                key={day.date}
                className={`py-2.5 rounded-xl border flex flex-col items-center justify-center ${
                  done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <span className="text-[10px] font-semibold uppercase">
                  {day.isToday ? 'Today' : day.weekdayShort}
                </span>
                <span className="mt-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold">
                  {done ? <Check className="w-4 h-4 text-emerald-700" /> : day.dayNumber}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
            Your Racing Practice History
          </h2>
          <button
            type="button"
            onClick={onLogToday}
            className="min-h-[40px] px-3.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors whitespace-nowrap"
          >
            + Log Today
          </button>
        </div>

        {loading ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Loading history...
          </div>
        ) : myLogs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              You haven&apos;t ticked any racing sessions yet.
            </p>
            <button
              type="button"
              onClick={onLogToday}
              className="mt-4 min-h-[44px] px-5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              Tick Today&apos;s Practice
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {formatReadableDate(log.date)}
                      <span className="ml-2 text-xs font-mono font-normal text-slate-400 tabular-nums">
                        {log.date}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="font-mono tabular-nums font-medium text-slate-800">
                        {log.distance}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {log.durationMinutes} min
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTime12Hour(log.practiceTime)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{log.sessionType}</span>
                    </div>
                    {log.notes && (
                      <div className="text-xs text-slate-500 mt-1 truncate">
                        {log.notes}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onEditLog(currentRunner, log)}
                  aria-label={`Edit entry for ${log.date}`}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
