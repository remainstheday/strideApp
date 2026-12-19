import { useEffect, useRef } from 'react';
import { PH, PW, viewFor } from '../../lib/path/geometry';
import { drawPath } from '../../lib/path/scene';
import { segmentSubtitle } from '../../lib/session';
import { useField, useSession } from '../../store/session';
import { useUnits } from '../../store/settings';
import { Label } from '../primitives';
import styles from './Hero.module.css';

/* The path ahead, for a route or a workout. An oval cannot show a hill; a path
   receding into the distance can, so the climb is visible before it arrives. */

/** The scene is drawn in its own 732x404 units and scaled up to the space
 *  between the docks, so the canvas holds twice that to stay sharp there. */
const DENSITY = 2;

function PathCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const distance = useField('distance') ?? 0;
  const elapsed = useField('elapsed') ?? 0;
  const speed = useField('speed') ?? 0;
  const byDistance = useSession((s) => s.planByDistance);
  // Seconds into a workout, metres into a route; the run's own clock or
  // distance if Kotlin has not said.
  const planAt = useField('planElapsed') ?? (byDistance ? distance : elapsed);
  const steps = useSession((s) => s.planSteps);
  const elevation = useSession((s) => s.elevation);

  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    c.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
    drawPath(c, viewFor(distance, planAt, speed, elevation, byDistance), steps);
  }, [distance, planAt, speed, steps, elevation, byDistance]);

  return <canvas ref={ref} width={PW * DENSITY} height={PH * DENSITY} className={styles.canvas} />;
}

function SegmentHeader() {
  const snapshot = useSession((s) => s.snapshot);
  const u = useUnits();
  return (
    <div className={styles.segment}>
      <Label tone="accent" className={styles.segName}>{snapshot.segmentLabel || ''}</Label>
      <div className={styles.segSub}>{segmentSubtitle(snapshot, u)}</div>
    </div>
  );
}

/** Said once the incline has been taken over by hand: the plan leaves it
 *  alone until the next stretch. */
function InclineNote() {
  const manual = useField('inclineAuto') === false;
  return <div className={styles.inclineNote}>{manual && 'incline yours until the next stretch'}</div>;
}

/** The path ahead. A workout's own band (StepBand) names the step, so the
 *  segment header and incline note are for a route alone. */
export function PathHero() {
  const workout = !!useField('workoutStep');
  return (
    <div className={styles.stage}>
      {!workout && <SegmentHeader />}
      <PathCanvas />
      {!workout && <InclineNote />}
    </div>
  );
}
