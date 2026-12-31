import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Check, Play } from 'lucide-react';
import {
  ROUTINE_BLOCKS,
  SPRINT_DAYS,
  SPRINT_PHASES,
  SPRINT_SUCCESS_OUTCOMES,
  TOTAL_SPRINT_DAYS,
  TOTAL_SPRINT_HOURS,
} from '../data/sprintData';
import type { PhaseId, SprintState } from '../types/sprint';
import { computeSprintStats, formatMinutesAsHours } from '../utils/storage';

interface OverviewViewProps {
  state: SprintState;
  onOpenDay: (dayNumber: number) => void;
  onOpenPhase: (phaseId: PhaseId) => void;
  onToggleOutcome: (outcomeId: string) => void;
  onStartTimer: () => void;
}

interface TimeChartRow {
  name: string;
  loggedHours: number;
  targetHours: number;
  loggedMinutes: number;
}

interface MilestoneChartRow {
  day: number;
  label: string;
  title: string;
  actualPercent: number;
  pacePercent: number;
  status: string;
}

export function OverviewView({
  state,
  onOpenDay,
  onOpenPhase,
  onToggleOutcome,
  onStartTimer,
}: OverviewViewProps) {
  const stats = useMemo(() => computeSprintStats(state), [state]);

  const timeChartData: TimeChartRow[] = useMemo(
    () =>
      ROUTINE_BLOCKS.map((block) => {
        const loggedMinutes = stats.loggedMinutesByBlock[block.id];
        return {
          name: block.shortLabel,
          loggedHours: Number((loggedMinutes / 60).toFixed(2)),
          targetHours: block.sprintTargetHours,
          loggedMinutes,
        };
      }),
    [stats.loggedMinutesByBlock]
  );

  const milestoneChartData: MilestoneChartRow[] = useMemo(() => {
    let cumulativeDone = 0;
    return SPRINT_DAYS.map((day) => {
      const status = state.days[day.day]?.deliverableStatus ?? 'not_started';
      if (status === 'done') {
        cumulativeDone += 1;
      }
      return {
        day: day.day,
        label: `D${day.day}`,
        title: day.title,
        actualPercent: Math.round((cumulativeDone / TOTAL_SPRINT_DAYS) * 100),
        pacePercent: Math.round((day.day / TOTAL_SPRINT_DAYS) * 100),
        status:
          status === 'done'
            ? 'Done'
            : status === 'in_progress'
            ? 'In progress'
            : 'Not started',
      };
    });
  }, [state.days]);

  const nextRecommendedDay = useMemo(() => {
    const firstIncomplete = SPRINT_DAYS.find(
      (d) => state.days[d.day]?.deliverableStatus !== 'done'
    );
    return firstIncomplete ?? SPRINT_DAYS[SPRINT_DAYS.length - 1];
  }, [state.days]);

  const handleMilestoneClick = (chartEvent: unknown) => {
    const evt = chartEvent as { activePayload?: Array<{ payload?: MilestoneChartRow }> } | null;
    const dayNum = evt?.activePayload?.[0]?.payload?.day;
    if (typeof dayNum === 'number') {
      onOpenDay(dayNum);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header introduction */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#64748B]">
            i-Performance Management Consulting · 63 hours · 3 hours daily
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            21-Day Sprint Overview
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
            Audit first, elevate the public corporate website second, and validate the core technical foundation third. Progress stays saved in your browser.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenDay(nextRecommendedDay.day)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8F9FB] transition-colors whitespace-nowrap shrink-0"
          >
            Continue Day {nextRecommendedDay.day}
            <ArrowRight className="h-4 w-4 text-[#475569]" />
          </button>
          <button
            type="button"
            onClick={onStartTimer}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white hover:bg-[#162D4B] transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            Start routine
          </button>
        </div>
      </section>

      {/* Primary KPI strip */}
      <section
        aria-label="Sprint summary metrics"
        className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-[#E4E7EC] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E4E7EC]"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#64748B]">Deliverables completed</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A]">
              {stats.completedDays}
            </span>
            <span className="text-sm text-[#64748B] tabular-nums">
              / {TOTAL_SPRINT_DAYS} days
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {stats.completionPercent}% complete · {stats.inProgressDays} active
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E4E7EC] lg:border-l-0">
          <p className="text-xs font-medium text-[#64748B]">Checklist tasks</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A]">
              {stats.completedTasks}
            </span>
            <span className="text-sm text-[#64748B] tabular-nums">
              / {stats.totalTasks} tasks
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {stats.totalTasks > 0
              ? `${Math.round((stats.completedTasks / stats.totalTasks) * 100)}% checked off`
              : '0% checked off'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#64748B]">Time logged</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A]">
              {formatMinutesAsHours(stats.loggedMinutesTotal)}
            </span>
            <span className="text-sm text-[#64748B] tabular-nums">
              / {TOTAL_SPRINT_HOURS}h plan
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569]">
            180 min daily routine
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E4E7EC] lg:border-l-0">
          <p className="text-xs font-medium text-[#64748B]">Engineering notes</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A]">
              {stats.notesCount}
            </span>
            <span className="text-sm text-[#64748B] tabular-nums">
              / {TOTAL_SPRINT_DAYS} days
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569]">
            Autosaved locally
          </p>
        </div>
      </section>

      {/* Live Recharts analytics */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Time by routine block bar chart */}
        <article className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Time by routine block
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Logged hours vs. 21-day target (10.5h planning · 42h development · 10.5h testing)
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-3 text-[11px] text-[#64748B] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1E3A5F]" aria-hidden="true" />
                Logged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#CBD5E1]" aria-hidden="true" />
                Target
              </span>
            </div>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timeChartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#E4E7EC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                />
                <Tooltip
                  cursor={{ fill: '#F1F4F8' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as TimeChartRow;
                    return (
                      <div className="rounded-lg border border-[#CFD5DF] bg-white px-3 py-2 text-xs shadow-sm">
                        <p className="font-semibold text-[#0F172A] mb-1">{row.name}</p>
                        <p className="text-[#1E3A5F] tabular-nums">
                          Logged: {row.loggedHours}h ({row.loggedMinutes} min)
                        </p>
                        <p className="text-[#64748B] tabular-nums">
                          Target: {row.targetHours}h
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="loggedHours"
                  name="Logged hours"
                  fill="#1E3A5F"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                />
                <Bar
                  dataKey="targetHours"
                  name="21-day target"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {stats.loggedMinutesTotal === 0 && (
            <p className="mt-3 text-xs text-[#64748B]">
              Complete a block in the Routine Timer or log minutes inside any day in the Roadmap to populate your logged bars.
            </p>
          )}
        </article>

        {/* 21-day cumulative milestone completion chart */}
        <article className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                21-day milestone completion
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Cumulative completion vs. steady daily pace. Click any day to open it in the roadmap.
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-3 text-[11px] text-[#64748B] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1E3A5F]" aria-hidden="true" />
                Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-3 bg-[#94A3B8]" aria-hidden="true" />
                Pace
              </span>
            </div>
          </div>

          <div className="h-64 w-full min-w-0 cursor-pointer">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={milestoneChartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                onClick={handleMilestoneClick}
              >
                <defs>
                  <linearGradient id="actualCompletionFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E3A5F" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#1E3A5F" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#E4E7EC' }}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as MilestoneChartRow;
                    return (
                      <div className="rounded-lg border border-[#CFD5DF] bg-white px-3 py-2 text-xs shadow-sm max-w-[220px]">
                        <p className="font-semibold text-[#0F172A]">
                          Day {row.day}: {row.title}
                        </p>
                        <p className="mt-1 text-[#64748B]">Deliverable: {row.status}</p>
                        <p className="mt-1 text-[#1E3A5F] tabular-nums">
                          Cumulative: {row.actualPercent}%
                        </p>
                        <p className="text-[#64748B] tabular-nums">
                          Steady pace: {row.pacePercent}%
                        </p>
                        <p className="mt-1.5 text-[11px] font-medium text-[#1E3A5F]">
                          Click to open Day {row.day}
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="actualPercent"
                  name="Actual completion"
                  stroke="#1E3A5F"
                  strokeWidth={2}
                  fill="url(#actualCompletionFill)"
                  activeDot={{ r: 5, fill: '#1E3A5F', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="pacePercent"
                  name="Steady pace"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                  activeDot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      {/* Three phase summary cards */}
      <section aria-labelledby="phases-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2 id="phases-heading" className="font-display text-lg font-semibold text-[#0F172A]">
            Three development phases
          </h2>
          <span className="text-xs text-[#64748B] tabular-nums">21 hours per week</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SPRINT_PHASES.map((phase) => {
            const phaseDays = SPRINT_DAYS.filter((d) => d.phase === phase.id);
            const completedCount = phaseDays.filter(
              (d) => state.days[d.day]?.deliverableStatus === 'done'
            ).length;
            const percent = Math.round((completedCount / phaseDays.length) * 100);
            const loggedMins = phaseDays.reduce((acc, d) => {
              const m = state.days[d.day]?.loggedMinutes;
              return acc + (m ? m.planning + m.development + m.testing : 0);
            }, 0);

            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => onOpenPhase(phase.id)}
                className="group text-left rounded-xl border border-[#E4E7EC] bg-white p-5 hover:border-[#1E3A5F]/45 transition-colors flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    {phase.weekLabel} · {phase.dayRange} · {phase.totalHours}h
                  </p>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#0F172A] group-hover:text-[#1E3A5F] transition-colors">
                    {phase.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#475569]">
                    {phase.goal}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E4E7EC]">
                  <div className="flex items-baseline justify-between text-xs mb-2">
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {completedCount}/{phaseDays.length} completed
                    </span>
                    <span className="text-[#64748B] tabular-nums">
                      {formatMinutesAsHours(loggedMins)} logged
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC]">
                    <div
                      className="h-full rounded-full bg-[#1E3A5F] transition-transform duration-300 origin-left"
                      style={{ transform: `scaleX(${percent / 100})` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Outcomes checklist & student pacing guidance */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Expected sprint outcomes
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Verify each milestone before closing the 21-day sprint handover.
              </p>
            </div>
            <span className="font-mono text-xs font-medium tabular-nums text-[#475569] shrink-0">
              {state.checkedOutcomeIds.length}/{SPRINT_SUCCESS_OUTCOMES.length}
            </span>
          </div>

          <ul className="divide-y divide-[#E4E7EC]">
            {SPRINT_SUCCESS_OUTCOMES.map((outcome) => {
              const checked = state.checkedOutcomeIds.includes(outcome.id);
              return (
                <li key={outcome.id}>
                  <button
                    type="button"
                    onClick={() => onToggleOutcome(outcome.id)}
                    className="w-full flex items-start gap-3 py-3 text-left hover:bg-[#F8F9FB] px-2 -mx-2 rounded-md transition-colors"
                    aria-pressed={checked}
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
                      {outcome.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="rounded-xl border border-[#E4E7EC] bg-[#F1F4F8] p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            Guiding principles
          </h2>
          <div className="space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              <strong className="font-semibold text-[#0F172A]">ADD — NEVER LOSE.</strong>{' '}
              Preserve iPMC&apos;s official identity, authentic team, verified clients, and working features before expanding capabilities.
            </p>
            <p>
              <strong className="font-semibold text-[#0F172A]">Protect your schedule.</strong>{' '}
              Treat each day as a focused 3-hour commitment. If you miss a session, shift remaining days instead of sacrificing study or sleep.
            </p>
            <p>
              <strong className="font-semibold text-[#0F172A]">No invented content.</strong>{' '}
              This hub intentionally excludes placeholder company stats, logos, or brand claims until authentic iPMC assets are supplied.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}
