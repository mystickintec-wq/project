import { ROUTINE_BLOCKS } from '../data/sprintData';
import type { RoutineBlockId } from '../types/sprint';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {
      // Ignore autoplay resume errors until user gesture
    });
  }
  return sharedAudioContext;
}

/**
 * Plays a gentle synthesized chime for a specific routine block using Web Audio API.
 * Each block (planning, development, testing) has a distinct tonal contour.
 */
export function playBlockChime(blockId: RoutineBlockId, volumePercent: number): boolean {
  const clamped = Math.max(0, Math.min(100, volumePercent));
  if (clamped === 0) return false;

  const ctx = getAudioContext();
  if (!ctx) return false;

  const meta = ROUTINE_BLOCKS.find((b) => b.id === blockId) ?? ROUTINE_BLOCKS[0];
  const now = ctx.currentTime;
  const masterGainValue = (clamped / 100) * 0.22; // Keep peak gentle and corporate-calm

  meta.chimeNotes.forEach((frequency, index) => {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now + index * 0.14);

    // Subtle soft octave shimmer for bell warmth
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(frequency * 2, now + index * 0.14);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.08, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);

    const startTime = now + index * 0.14;
    const endTime = startTime + 0.95;

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.exponentialRampToValueAtTime(masterGainValue, startTime + 0.035);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(ctx.destination);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(endTime + 0.05);
    harmonic.stop(endTime + 0.05);
  });

  return true;
}
