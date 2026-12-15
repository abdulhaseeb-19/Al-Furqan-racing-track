import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, Trash2, X } from 'lucide-react';
import {
  DISTANCE_PRESETS,
  DURATION_PRESETS,
  PracticeLog,
  Runner,
  SESSION_TYPES,
  SessionType,
} from '../types/racing';
import {
  formatReadableDate,
  getCurrentTimeString,
  getTodayDateString,
} from '../utils/dates';

interface PracticeSheetProps {
  isOpen: boolean;
  targetRunner: Runner | null;
  targetDate: string;
  existingLog: PracticeLog | null;
  onClose: () => void;
  onSave: (payload: {
    runner: Runner;
    date: string;
    distance: string;
    durationMinutes: number;
    practiceTime: string;
    sessionType: SessionType;
    notes: string;
    isUpdate: boolean;
  }) => Promise<void>;
  onDelete: (log: PracticeLog) => Promise<void>;
}

export default function PracticeSheet({
  isOpen,
  targetRunner,
  targetDate,
  existingLog,
  onClose,
  onSave,
  onDelete,
}: PracticeSheetProps) {
  const [distance, setDistance] = useState('3 km');
  const [durationMinutes, setDurationMinutes] = useState('25');
  const [practiceTime, setPracticeTime] = useState(getCurrentTimeString());
  const [sessionType, setSessionType] = useState<SessionType>('Morning Run');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Live Track Stopwatch state
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setTimerRunning(false);
      return;
    }
    if (existingLog) {
      setDistance(existingLog.distance);
      setDurationMinutes(String(existingLog.durationMinutes));
      setPracticeTime(existingLog.practiceTime);
      setSessionType(existingLog.sessionType);
      setNotes(existingLog.notes || '');
    } else {
      setDistance('3 km');
      setDurationMinutes('25');
      setPracticeTime(getCurrentTimeString());
      const hour = new Date().getHours();
      setSessionType(hour >= 15 ? 'Evening Practice' : 'Morning Run');
      setNotes('');
    }
    setElapsedSeconds(0);
    setTimerRunning(false);
    setError('');
  }, [isOpen, existingLog]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !targetRunner) return null;

  const formatStopwatch = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleApplyTimer = () => {
    setTimerRunning(false);
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    setDurationMinutes(String(mins));
    setPracticeTime(getCurrentTimeString());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDist = distance.trim();
    const mins = Number(durationMinutes);

    if (!trimmedDist || trimmedDist.length > 30) {
      setError('Enter distance or laps (e.g., 3 km or 8 laps).');
      return;
    }
    if (!durationMinutes || Number.isNaN(mins) || mins < 1 || mins > 360) {
      setError('Duration must be between 1 and 360 minutes.');
      return;
    }
    if (!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(practiceTime)) {
      setError('Select a valid practice time.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        runner: targetRunner,
        date: targetDate,
        distance: trimmedDist,
        durationMinutes: Math.round(mins),
        practiceTime,
        sessionType,
        notes: notes.trim().slice(0, 140),
        isUpdate: Boolean(existingLog),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save practice log.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!existingLog) return;
    setSaving(true);
    setError('');
    try {
      await onDelete(existingLog);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove entry.');
    } finally {
      setSaving(false);
    }
  };

  const isToday = targetDate === getTodayDateString();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Drag handle affordance on mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 bg-slate-300 rounded-full" />
        </div>

        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="practice-sheet-title"
              className="font-display text-base font-bold text-slate-900 truncate"
            >
              {existingLog ? 'Edit Racing Check-In' : 'Tick Daily Racing Done'}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {targetRunner.displayName} · {formatReadableDate(targetDate)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Optional Live Track Stopwatch for Today */}
          {!existingLog && isToday && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Timer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Live Track Timer
                  </div>
                  <div className="text-lg font-mono tabular-nums font-bold text-slate-900 leading-tight">
                    {formatStopwatch(elapsedSeconds)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className={`min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl transition-colors ${
                    timerRunning
                      ? 'bg-amber-600 text-white hover:bg-amber-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{elapsedSeconds > 0 ? 'Resume' : 'Start'}</span>
                    </>
                  )}
                </button>

                {elapsedSeconds > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleApplyTimer}
                      className="min-h-[38px] px-2.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors whitespace-nowrap"
                    >
                      Use
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setElapsedSeconds(0);
                      }}
                      aria-label="Reset timer"
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-xl"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Distance / Kitni ki */}
          <div>
            <label
              htmlFor="sheet-distance"
              className="block text-xs font-semibold text-slate-700 mb-2"
            >
              How much did you race? (Distance / Laps)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {DISTANCE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDistance(preset)}
                  className={`min-h-[38px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    distance === preset
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="sheet-distance"
              type="text"
              maxLength={30}
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              placeholder="e.g., 2.5 km, 10 laps, 400m × 5"
              className="w-full min-h-[44px] px-3.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>

          {/* Duration & Time Practiced */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sheet-duration"
                className="block text-xs font-semibold text-slate-700 mb-2"
              >
                Duration (Minutes)
              </label>
              <div className="flex items-center gap-1.5 mb-2">
                {DURATION_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(String(mins))}
                    className={`min-h-[36px] flex-1 text-xs font-mono font-medium rounded-lg border transition-colors ${
                      Number(durationMinutes) === mins
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
              <input
                id="sheet-duration"
                type="number"
                min={1}
                max={360}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="sheet-time"
                className="block text-xs font-semibold text-slate-700 mb-2"
              >
                Time of Practice
              </label>
              <p className="text-[11px] text-slate-500 mb-2">
                Exact time when you ran
              </p>
              <input
                id="sheet-time"
                type="time"
                value={practiceTime}
                onChange={(e) => setPracticeTime(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>
          </div>

          {/* Session Type */}
          <div>
            <label
              htmlFor="sheet-session"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Session Type
            </label>
            <select
              id="sheet-session"
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value as SessionType)}
              className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            >
              {SESSION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="sheet-notes"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Notes (optional)
            </label>
            <input
              id="sheet-notes"
              type="text"
              maxLength={140}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pace, weather, or track condition"
              className="w-full min-h-[44px] px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>

          {/* Sticky Bottom Actions */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 border-t border-slate-100">
            {existingLog ? (
              <button
                type="button"
                onClick={handleRemove}
                disabled={saving}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Un-tick Entry</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none min-h-[48px] px-4 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 sm:flex-none min-h-[48px] px-6 text-sm font-semibold text-white bg-emerald-700 rounded-xl hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {saving
                  ? 'Saving...'
                  : existingLog
                    ? 'Save Changes'
                    : 'Confirm Practice Done'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
