import { SPRINT_DAYS } from '../data/sprintData';
import type { DayProgress, RoutineBlockId, SprintState } from '../types/sprint';

export const STORAGE_KEY = 'ipmc-21-day-sprint-hub-v1';

export function createEmptyDayProgress(): DayProgress {
  return {
    completedTaskIds: [],
    deliverableStatus: 'not_started',
    notes: '',
    notesUpdatedAt: null,
    loggedMinutes: {
      planning: 0,
      development: 0,
      testing: 0,
    },
  };
}

export function createInitialSprintState(): SprintState {
  const days: Record<number, DayProgress> = {};
  for (const d of SPRINT_DAYS) {
    days[d.day] = createEmptyDayProgress();
  }
  return {
    version: 1,
    days,
    checkedInputIds: [],
    checkedOutcomeIds: [],
    audioSettings: {
      enabled: true,
      volume: 70,
    },
    lastActiveDay: 1,
    updatedAt: new Date().toISOString(),
  };
}

export function hydrateSprintState(raw: unknown): SprintState {
  const fallback = createInitialSprintState();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const parsed = raw as Partial<SprintState>;
  const days: Record<number, DayProgress> = {};

  for (const d of SPRINT_DAYS) {
    const incoming = parsed.days?.[d.day];
    if (incoming && typeof incoming === 'object') {
      const validIds = new Set(d.tasks.map((t) => t.id));
      const completedTaskIds = Array.isArray(incoming.completedTaskIds)
        ? incoming.completedTaskIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
        : [];
      const status = incoming.deliverableStatus;
      const deliverableStatus =
        status === 'not_started' || status === 'in_progress' || status === 'done'
          ? status
          : 'not_started';
      const minutes = incoming.loggedMinutes;
      days[d.day] = {
        completedTaskIds,
        deliverableStatus,
        notes: typeof incoming.notes === 'string' ? incoming.notes : '',
        notesUpdatedAt: typeof incoming.notesUpdatedAt === 'string' ? incoming.notesUpdatedAt : null,
        loggedMinutes: {
          planning: typeof minutes?.planning === 'number' && Number.isFinite(minutes.planning) && minutes.planning >= 0 ? Math.min(600, Math.round(minutes.planning)) : 0,
          development: typeof minutes?.development === 'number' && Number.isFinite(minutes.development) && minutes.development >= 0 ? Math.min(600, Math.round(minutes.development)) : 0,
          testing: typeof minutes?.testing === 'number' && Number.isFinite(minutes.testing) && minutes.testing >= 0 ? Math.min(600, Math.round(minutes.testing)) : 0,
        },
      };
    } else {
      days[d.day] = createEmptyDayProgress();
    }
  }

  const rawVolume = parsed.audioSettings?.volume;
  const volume =
    typeof rawVolume === 'number' && Number.isFinite(rawVolume)
      ? Math.max(0, Math.min(100, Math.round(rawVolume)))
      : 70;

  const rawLastDay = parsed.lastActiveDay;
  const lastActiveDay =
    typeof rawLastDay === 'number' && rawLastDay >= 1 && rawLastDay <= SPRINT_DAYS.length
      ? Math.round(rawLastDay)
      : 1;

  return {
    version: 1,
    days,
    checkedInputIds: Array.isArray(parsed.checkedInputIds)
      ? parsed.checkedInputIds.filter((id): id is string => typeof id === 'string')
      : [],
    checkedOutcomeIds: Array.isArray(parsed.checkedOutcomeIds)
      ? parsed.checkedOutcomeIds.filter((id): id is string => typeof id === 'string')
      : [],
    audioSettings: {
      enabled: typeof parsed.audioSettings?.enabled === 'boolean' ? parsed.audioSettings.enabled : true,
      volume,
    },
    lastActiveDay,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
  };
}

export function loadSprintState(): SprintState {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) return createInitialSprintState();
    return hydrateSprintState(JSON.parse(serialized));
  } catch {
    return createInitialSprintState();
  }
}

export function saveSprintState(state: SprintState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function isDayCompleted(dayNumber: number, progress: DayProgress | undefined): boolean {
  if (!progress) return false;
  const day = SPRINT_DAYS.find((d) => d.day === dayNumber);
  if (!day) return false;
  return progress.deliverableStatus === 'done';
}

export interface SprintSummaryStats {
  completedDays: number;
  inProgressDays: number;
  completionPercent: number;
  completedTasks: number;
  totalTasks: number;
  loggedMinutesTotal: number;
  loggedMinutesByBlock: Record<RoutineBlockId, number>;
  notesCount: number;
}

export function computeSprintStats(state: SprintState): SprintSummaryStats {
  let completedDays = 0;
  let inProgressDays = 0;
  let completedTasks = 0;
  let totalTasks = 0;
  let notesCount = 0;
  const loggedMinutesByBlock: Record<RoutineBlockId, number> = {
    planning: 0,
    development: 0,
    testing: 0,
  };

  for (const day of SPRINT_DAYS) {
    const p = state.days[day.day] ?? createEmptyDayProgress();
    totalTasks += day.tasks.length;
    completedTasks += p.completedTaskIds.length;

    if (p.deliverableStatus === 'done') {
      completedDays += 1;
    } else if (p.deliverableStatus === 'in_progress' || p.completedTaskIds.length > 0) {
      inProgressDays += 1;
    }

    if (p.notes.trim().length > 0) {
      notesCount += 1;
    }

    loggedMinutesByBlock.planning += p.loggedMinutes.planning;
    loggedMinutesByBlock.development += p.loggedMinutes.development;
    loggedMinutesByBlock.testing += p.loggedMinutes.testing;
  }

  const loggedMinutesTotal =
    loggedMinutesByBlock.planning +
    loggedMinutesByBlock.development +
    loggedMinutesByBlock.testing;

  return {
    completedDays,
    inProgressDays,
    completionPercent: Math.round((completedDays / SPRINT_DAYS.length) * 100),
    completedTasks,
    totalTasks,
    loggedMinutesTotal,
    loggedMinutesByBlock,
    notesCount,
  };
}

export function formatMinutesAsHours(minutes: number): string {
  const hours = minutes / 60;
  if (minutes === 0) return '0h';
  if (Number.isInteger(hours)) return `${hours}h`;
  return `${hours.toFixed(1)}h`;
}

export function formatRelativeTimestamp(iso: string | null): string {
  if (!iso) return 'Not saved yet';
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Saved locally';
  }
}
