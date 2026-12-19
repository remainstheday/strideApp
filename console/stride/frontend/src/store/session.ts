import { create } from 'zustand';
import type { Plan, PlanStep, SessionMode, SessionState } from '../bridge/types';
import { elevationFor, type Elevation } from '../lib/path/geometry';
import { normaliseMode } from '../lib/session';
import { record } from './history';

/* What Kotlin has told us. Written only by the window.render / plan entry
   points (see bridge/kotlin.ts); read through narrow selectors so a 5 Hz
   snapshot re-renders only the numbers that actually changed. */

interface SessionStore {
  snapshot: SessionState;
  mode: SessionMode;
  planName: string;
  planSteps: PlanStep[];
  /** A route's steps are metres; a workout's are seconds. */
  planByDistance: boolean;
  /** The plan's ground, for the path ahead (PathHero). */
  elevation: Elevation;

  render(s: SessionState): void;
  setPlan(p: Plan | null | undefined): void;
}

export const useSession = create<SessionStore>()((set) => ({
  snapshot: {},
  mode: 'welcome',
  planName: '',
  planSteps: [],
  planByDistance: false,
  elevation: elevationFor([]),

  render(s) {
    const mode = normaliseMode(s && s.mode);
    set({ snapshot: s || {}, mode });
    record(s || {}, mode);
  },

  setPlan(p) {
    const steps = (p && p.steps) || [];
    set({ planName: (p && p.name) || '', planSteps: steps, planByDistance: !!(p && p.byDistance), elevation: elevationFor(steps) });
  },
}));

/** One field of the latest snapshot. Primitive in, primitive out, so the
 *  component re-renders only when that value changes. */
export function useField<K extends keyof SessionState>(key: K): SessionState[K] {
  return useSession((st) => st.snapshot[key]);
}

export const useMode = (): SessionMode => useSession((st) => st.mode);
