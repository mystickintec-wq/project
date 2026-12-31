import { ArrowRight, Check } from 'lucide-react';
import {
  APPROVED_PUBLIC_PAGES,
  CRM_PIPELINE_STAGES,
  DEFERRED_SCOPE_ITEMS,
  ECOSYSTEM_MODULES,
  EDITORIAL_LIFECYCLE_PRIMARY,
  EDITORIAL_LIFECYCLE_SECONDARY,
  FIRESTORE_COLLECTIONS,
  REQUIRED_AUTHENTIC_INPUTS,
} from '../data/sprintData';
import type { SprintState } from '../types/sprint';

interface BlueprintViewProps {
  state: SprintState;
  onToggleInput: (inputId: string) => void;
}

export function BlueprintView({ state, onToggleInput }: BlueprintViewProps) {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-[#64748B]">
          Master Blueprint & Project Continuity Guardrails
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
          Scope & Blueprint
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
          The corporate website remains the primary public-facing product; the integrated digital ecosystem extends it without replacing existing identity, branding, or verified content.
        </p>
      </div>

      {/* Preservation Rule + Authentic Inputs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-[#E4E7EC] bg-[#F1F4F8] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            Non-negotiable change-control rule
          </h2>
          <p className="font-display text-xl font-bold tracking-tight text-[#1E3A5F]">
            ADD — NEVER LOSE
          </p>
          <p className="text-sm leading-relaxed text-[#475569]">
            Every approved feature expands the existing scope. Never remove, rewrite, simplify, or silently modify previously approved requirements. Never invent company achievements, clients, testimonials, logos, or brand claims.
          </p>
          <div className="pt-3 border-t border-[#CFD5DF] text-xs text-[#475569] space-y-1.5">
            <p className="font-semibold text-[#0F172A]">Before changing any approved requirement:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Identify the existing requirement.</li>
              <li>Explain the proposed change and why it is needed.</li>
              <li>Describe its impact on existing features.</li>
              <li>Wait for explicit approval.</li>
            </ol>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E4E7EC] bg-white p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Authentic iPMC inputs required
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Track verified materials gathered before publishing public corporate pages.
              </p>
            </div>
            <span className="font-mono text-xs font-medium tabular-nums text-[#475569] shrink-0">
              {state.checkedInputIds.length}/{REQUIRED_AUTHENTIC_INPUTS.length}
            </span>
          </div>

          <ul className="divide-y divide-[#E4E7EC]">
            {REQUIRED_AUTHENTIC_INPUTS.map((item) => {
              const checked = state.checkedInputIds.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onToggleInput(item.id)}
                    aria-pressed={checked}
                    className="w-full flex items-start gap-3 py-3.5 text-left hover:bg-[#F8F9FB] px-2 -mx-2 rounded-md transition-colors"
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
                    <div>
                      <p className="text-xs font-medium text-[#64748B]">
                        {item.category}
                      </p>
                      <p
                        className={`text-sm font-semibold ${
                          checked ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                        {item.description}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Public pages & 8 ecosystem modules */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-6">
          <div className="flex items-baseline justify-between pb-3 border-b border-[#E4E7EC]">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Approved public website structure
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">13 pages</span>
          </div>
          <ol className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#0F172A]">
            {APPROVED_PUBLIC_PAGES.map((page, idx) => (
              <li key={page} className="flex items-baseline gap-2.5 py-1 border-b border-[#F1F4F8]">
                <span className="font-mono text-xs text-[#64748B] tabular-nums w-5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{page}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-[#E4E7EC] bg-white p-6">
          <div className="flex items-baseline justify-between pb-3 border-b border-[#E4E7EC]">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Integrated digital ecosystem
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">8 modules</span>
          </div>
          <ol className="mt-3 divide-y divide-[#F1F4F8] text-sm text-[#0F172A]">
            {ECOSYSTEM_MODULES.map((mod, idx) => (
              <li key={mod} className="flex items-baseline gap-2.5 py-2">
                <span className="font-mono text-xs text-[#64748B] tabular-nums w-5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{mod}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 pt-3 border-t border-[#E4E7EC] text-xs text-[#64748B]">
            Language launch requirement: English and Amharic with visible switcher, Ethiopic typography, human-reviewed translations, localized SEO, and separate translation review status.
          </p>
        </div>
      </section>

      {/* Workflows: Editorial lifecycle & CRM pipeline */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 space-y-6">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            Approved workflows
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Executive approval is mandatory before publication. Employees cannot approve or publish their own submissions.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#475569]">Editorial article lifecycle</p>
          <div className="flex flex-wrap items-center gap-y-2 gap-x-2">
            {EDITORIAL_LIFECYCLE_PRIMARY.map((stage, idx) => (
              <div key={stage} className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium text-[#0F172A] bg-[#F1F4F8] border border-[#E4E7EC] rounded-md px-2.5 py-1.5 whitespace-nowrap">
                  {stage}
                </span>
                {idx < EDITORIAL_LIFECYCLE_PRIMARY.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-[#64748B] font-mono pt-1">
            Additional transitions: {EDITORIAL_LIFECYCLE_SECONDARY.join(' · ')}
          </p>
        </div>

        <div className="pt-5 border-t border-[#E4E7EC] space-y-2.5">
          <p className="text-xs font-medium text-[#475569]">
            Hybrid training & CRM pipeline
          </p>
          <div className="flex flex-wrap items-center gap-y-2 gap-x-2">
            {CRM_PIPELINE_STAGES.map((stage, idx) => (
              <div key={stage} className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium text-[#0F172A] bg-[#F8F9FB] border border-[#E4E7EC] rounded-md px-2.5 py-1.5 whitespace-nowrap">
                  {stage}
                </span>
                {idx < CRM_PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-[#64748B]">
            Direct registration for confirmed scheduled programs with available seats; inquiry-first for customized corporate training.
          </p>
        </div>
      </section>

      {/* Out of scope for this 21-day sprint */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-6">
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Deferred — out of scope for this 21-day sprint
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Preserved on the master roadmap, intentionally excluded from Weeks 1–3 to protect quality and study time.
            </p>
          </div>
          <span className="text-xs font-medium text-[#B91C1C] shrink-0">
            7 deferred items
          </span>
        </div>

        <ul className="divide-y divide-[#E4E7EC]">
          {DEFERRED_SCOPE_ITEMS.map((item) => (
            <li
              key={item.title}
              className="py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-6"
            >
              <span className="text-sm font-semibold text-[#0F172A] sm:w-72 shrink-0">
                {item.title}
              </span>
              <span className="text-sm text-[#475569] flex-1">
                {item.reason}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Proposed Firestore collections reference */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-6">
        <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#E4E7EC]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Proposed Firestore collections (Day 15 reference)
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Documented architecture for least-privilege rules and audit logging — not provisioned in this local tracker.
            </p>
          </div>
          <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
            {FIRESTORE_COLLECTIONS.length} collections
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-mono text-[#475569]">
          {FIRESTORE_COLLECTIONS.map((col) => (
            <span key={col} className="whitespace-nowrap">
              {col}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
