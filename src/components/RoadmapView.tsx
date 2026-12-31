import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  Timer,
  X,
} from 'lucide-react';
import { ROUTINE_BLOCKS, SPRINT_DAYS, SPRINT_PHASES } from '../data/sprintData';
import type {
  DayProgress,
  DeliverableStatus,
  PhaseId,
  RoutineBlockId,
  SprintState,
} from '../types/sprint';
import {
  createEmptyDayProgress,
  formatMinutesAsHours,
  formatRelativeTimestamp,
} from '../utils/storage';

interface RoadmapViewProps {
  state: SprintState;
  selectedDay: number;
  selectedPhase: PhaseId | 'all';
  onSelectDay: (dayNumber: number) => void;
  onSelectPhase: (phase: PhaseId | 'all') => void;
  onToggleTask: (dayNumber: number, taskId: string) => void;
  onSetDeliverableStatus: (dayNumber: number, status: DeliverableStatus) => void;
  onUpdateNotes: (dayNumber: number, notes: string) => void;
  onLogMinutes: (dayNumber: number, blockId: RoutineBlockId, deltaMinutes: number) => void;
  onStartDayInTimer: (dayNumber: number) => void;
}

const STATUS_OPTIONS: { value: DeliverableStatus; label: string }[] = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

const STATUS_META: Record<DeliverableStatus, { label: string; textClass: string }> = {
  not_started: { label: 'Not started', textClass: 'text-[#64748B]' },
  in_progress: { label: 'In progress', textClass: 'text-[#B45309]' },
  done: { label: 'Done', textClass: 'text-[#15803D]' },
};

export function RoadmapView({
  state,
  selectedDay,
  selectedPhase,
  onSelectDay,
  onSelectPhase,
  onToggleTask,
  onSetDeliverableStatus,
  onUpdateNotes,
  onLogMinutes,
  onStartDayInTimer,
}: RoadmapViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DeliverableStatus | 'all'>('all');

  const filteredDays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SPRINT_DAYS.filter((day) => {
      if (selectedPhase !== 'all' && day.phase !== selectedPhase) {
        return false;
      }
      const p: DayProgress = state.days[day.day] ?? createEmptyDayProgress();
      if (statusFilter !== 'all' && p.deliverableStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        day.title.toLowerCase().includes(q) ||
        day.deliverable.toLowerCase().includes(q) ||
        day.focusSummary.toLowerCase().includes(q) ||
        `day ${day.day}`.includes(q) ||
        day.tasks.some((t) => t.label.toLowerCase().includes(q)) ||
        p.notes.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedPhase, statusFilter, state.days]);

  const activeDay = useMemo(
    () => SPRINT_DAYS.find((d) => d.day === selectedDay) ?? SPRINT_DAYS[0],
    [selectedDay]
  );

  const activePhase = useMemo(
    () => SPRINT_PHASES.find((p) => p.id === activeDay.phase) ?? SPRINT_PHASES[0],
    [activeDay.phase]
  );

  const activeProgress: DayProgress =
    state.days[activeDay.day] ?? createEmptyDayProgress();

  const completedTaskCount = activeProgress.completedTaskIds.length;
  const totalTaskCount = activeDay.tasks.length;
  const taskPercent =
    totalTaskCount > 0 ? Math.round((completedTaskCount / totalTaskCount) * 100) : 0;

  const activeDayTotalMins =
    activeProgress.loggedMinutes.planning +
    activeProgress.loggedMinutes.development +
    activeProgress.loggedMinutes.testing;

  const hasFilters =
    searchQuery.trim().length > 0 || selectedPhase !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    onSelectPhase('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            21 days · 63 total hours · 3 phases
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            21-Day Roadmap
          </h1>
        </div>
        <p className="text-xs text-[#64748B] tabular-nums">
          Showing {filteredDays.length} of {SPRINT_DAYS.length} days
        </p>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-xl border border-[#E4E7EC] bg-white p-3.5">
        {/* Phase segmented tabs */}
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F4F8] p-1"
          role="tablist"
          aria-label="Filter by sprint week"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedPhase === 'all'}
            onClick={() => onSelectPhase('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedPhase === 'all'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            All Days
          </button>
          {SPRINT_PHASES.map((phase) => (
            <button
              key={phase.id}
              type="button"
              role="tab"
              aria-selected={selectedPhase === phase.id}
              onClick={() => onSelectPhase(phase.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedPhase === phase.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {phase.shortLabel}
            </button>
          ))}
        </div>

        {/* Search & status filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search days, deliverables, notes..."
              aria-label="Search sprint days, deliverables, and notes"
              className="w-full rounded-lg border border-[#CFD5DF] bg-white pl-9 pr-8 py-1.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E3A5F] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DeliverableStatus | 'all')}
            aria-label="Filter by deliverable status"
            className="rounded-lg border border-[#CFD5DF] bg-white px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#1E3A5F] focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>
      </div>

      {/* Main split workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Day list column */}
        <section
          aria-label="Sprint days list"
          className="lg:col-span-5 xl:col-span-4 rounded-xl border border-[#E4E7EC] bg-white overflow-hidden"
        >
          {filteredDays.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No matching sprint days</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Try broadening your search or clearing the active filters.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-lg border border-[#CFD5DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E7EC] max-h-[680px] overflow-y-auto">
              {filteredDays.map((day) => {
                const p = state.days[day.day] ?? createEmptyDayProgress();
                const isSelected = day.day === activeDay.day;
                const statusInfo = STATUS_META[p.deliverableStatus];
                return (
                  <li key={day.day}>
                    <button
                      type="button"
                      onClick={() => onSelectDay(day.day)}
                      className={`w-full px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#EEF2F6]'
                          : 'hover:bg-[#F8F9FB]'
                      }`}
                      aria-current={isSelected ? 'true' : undefined}
                    >
                      <div className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="font-mono font-medium text-[#475569] tabular-nums">
                          Week {day.phase} · Day {day.day}
                        </span>
                        <span className={`font-medium ${statusInfo.textClass}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-sm font-semibold leading-snug ${
                          isSelected ? 'text-[#1E3A5F]' : 'text-[#0F172A]'
                        }`}
                      >
                        {day.title}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#64748B] tabular-nums">
                        <span className="truncate">{day.deliverable}</span>
                        <span className="shrink-0">
                          {p.completedTaskIds.length}/{day.tasks.length} tasks
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Selected day detail workbench */}
        <section
          aria-label={`Day ${activeDay.day} details`}
          className="lg:col-span-7 xl:col-span-8 rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-7 space-y-7"
        >
          {/* Day header & pagination */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-[#E4E7EC] pb-5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#64748B] tabular-nums">
                {activePhase.weekLabel} ({activePhase.title}) · Day {activeDay.day} of 21 · {activeDay.hours} hours
              </p>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A]">
                {activeDay.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] max-w-2xl">
                {activeDay.focusSummary}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={activeDay.day <= 1}
                onClick={() => onSelectDay(Math.max(1, activeDay.day - 1))}
                aria-label="Previous day"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#CFD5DF] bg-white text-[#0F172A] hover:bg-[#F8F9FB] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={activeDay.day >= SPRINT_DAYS.length}
                onClick={() =>
                  onSelectDay(Math.min(SPRINT_DAYS.length, activeDay.day + 1))
                }
                aria-label="Next day"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#CFD5DF] bg-white text-[#0F172A] hover:bg-[#F8F9FB] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Deliverable status row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Deliverable</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                {activeDay.deliverable}
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1 rounded-lg bg-[#F1F4F8] p-1 self-start sm:self-auto"
              role="group"
              aria-label="Deliverable status"
            >
              {STATUS_OPTIONS.map((opt) => {
                const selected = activeProgress.deliverableStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSetDeliverableStatus(activeDay.day, opt.value)}
                    aria-pressed={selected}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? opt.value === 'done'
                          ? 'bg-[#15803D] text-white'
                          : opt.value === 'in_progress'
                          ? 'bg-[#B45309] text-white'
                          : 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily checklist */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2.5">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Daily checklist
              </h3>
              <span className="font-mono text-xs text-[#475569] tabular-nums">
                {completedTaskCount}/{totalTaskCount} · {taskPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC] mb-3">
              <div
                className="h-full rounded-full bg-[#1E3A5F] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${taskPercent / 100})` }}
              />
            </div>

            <ul className="divide-y divide-[#E4E7EC] border-t border-b border-[#E4E7EC]">
              {activeDay.tasks.map((task) => {
                const checked = activeProgress.completedTaskIds.includes(task.id);
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(activeDay.day, task.id)}
                      aria-pressed={checked}
                      className="w-full flex items-start gap-3 py-3 text-left hover:bg-[#F8F9FB] px-2 -mx-2 rounded-md transition-colors"
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          checked
                            ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                            : 'border-[#CFD5DF] bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </span>
                      <span
                        className={`text-sm leading-snug ${
                          checked ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                        }`}
                      >
                        {task.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Time logging row */}
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Logged routine time
                </h3>
                <span className="text-xs text-[#64748B] tabular-nums">
                  ({formatMinutesAsHours(activeDayTotalMins)} / 3h)
                </span>
              </div>
              <button
                type="button"
                onClick={() => onStartDayInTimer(activeDay.day)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] hover:underline self-start sm:self-auto whitespace-nowrap"
              >
                <Timer className="h-3.5 w-3.5" />
                Open in Routine Timer
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7EC] rounded-lg border border-[#E4E7EC]">
              {ROUTINE_BLOCKS.map((block) => {
                const logged = activeProgress.loggedMinutes[block.id];
                return (
                  <div key={block.id} className="p-3.5 flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#475569]">
                        {block.shortLabel}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                        {logged}/{block.minutes}m
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLogMinutes(activeDay.day, block.id, -15)}
                        disabled={logged === 0}
                        className="rounded border border-[#CFD5DF] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:bg-[#F8F9FB] disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                      >
                        -15m
                      </button>
                      <button
                        type="button"
                        onClick={() => onLogMinutes(activeDay.day, block.id, 15)}
                        className="rounded border border-[#CFD5DF] bg-white px-2 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8F9FB] tabular-nums"
                      >
                        +15m
                      </button>
                      <button
                        type="button"
                        onClick={() => onLogMinutes(activeDay.day, block.id, block.minutes - logged)}
                        disabled={logged >= block.minutes}
                        className="ml-auto text-[11px] font-medium text-[#1E3A5F] hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        Fill {block.minutes}m
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Autosaving engineering notes */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`notes-day-${activeDay.day}`}
                className="font-display text-sm font-semibold text-[#0F172A]"
              >
                Engineering notes
              </label>
              <span className="text-xs text-[#64748B]">
                {activeProgress.notesUpdatedAt
                  ? `Saved locally · ${formatRelativeTimestamp(activeProgress.notesUpdatedAt)}`
                  : 'Autosaves as you type'}
              </span>
            </div>
            <textarea
              id={`notes-day-${activeDay.day}`}
              rows={5}
              value={activeProgress.notes}
              onChange={(e) => onUpdateNotes(activeDay.day, e.target.value)}
              placeholder={`Record findings, links, questions for iPMC, or handover notes for Day ${activeDay.day}...`}
              className="w-full rounded-lg border border-[#CFD5DF] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E3A5F] focus:outline-none resize-y"
            />
          </div>

          {/* Week completion condition footnote */}
          <div className="rounded-lg bg-[#F8F9FB] border border-[#E4E7EC] p-4 text-xs leading-relaxed text-[#475569]">
            <p className="font-semibold text-[#0F172A]">
              {activePhase.weekLabel} completion condition
            </p>
            <p className="mt-1">{activePhase.completionCondition}</p>
            <p className="mt-2 text-[#64748B]">
              Milestone: {activePhase.milestone}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
