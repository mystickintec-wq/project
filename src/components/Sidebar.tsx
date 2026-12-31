import {
  CalendarDays,
  Compass,
  LayoutDashboard,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/sprint';
import { TOTAL_SPRINT_DAYS } from '../data/sprintData';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  completedDays: number;
  completionPercent: number;
  isTimerRunning: boolean;
  timerDisplay: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'roadmap', label: '21-Day Roadmap', icon: CalendarDays },
  { id: 'timer', label: 'Routine Timer', icon: Timer },
  { id: 'blueprint', label: 'Scope & Blueprint', icon: Compass },
  { id: 'settings', label: 'Export & Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  completedDays,
  completionPercent,
  isTimerRunning,
  timerDisplay,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E4E7EC]">
      {/* Brand mark */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E4E7EC]">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#1E3A5F] rounded"
        >
          <span className="font-display text-[17px] font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
            iPMC Sprint Hub
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F4F8] hover:text-[#0F172A]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 mb-2 text-[11px] font-medium text-[#64748B]">
          Workspace
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#EEF2F6] text-[#1E3A5F]'
                      : 'text-[#475569] hover:bg-[#F8F9FB] hover:text-[#0F172A]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-[#1E3A5F]' : 'text-[#64748B]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'timer' && isTimerRunning && (
                    <span className="font-mono text-[11px] font-medium tabular-nums text-[#1E3A5F]">
                      {timerDisplay}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom sprint summary */}
      <div className="border-t border-[#E4E7EC] px-5 py-4">
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <span className="text-xs font-medium text-[#475569]">Sprint progress</span>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
            {completionPercent}%
          </span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC]"
          role="progressbar"
          aria-valuenow={completionPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall 21-day sprint completion"
        >
          <div
            className="h-full rounded-full bg-[#1E3A5F] transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${completionPercent / 100})` }}
          />
        </div>
        <p className="mt-2 text-xs text-[#64748B] tabular-nums">
          {completedDays} of {TOTAL_SPRINT_DAYS} days completed · 63h plan
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-[1px]"
            aria-label="Close navigation menu"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
