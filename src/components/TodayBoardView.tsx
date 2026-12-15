import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Pencil, Search } from 'lucide-react';
import { PracticeLog, Runner } from '../types/racing';
import {
  formatReadableDate,
  formatTime12Hour,
  getLastNDaysScroller,
} from '../utils/dates';

interface TodayBoardViewProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  runners: Runner[];
  logsForDate: PracticeLog[];
  currentUid: string;
  isAdmin: boolean;
  loadingLogs: boolean;
  onTickRunner: (runner: Runner, existingLog: PracticeLog | null) => void;
}

type StatusFilter = 'all' | 'done' | 'pending';

export default function TodayBoardView({
  selectedDate,
  onSelectDate,
  runners,
  logsForDate,
  currentUid,
  isAdmin,
  loadingLogs,
  onTickRunner,
}: TodayBoardViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [squadFilter, setSquadFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const dateScroller = useMemo(() => getLastNDaysScroller(7), []);

  const logByRunnerId = useMemo(() => {
    const map = new Map<string, PracticeLog>();
    for (const log of logsForDate) {
      map.set(log.runnerId, log);
    }
    return map;
  }, [logsForDate]);

  const squads = useMemo(() => {
    const set = new Set<string>();
    for (const r of runners) {
      if (r.squad) set.add(r.squad);
    }
    return Array.from(set).sort();
  }, [runners]);

  const combinedRows = useMemo(() => {
    return runners
      .map((runner) => ({
        runner,
        log: logByRunnerId.get(runner.uid) || null,
      }))
      .sort((a, b) => {
        // Current user first, then completed, then alphabetical
        if (a.runner.uid === currentUid && b.runner.uid !== currentUid) return -1;
        if (b.runner.uid === currentUid && a.runner.uid !== currentUid) return 1;
        if (Boolean(a.log) !== Boolean(b.log)) return a.log ? -1 : 1;
        return a.runner.displayName.localeCompare(b.runner.displayName);
      });
  }, [runners, logByRunnerId, currentUid]);

  const stats = useMemo(() => {
    const total = combinedRows.length;
    const done = combinedRows.filter((r) => r.log !== null).length;
    const pending = total - done;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pending, pct };
  }, [combinedRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedRows.filter(({ runner, log }) => {
      if (statusFilter === 'done' && !log) return false;
      if (statusFilter === 'pending' && log) return false;
      if (squadFilter !== 'all' && runner.squad !== squadFilter) return false;
      if (q) {
        const hitName = runner.displayName.toLowerCase().includes(q);
        const hitSquad = runner.squad.toLowerCase().includes(q);
        const hitCode = (runner.runnerCode || '').toLowerCase().includes(q);
        if (!hitName && !hitSquad && !hitCode) return false;
      }
      return true;
    });
  }, [combinedRows, statusFilter, squadFilter, searchQuery]);

  const myRunner = runners.find((r) => r.uid === currentUid) || null;
  const myLog = myRunner ? logByRunnerId.get(myRunner.uid) || null : null;

  // SVG Ring math
  const ringSize = 56;
  const strokeWidth = 5;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (stats.pct / 100) * circumference;

  return (
    <div className="space-y-5">
      {/* Horizontal Date Scroller */}
      <section aria-label="Select date" className="-mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {dateScroller.map((d) => {
            const isSelected = d.date === selectedDate;
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDate(d.date)}
                className={`min-h-[48px] min-w-[56px] px-3 py-1.5 rounded-2xl flex flex-col items-center justify-center transition-colors shrink-0 ${
                  isSelected
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    isSelected ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {d.isToday ? 'Today' : d.weekdayShort}
                </span>
                <span className="text-sm font-mono tabular-nums font-bold mt-0.5">
                  {d.dayNumber}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top Summary Strip */}
      <section
        aria-label="Daily summary"
        className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
      >
        {/* Completed Ring Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Completed ({formatReadableDate(selectedDate)})
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {stats.done}
              <span className="text-sm font-normal text-slate-400">
                /{stats.total}
              </span>
            </div>
            <div className="text-xs font-medium text-emerald-700 mt-0.5">
              Done today
            </div>
          </div>

          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg
              width={ringSize}
              height={ringSize}
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#047857"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute text-xs font-mono tabular-nums font-bold text-slate-800">
              {stats.pct}%
            </span>
          </div>
        </div>

        {/* Pending Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-500">Not Done Yet</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {stats.pending}
          </div>
          <div className="text-xs font-medium text-amber-700 mt-0.5">
            {stats.pending === 0 && stats.total > 0
              ? 'Everyone completed'
              : 'Waiting to tick'}
          </div>
        </div>

        {/* My Status Quick Action Card */}
        <div className="col-span-2 lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-500">Your Status</div>
            {myLog ? (
              <>
                <div className="mt-1 text-base font-bold text-emerald-700 truncate">
                  Done · {myLog.distance}
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {formatTime12Hour(myLog.practiceTime)} · {myLog.durationMinutes} min
                </div>
              </>
            ) : (
              <>
                <div className="mt-1 text-base font-bold text-slate-900">
                  Not logged yet
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Tap to record your run
                </div>
              </>
            )}
          </div>

          {myRunner && (
            <button
              type="button"
              onClick={() => onTickRunner(myRunner, myLog)}
              className={`min-h-[48px] px-4 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                myLog
                  ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              {myLog ? 'Edit Entry' : 'Tick Done'}
            </button>
          )}
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
            {(
              [
                { id: 'all', label: `All (${stats.total})` },
                { id: 'done', label: `Done (${stats.done})` },
                { id: 'pending', label: `Not Yet (${stats.pending})` },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[40px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find runner..."
                aria-label="Search runners"
                className="w-full min-h-[44px] pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            {squads.length > 1 && (
              <select
                aria-label="Filter by squad"
                value={squadFilter}
                onChange={(e) => setSquadFilter(e.target.value)}
                className="min-h-[44px] px-3 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-emerald-700"
              >
                <option value="all">All Squads</option>
                {squads.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </section>

      {/* Shared Live Completion Board */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
            Al Furqan Live Roster · {formatReadableDate(selectedDate)}
          </h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredRows.length} shown
          </span>
        </div>

        {loadingLogs ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 animate-pulse" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 bg-slate-100 rounded animate-pulse" />
                    <div className="h-3 w-44 bg-slate-100 rounded animate-pulse" />
                  </div>
                </div>
                <div className="h-4 w-14 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No runners match this filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRows.map(({ runner, log }) => {
              const isMe = runner.uid === currentUid;
              const canManage = isMe || isAdmin;

              return (
                <div
                  key={runner.uid}
                  className="px-4 sm:px-5 py-3.5 min-h-[64px] flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        log
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {log ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Clock className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {runner.displayName}
                        {isMe && (
                          <span className="ml-1.5 text-xs font-normal text-slate-500">
                            (You)
                          </span>
                        )}
                      </div>

                      {log ? (
                        <div className="mt-0.5 text-xs text-slate-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="font-mono text-slate-500">
                            {runner.runnerCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-700">Done</span>
                          <span aria-hidden="true">·</span>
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
                          <span className="text-slate-500">{log.sessionType}</span>
                        </div>
                      ) : (
                        <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
                          <span className="font-mono text-slate-500">
                            {runner.runnerCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-amber-700">Not Yet</span>
                          <span aria-hidden="true">·</span>
                          <span>{runner.squad}</span>
                        </div>
                      )}

                      {log && log.notes && (
                        <div className="mt-1 text-xs text-slate-500 truncate max-w-md">
                          {log.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {canManage ? (
                      log ? (
                        <button
                          type="button"
                          onClick={() => onTickRunner(runner, log)}
                          aria-label={`Edit practice for ${runner.displayName}`}
                          className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onTickRunner(runner, null)}
                          className="min-h-[44px] px-3.5 inline-flex items-center justify-center text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap"
                        >
                          Tick Done
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                        {runner.squad}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
