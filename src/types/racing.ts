import { Timestamp } from 'firebase/firestore';

export type SessionType =
  | 'Morning Run'
  | 'Sprint Drills'
  | 'Track Laps'
  | 'Endurance'
  | 'Evening Practice';

export type AppTab = 'today' | 'history' | 'roster';

export type RunnerRole = 'coach' | 'runner';

export interface Runner {
  uid: string;
  runnerCode: string;
  claimedUid: string;
  role: RunnerRole;
  displayName: string;
  squad: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PracticeLog {
  id: string;
  runnerId: string;
  runnerName: string;
  squad: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  distance: string;
  durationMinutes: number;
  practiceTime: string; // HH:mm
  sessionType: SessionType;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const SESSION_TYPES: SessionType[] = [
  'Morning Run',
  'Sprint Drills',
  'Track Laps',
  'Endurance',
  'Evening Practice',
];

export const SQUAD_OPTIONS: string[] = [
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Senior Squad',
  'Track Team',
  'Coach / Staff',
];

export const DISTANCE_PRESETS: string[] = [
  '1.5 km',
  '3 km',
  '5 km',
  '8 laps',
  '12 laps',
  '400m × 6',
];

export const DURATION_PRESETS: number[] = [15, 25, 40, 60];

export const ADMIN_EMAIL = 'khaskhalihaseeb1@gmail.com';
export const COACH_CODE = 'AFQ-COACH';

export function getNextRunnerCode(existingRunners: Runner[]): string {
  let maxNum = 100;
  for (const r of existingRunners) {
    const match = /^AFQ-(\d+)$/.exec(r.runnerCode || '');
    if (match) {
      const n = Number(match[1]);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `AFQ-${maxNum + 1}`;
}

export function normalizeRunnerCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}
