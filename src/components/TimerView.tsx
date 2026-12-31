import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROUTINE_BLOCKS, SPRINT_DAYS } from '../data/sprintData';
import type {
  AudioSettings,
  RoutineBlockId,
  SprintState,
} from '../types/sprint';
import { createEmptyDayProgress, formatMinutesAsHours } from '../utils/storage';

interface TimerViewProps {
  state: SprintState;
  activeBlockId: RoutineBlockId;
  activeDayNumber: number;
  secondsRemaining: number;
  isRunning: boolean;
  completionMessage: string | null;
  onSelectBlock: (blockId: RoutineBlockId) => void;
  onSelectDay: (dayNumber: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onCompleteAndLog: () => void;
  onDismissCompletion: () => void;
  onUpdateAudioSettings: (patch: Partial<AudioSettings>) => void;
  onTestChime: () => void;
  onOpenDayInRoadmap: (dayNumber: number) => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function TimerView({
  state,
  activeBlockId,
  activeDayNumber,
  secondsRemaining,
  isRunning,
  completionMessage,
  onSelectBlock,
  onSelectDay,
  onToggleRun,
  onReset,
  onCompleteAndLog,
  onDismissCompletion,
  onUpdateAudioSettings,
  onTestChime,
  onOpenDayInRoadmap,
}: TimerViewProps) {
  const blockMeta =
    ROUTINE_BLOCKS.find((b) => b.id === activeBlockId) ?? ROUTINE_BLOCKS[0];
  const dayMeta =
    SPRINT_DAYS.find((d) => d.day === activeDayNumber) ?? SPRINT_DAYS[0];
  const dayProgress =
    state.days[activeDayNumber] ?? createEmptyDayProgress();

  const totalBlockSeconds = blockMeta.minutes * 60;
  const elapsedSeconds = Math.max(0, totalBlockSeconds - secondsRemaining);
  const progressRatio =
    totalBlockSeconds > 0 ? Math.min(1, elapsedSeconds / totalBlockSeconds) : 0;

  // SVG circle metrics
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  const dayLoggedTotal =
    dayProgress.loggedMinutes.planning +
    dayProgress.loggedMinutes.development +
    dayProgress.loggedMinutes.testing;

  const audio = state.audioSettings;
  const audioStatusLabel =
    audio.enabled && audio.volume > 0 ? `On · ${audio.volume}%` : 'Muted';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            Daily 180-minute routine · 30m planning · 120m development · 30m testing
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            Routine Timer
          </h1>
        </div>

        {/* Attached Sprint Day selector */}
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="timer-day-select"
            className="text-xs font-medium text-[#475569] whitespace-nowrap"
          >
            Session day
          </label>
          <select
            id="timer-day-select"
            value={activeDayNumber}
            onChange={(e) => onSelectDay(Number(e.target.value))}
            className="rounded-lg border border-[#CFD5DF] bg-white px-3 py-1.5 text-sm text-[#0F172A] max-w-[260px] focus:border-[#1E3A5F] focus:outline-none"
          >
            {SPRINT_DAYS.map((d) => (
              <option key={d.day} value={d.day}>
                Day {d.day}: {d.shortTitle}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline completion banner */}
      {completionMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-4 rounded-xl border border-[#15803D]/25 bg-[#F0FDF4] px-4 py-3 text-sm text-[#14532D]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>{completionMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissCompletion}
            className="text-xs font-medium text-[#15803D] hover:underline whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timer console card */}
        <section className="lg:col-span-7 rounded-xl border border-[#E4E7EC] bg-white p-6 sm:p-8 flex flex-col items-center">
          {/* Block selector segmented control */}
          <div
            className="inline-flex w-full sm:w-auto flex-wrap justify-center gap-1 rounded-lg bg-[#F1F4F8] p-1 mb-8"
            role="tablist"
            aria-label="Routine block selector"
          >
            {ROUTINE_BLOCKS.map((block) => {
              const selected = block.id === activeBlockId;
              return (
                <button
                  key={block.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelectBlock(block.id)}
                  className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {block.shortLabel} ({block.minutes}m)
                </button>
              );
            })}
          </div>

          {/* Crisp SVG ring + tabular countdown */}
          <div className="relative flex items-center justify-center w-60 h-60 sm:w-64 sm:h-64">
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 240 240"
              aria-hidden="true"
            >
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#E4E7EC"
                strokeWidth="8"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#1E3A5F"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <p className="text-xs font-medium text-[#64748B]">
                {blockMeta.shortLabel}
              </p>
              <p
                className="mt-1 font-mono text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-[#0F172A]"
                aria-live="off"
              >
                {formatClock(secondsRemaining)}
              </p>
              <p className="mt-2 text-xs text-[#64748B]">
                {isRunning ? 'In session' : secondsRemaining === 0 ? 'Complete' : 'Ready'} · Day {activeDayNumber}
              </p>
            </div>
          </div>

          <p className="mt-5 max-w-md text-center text-sm text-[#475569]">
            {blockMeta.description}
          </p>

          {/* Primary timer action buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onToggleRun}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#162D4B] transition-colors whitespace-nowrap shrink-0"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {secondsRemaining < totalBlockSeconds && secondsRemaining > 0
                    ? 'Resume'
                    : 'Start timer'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F8F9FB] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-[#475569]" />
              Reset
            </button>

            <button
              type="button"
              onClick={onCompleteAndLog}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-4 py-2.5 text-sm font-medium text-[#1E3A5F] hover:bg-[#EEF2F6] transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" />
              Log {blockMeta.minutes}m
            </button>
          </div>

          {/* Direct Web Audio completion chime controls (always visible, no extra click) */}
          <div className="mt-8 w-full border-t border-[#E4E7EC] pt-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={audio.enabled}
                  aria-label="Enable completion chimes"
                  onClick={() =>
                    onUpdateAudioSettings({ enabled: !audio.enabled })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    audio.enabled ? 'bg-[#1E3A5F]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      audio.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <div>
                  <p className="text-sm font-medium text-[#0F172A] flex items-center gap-1.5">
                    {audio.enabled && audio.volume > 0 ? (
                      <Volume2 className="h-4 w-4 text-[#475569]" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    )}
                    Completion chime
                  </p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    {audioStatusLabel} · gentle synthesized Web Audio cue
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onTestChime}
                disabled={audio.volume === 0}
                className="self-start sm:self-auto rounded-lg border border-[#CFD5DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                Test chime
              </button>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <label
                htmlFor="chime-volume-slider"
                className="text-xs font-medium text-[#475569] w-14 shrink-0"
              >
                Volume
              </label>
              <input
                id="chime-volume-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={audio.volume}
                onChange={(e) =>
                  onUpdateAudioSettings({
                    volume: Number(e.target.value),
                  })
                }
                aria-label="Completion chime volume"
                className="sprint-slider flex-1 cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #1E3A5F 0%, #1E3A5F ${audio.volume}%, #E4E7EC ${audio.volume}%, #E4E7EC 100%)`,
                }}
              />
              <span className="font-mono text-xs font-medium tabular-nums text-[#0F172A] w-10 text-right shrink-0">
                {audio.volume}%
              </span>
            </div>
          </div>
        </section>

        {/* Session context & daily structure */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[#E4E7EC] pb-4">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  Active sprint day
                </p>
                <h2 className="mt-1 font-display text-base font-semibold text-[#0F172A]">
                  Day {dayMeta.day}: {dayMeta.title}
                </h2>
                <p className="mt-1 text-xs text-[#475569]">
                  Deliverable: {dayMeta.deliverable}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDayInRoadmap(dayMeta.day)}
                className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
              >
                Open day
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium text-[#475569]">Logged today</span>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                  {formatMinutesAsHours(dayLoggedTotal)} / 3h
                </span>
              </div>

              <ul className="divide-y divide-[#E4E7EC]">
                {ROUTINE_BLOCKS.map((block) => {
                  const logged = dayProgress.loggedMinutes[block.id];
                  const pct = Math.min(100, Math.round((logged / block.minutes) * 100));
                  const isActive = block.id === activeBlockId;
                  return (
                    <li key={block.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => onSelectBlock(block.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span
                            className={`font-medium ${
                              isActive ? 'text-[#1E3A5F]' : 'text-[#0F172A]'
                            }`}
                          >
                            {block.label}
                          </span>
                          <span className="font-mono tabular-nums text-[#64748B]">
                            {logged}/{block.minutes} min
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC]">
                          <div
                            className="h-full rounded-full bg-[#1E3A5F] transition-transform duration-300 origin-left"
                            style={{ transform: `scaleX(${pct / 100})` }}
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4E7EC] bg-[#F1F4F8] p-5 text-sm leading-relaxed text-[#475569]">
            <p className="font-semibold text-[#0F172A]">Consistent cadence</p>
            <p className="mt-1.5">
              Keeping the same 30 / 120 / 30 split every day reduces decision fatigue and balances engineering with coursework. If a task takes longer, log what you learned and carry the remainder forward.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
