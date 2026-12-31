export type NavSection = 'overview' | 'roadmap' | 'timer' | 'blueprint' | 'settings';

export type DeliverableStatus = 'not_started' | 'in_progress' | 'done';

export type RoutineBlockId = 'planning' | 'development' | 'testing';

export type PhaseId = 1 | 2 | 3;

export interface RoutineBlockMeta {
  id: RoutineBlockId;
  label: string;
  shortLabel: string;
  minutes: number;
  sprintTargetHours: number;
  description: string;
  chimeNotes: number[];
}

export interface SprintTask {
  id: string;
  label: string;
}

export interface SprintDay {
  day: number;
  phase: PhaseId;
  title: string;
  shortTitle: string;
  hours: number;
  deliverable: string;
  focusSummary: string;
  tasks: SprintTask[];
}

export interface SprintPhase {
  id: PhaseId;
  weekLabel: string;
  shortLabel: string;
  title: string;
  dayRange: string;
  totalHours: number;
  goal: string;
  completionCondition: string;
  milestone: string;
}

export interface DayProgress {
  completedTaskIds: string[];
  deliverableStatus: DeliverableStatus;
  notes: string;
  notesUpdatedAt: string | null;
  loggedMinutes: Record<RoutineBlockId, number>;
}

export interface AudioSettings {
  enabled: boolean;
  volume: number; // 0 to 100
}

export interface SprintState {
  version: number;
  days: Record<number, DayProgress>;
  checkedInputIds: string[];
  checkedOutcomeIds: string[];
  audioSettings: AudioSettings;
  lastActiveDay: number;
  updatedAt: string;
}

export interface AuditInputItem {
  id: string;
  category: string;
  title: string;
  description: string;
}

export interface SprintOutcomeItem {
  id: string;
  label: string;
}
