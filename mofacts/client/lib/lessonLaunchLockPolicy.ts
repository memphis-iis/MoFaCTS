import { MODEL_UNIT, SPARC_UNIT, SCHEDULE_UNIT, VIDEO_UNIT } from '../../common/Definitions';
import { resolveUnitEngineTypeForUnit } from '../views/experiment/engineConstructors';
import type { CardLaunchProgress } from './cardEntryIntent';

type LaunchUnitLike = {
  assessmentsession?: unknown;
  learningsession?: unknown;
  sparcsession?: unknown;
  videosession?: unknown;
  unitinstructions?: unknown;
  picture?: unknown;
  deliverySettings?: Record<string, unknown>;
  displayMinSeconds?: unknown;
  displayMaxSeconds?: unknown;
};

function hasDisplayTimingLock(unit: LaunchUnitLike): boolean {
  const deliverySettings = unit.deliverySettings || {};
  return Boolean(
    deliverySettings.displayMinSeconds ||
    deliverySettings.displayMaxSeconds ||
    unit.displayMinSeconds ||
    unit.displayMaxSeconds
  );
}

export function shouldResumeLockedMultiTdfUnit(
  progress: Pick<CardLaunchProgress, 'persistedUnitNumber' | 'lastUnitCompleted'>,
  units: readonly LaunchUnitLike[] | undefined,
): boolean {
  const current = progress.persistedUnitNumber;
  return current !== null && current > (progress.lastUnitCompleted ?? -1)
    && shouldLockMultiTdfLaunchToCurrentUnit(units?.[current]);
}

export function shouldLockMultiTdfLaunchToCurrentUnit(unit: LaunchUnitLike | null | undefined): boolean {
  if (!unit) {
    return false;
  }

  const unitType = resolveUnitEngineTypeForUnit(unit, 'lessonLaunch.shouldLockMultiTdfLaunchToCurrentUnit');
  if (unitType === SCHEDULE_UNIT) {
    return true;
  }

  if (unitType === MODEL_UNIT || unitType === SPARC_UNIT || unitType === VIDEO_UNIT) {
    return hasDisplayTimingLock(unit);
  }

  return false;
}
