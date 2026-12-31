import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Menu } from 'lucide-react';
import { BlueprintView } from './components/BlueprintView';
import { OverviewView } from './components/OverviewView';
import { RoadmapView } from './components/RoadmapView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TimerView } from './components/TimerView';
import { ROUTINE_BLOCKS, SPRINT_DAYS } from './data/sprintData';
import type {
  AudioSettings,
  DeliverableStatus,
  NavSection,
  PhaseId,
  RoutineBlockId,
  SprintState,
} from './types/sprint';
import { playBlockChime } from './utils/audio';
import { generateMarkdownReport, triggerFileDownload } from './utils/report';
import {
  computeSprintStats,
  createEmptyDayProgress,
  createInitialSprintState,
  loadSprintState,
  saveSprintState,
} from './utils/storage';

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Overview',
  roadmap: '21-Day Roadmap',
  timer: 'Routine Timer',
  blueprint: 'Scope & Blueprint',
  settings: 'Export & Settings',
};

function getBlockMinutes(blockId: RoutineBlockId): number {
  return ROUTINE_BLOCKS.find((b) => b.id === blockId)?.minutes ?? 30;
}

function formatShortClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [state, setState] = useState<SprintState>(() => loadSprintState());
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedDay, setSelectedDay] = useState<number>(state.lastActiveDay);
  const [selectedPhase, setSelectedPhase] = useState<PhaseId | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Lifted Routine Timer state so it keeps running across views
  const [timerBlockId, setTimerBlockId] = useState<RoutineBlockId>('planning');
  const [timerDayNumber, setTimerDayNumber] = useState<number>(state.lastActiveDay);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    getBlockMinutes('planning') * 60
  );
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);

  // Keep latest values accessible inside interval completion callback
  const audioRef = useRef(state.audioSettings);
  audioRef.current = state.audioSettings;
  const timerMetaRef = useRef({ blockId: timerBlockId, dayNumber: timerDayNumber });
  timerMetaRef.current = { blockId: timerBlockId, dayNumber: timerDayNumber };

  // Persist every state change to browser localStorage
  useEffect(() => {
    saveSprintState(state);
  }, [state]);

  const stats = useMemo(() => computeSprintStats(state), [state]);

  const logMinutesToDay = useCallback(
    (dayNumber: number, blockId: RoutineBlockId, deltaMinutes: number) => {
      setState((prev) => {
        const current = prev.days[dayNumber] ?? createEmptyDayProgress();
        const nextMinutes = Math.max(
          0,
          Math.min(600, current.loggedMinutes[blockId] + deltaMinutes)
        );
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...current,
              loggedMinutes: {
                ...current.loggedMinutes,
                [blockId]: nextMinutes,
              },
            },
          },
          updatedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  // Countdown tick effect
  useEffect(() => {
    if (!isTimerRunning) return;

    const timerId = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsTimerRunning(false);
          const { blockId, dayNumber } = timerMetaRef.current;
          const meta =
            ROUTINE_BLOCKS.find((b) => b.id === blockId) ?? ROUTINE_BLOCKS[0];

          // Automatically record completed routine block minutes
          logMinutesToDay(dayNumber, blockId, meta.minutes);

          if (audioRef.current.enabled && audioRef.current.volume > 0) {
            playBlockChime(blockId, audioRef.current.volume);
          }

          setCompletionMessage(
            `${meta.label} complete (${meta.minutes} min logged to Day ${dayNumber}).`
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isTimerRunning, logMinutesToDay]);

  const handleSelectDay = useCallback((dayNumber: number) => {
    setSelectedDay(dayNumber);
    setState((prev) => ({ ...prev, lastActiveDay: dayNumber }));
  }, []);

  const handleOpenDayFromOverview = useCallback(
    (dayNumber: number) => {
      const target = SPRINT_DAYS.find((d) => d.day === dayNumber);
      if (target) {
        setSelectedPhase('all');
        handleSelectDay(target.day);
        setActiveSection('roadmap');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [handleSelectDay]
  );

  const handleOpenPhaseFromOverview = useCallback(
    (phaseId: PhaseId) => {
      const firstInPhase = SPRINT_DAYS.find((d) => d.phase === phaseId);
      setSelectedPhase(phaseId);
      if (firstInPhase) {
        handleSelectDay(firstInPhase.day);
      }
      setActiveSection('roadmap');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleSelectDay]
  );

  const handleToggleTask = useCallback((dayNumber: number, taskId: string) => {
    setState((prev) => {
      const current = prev.days[dayNumber] ?? createEmptyDayProgress();
      const exists = current.completedTaskIds.includes(taskId);
      const nextIds = exists
        ? current.completedTaskIds.filter((id) => id !== taskId)
        : [...current.completedTaskIds, taskId];
      // Promote untouched day to in_progress when checking first task
      const nextStatus: DeliverableStatus =
        !exists && current.deliverableStatus === 'not_started'
          ? 'in_progress'
          : current.deliverableStatus;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: {
            ...current,
            completedTaskIds: nextIds,
            deliverableStatus: nextStatus,
          },
        },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const handleSetDeliverableStatus = useCallback(
    (dayNumber: number, status: DeliverableStatus) => {
      setState((prev) => {
        const current = prev.days[dayNumber] ?? createEmptyDayProgress();
        return {
          ...prev,
          days: {
            ...prev.days,
            [dayNumber]: {
              ...current,
              deliverableStatus: status,
            },
          },
          updatedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  const handleUpdateNotes = useCallback((dayNumber: number, notes: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const current = prev.days[dayNumber] ?? createEmptyDayProgress();
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: {
            ...current,
            notes,
            notesUpdatedAt: now,
          },
        },
        updatedAt: now,
      };
    });
  }, []);

  const handleToggleInput = useCallback((inputId: string) => {
    setState((prev) => {
      const exists = prev.checkedInputIds.includes(inputId);
      return {
        ...prev,
        checkedInputIds: exists
          ? prev.checkedInputIds.filter((id) => id !== inputId)
          : [...prev.checkedInputIds, inputId],
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const handleToggleOutcome = useCallback((outcomeId: string) => {
    setState((prev) => {
      const exists = prev.checkedOutcomeIds.includes(outcomeId);
      return {
        ...prev,
        checkedOutcomeIds: exists
          ? prev.checkedOutcomeIds.filter((id) => id !== outcomeId)
          : [...prev.checkedOutcomeIds, outcomeId],
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const handleSelectTimerBlock = useCallback((blockId: RoutineBlockId) => {
    setIsTimerRunning(false);
    setTimerBlockId(blockId);
    setSecondsRemaining(getBlockMinutes(blockId) * 60);
    setCompletionMessage(null);
  }, []);

  const handleToggleTimerRun = useCallback(() => {
    if (secondsRemaining === 0) {
      setSecondsRemaining(getBlockMinutes(timerBlockId) * 60);
      setCompletionMessage(null);
      setIsTimerRunning(true);
      return;
    }
    setCompletionMessage(null);
    setIsTimerRunning((prev) => !prev);
  }, [secondsRemaining, timerBlockId]);

  const handleResetTimer = useCallback(() => {
    setIsTimerRunning(false);
    setSecondsRemaining(getBlockMinutes(timerBlockId) * 60);
    setCompletionMessage(null);
  }, [timerBlockId]);

  const handleCompleteAndLogBlock = useCallback(() => {
    const meta =
      ROUTINE_BLOCKS.find((b) => b.id === timerBlockId) ?? ROUTINE_BLOCKS[0];
    setIsTimerRunning(false);
    setSecondsRemaining(0);
    logMinutesToDay(timerDayNumber, timerBlockId, meta.minutes);
    if (state.audioSettings.enabled && state.audioSettings.volume > 0) {
      playBlockChime(timerBlockId, state.audioSettings.volume);
    }
    setCompletionMessage(
      `Logged ${meta.minutes} min of ${meta.shortLabel.toLowerCase()} to Day ${timerDayNumber}.`
    );
  }, [logMinutesToDay, state.audioSettings.enabled, state.audioSettings.volume, timerBlockId, timerDayNumber]);

  const handleUpdateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setState((prev) => ({
      ...prev,
      audioSettings: {
        ...prev.audioSettings,
        ...patch,
      },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const handleTestChime = useCallback(() => {
    if (state.audioSettings.volume > 0) {
      playBlockChime(timerBlockId, state.audioSettings.volume);
    }
  }, [state.audioSettings.volume, timerBlockId]);

  const handleStartDayInTimer = useCallback((dayNumber: number) => {
    setTimerDayNumber(dayNumber);
    setActiveSection('timer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickExportReport = useCallback(() => {
    const md = generateMarkdownReport(state);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      md,
      `ipmc-21-day-sprint-report-${dateStamp}.md`,
      'text/markdown;charset=utf-8'
    );
  }, [state]);

  const handleImportState = useCallback((next: SprintState) => {
    setState(next);
    setSelectedDay(next.lastActiveDay);
    setTimerDayNumber(next.lastActiveDay);
  }, []);

  const handleResetAll = useCallback(() => {
    const fresh = createInitialSprintState();
    setState(fresh);
    setSelectedDay(1);
    setTimerDayNumber(1);
    setSelectedPhase('all');
    setIsTimerRunning(false);
    setSecondsRemaining(getBlockMinutes(timerBlockId) * 60);
    setCompletionMessage(null);
  }, [timerBlockId]);

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] text-[#0F172A]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        completedDays={stats.completedDays}
        completionPercent={stats.completionPercent}
        isTimerRunning={isTimerRunning}
        timerDisplay={formatShortClock(secondsRemaining)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (breadcrumb left, 1 primary action right) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E4E7EC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F4F8] hover:text-[#0F172A] shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64748B] whitespace-nowrap hidden sm:inline">
                iPMC
              </span>
              <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#0F172A] truncate">
                {SECTION_LABELS[activeSection]}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={handleQuickExportReport}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#475569]" />
            Export report
          </button>
        </header>

        {/* Main workspace canvas */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeSection === 'overview' && (
            <OverviewView
              state={state}
              onOpenDay={handleOpenDayFromOverview}
              onOpenPhase={handleOpenPhaseFromOverview}
              onToggleOutcome={handleToggleOutcome}
              onStartTimer={() => setActiveSection('timer')}
            />
          )}

          {activeSection === 'roadmap' && (
            <RoadmapView
              state={state}
              selectedDay={selectedDay}
              selectedPhase={selectedPhase}
              onSelectDay={handleSelectDay}
              onSelectPhase={setSelectedPhase}
              onToggleTask={handleToggleTask}
              onSetDeliverableStatus={handleSetDeliverableStatus}
              onUpdateNotes={handleUpdateNotes}
              onLogMinutes={logMinutesToDay}
              onStartDayInTimer={handleStartDayInTimer}
            />
          )}

          {activeSection === 'timer' && (
            <TimerView
              state={state}
              activeBlockId={timerBlockId}
              activeDayNumber={timerDayNumber}
              secondsRemaining={secondsRemaining}
              isRunning={isTimerRunning}
              completionMessage={completionMessage}
              onSelectBlock={handleSelectTimerBlock}
              onSelectDay={setTimerDayNumber}
              onToggleRun={handleToggleTimerRun}
              onReset={handleResetTimer}
              onCompleteAndLog={handleCompleteAndLogBlock}
              onDismissCompletion={() => setCompletionMessage(null)}
              onUpdateAudioSettings={handleUpdateAudioSettings}
              onTestChime={handleTestChime}
              onOpenDayInRoadmap={handleOpenDayFromOverview}
            />
          )}

          {activeSection === 'blueprint' && (
            <BlueprintView
              state={state}
              onToggleInput={handleToggleInput}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              state={state}
              onImportState={handleImportState}
              onResetAll={handleResetAll}
            />
          )}
        </main>

        {/* Quiet footer */}
        <footer className="border-t border-[#E4E7EC] px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748B]">
            <span>iPMC 21-Day Sprint Hub · Saved locally in your browser</span>
            <span>Preserve the foundation. Extend the capabilities. Improve with purpose.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
