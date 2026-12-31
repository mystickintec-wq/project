import {
  REQUIRED_AUTHENTIC_INPUTS,
  ROUTINE_BLOCKS,
  SPRINT_DAYS,
  SPRINT_PHASES,
  SPRINT_SUCCESS_OUTCOMES,
  TOTAL_SPRINT_HOURS,
} from '../data/sprintData';
import type { DeliverableStatus, SprintState } from '../types/sprint';
import { computeSprintStats, formatMinutesAsHours } from './storage';

const STATUS_LABELS: Record<DeliverableStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  done: 'Done',
};

export function generateMarkdownReport(state: SprintState): string {
  const stats = computeSprintStats(state);
  const generatedDate = new Date().toLocaleString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const lines: string[] = [];

  lines.push('# iPMC 21-Day Sprint Progress Report');
  lines.push('');
  lines.push(`**Generated:** ${generatedDate}`);
  lines.push(`**Overall Completion:** ${stats.completedDays} of ${SPRINT_DAYS.length} deliverables done (${stats.completionPercent}%)`);
  lines.push(`**Checklist Tasks:** ${stats.completedTasks} of ${stats.totalTasks} completed`);
  lines.push(`**Logged Time:** ${formatMinutesAsHours(stats.loggedMinutesTotal)} of ${TOTAL_SPRINT_HOURS}h target`);
  lines.push('');

  lines.push('## Time Breakdown by Routine Block');
  lines.push('');
  lines.push('| Routine Block | Logged Hours | 21-Day Target |');
  lines.push('| --- | ---: | ---: |');
  for (const block of ROUTINE_BLOCKS) {
    const mins = stats.loggedMinutesByBlock[block.id];
    lines.push(`| ${block.label} | ${formatMinutesAsHours(mins)} | ${block.sprintTargetHours}h |`);
  }
  lines.push('');

  lines.push('## Preservation & Authentic Inputs Checklist');
  lines.push('');
  for (const input of REQUIRED_AUTHENTIC_INPUTS) {
    const checked = state.checkedInputIds.includes(input.id);
    lines.push(`- [${checked ? 'x' : ' '}] **${input.title}** — ${input.description}`);
  }
  lines.push('');

  for (const phase of SPRINT_PHASES) {
    const phaseDays = SPRINT_DAYS.filter((d) => d.phase === phase.id);
    const doneInPhase = phaseDays.filter((d) => state.days[d.day]?.deliverableStatus === 'done').length;

    lines.push(`## ${phase.weekLabel} — ${phase.title} (${phase.dayRange} · ${doneInPhase}/${phaseDays.length} done)`);
    lines.push('');
    lines.push(`> Goal: ${phase.goal}`);
    lines.push('');

    for (const day of phaseDays) {
      const p = state.days[day.day];
      const statusLabel = STATUS_LABELS[p?.deliverableStatus ?? 'not_started'];
      const dayMins =
        (p?.loggedMinutes.planning ?? 0) +
        (p?.loggedMinutes.development ?? 0) +
        (p?.loggedMinutes.testing ?? 0);

      lines.push(`### Day ${day.day}: ${day.title}`);
      lines.push(`- **Deliverable:** ${day.deliverable}`);
      lines.push(`- **Status:** ${statusLabel}`);
      lines.push(`- **Logged Time:** ${formatMinutesAsHours(dayMins)} / ${day.hours}h`);
      lines.push('');

      for (const task of day.tasks) {
        const done = p?.completedTaskIds.includes(task.id) ?? false;
        lines.push(`  - [${done ? 'x' : ' '}] ${task.label}`);
      }

      if (p?.notes.trim()) {
        lines.push('');
        lines.push('  **Engineering Notes:**');
        for (const noteLine of p.notes.trim().split('\n')) {
          lines.push(`  > ${noteLine}`);
        }
      }
      lines.push('');
    }
  }

  lines.push('## Sprint Success Outcomes');
  lines.push('');
  for (const outcome of SPRINT_SUCCESS_OUTCOMES) {
    const checked = state.checkedOutcomeIds.includes(outcome.id);
    lines.push(`- [${checked ? 'x' : ' '}] ${outcome.label}`);
  }
  lines.push('');

  lines.push('---');
  lines.push('*Guiding Rule: ADD — NEVER LOSE. Preserve existing iPMC brand identity and authentic corporate records before expanding capabilities.*');

  return lines.join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
