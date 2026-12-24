import { pickTimingRuntimeSettings, selectDeliverySettingsSource } from '../../common/deliveryTimingSettings';
import { Session } from 'meteor/session';
import { MODEL_UNIT } from '../../common/Definitions';
import {
  DELIVERY_DISPLAY_SETTINGS_RUNTIME_KEYS,
  DELIVERY_SETTINGS_DEFAULTS,
} from '../../common/fieldRegistry.ts';
import { sanitizeDeliverySettings } from './deliverySettingsValidator';

type DeliverySettingsRecord = Record<string, unknown>;

type TdfUnitWithDeliverySettings = {
  deliverySettings?: unknown;
};

type TdfTutorWithDeliverySettings = {
  deliverySettings?: unknown;
  unit?: TdfUnitWithDeliverySettings[];
};

type TdfFileWithDeliverySettings = {
  tdfs?: {
    tutor?: TdfTutorWithDeliverySettings;
  };
};

type DeliverySettingsResolution = {
  settings: DeliverySettingsRecord;
  hasTutorSettings: boolean;
  hasUnitSettings: boolean;
};

function pickDisplayRuntimeSettings(source: unknown, experimentXCond: unknown): DeliverySettingsRecord {
  const selectedSource = selectDeliverySettingsSource(source, experimentXCond);
  if (!selectedSource || typeof selectedSource !== 'object' || Array.isArray(selectedSource)) {
    return {};
  }

  const result: DeliverySettingsRecord = {};
  const record = selectedSource as DeliverySettingsRecord;
  for (const key of DELIVERY_DISPLAY_SETTINGS_RUNTIME_KEYS) {
    if (record[key] !== undefined) {
      result[key] = record[key];
    }
  }
  return result;
}

function resolveLearningSessionFlag(unitType: unknown, isLearningSession: unknown): boolean {
  if (typeof isLearningSession === 'boolean') {
    return isLearningSession;
  }
  return unitType === MODEL_UNIT || unitType === 'sparc';
}

export function resolveCurrentDeliverySettings(params: {
  tdfFile?: TdfFileWithDeliverySettings | null | undefined;
  tutor?: TdfTutorWithDeliverySettings | null | undefined;
  unit?: TdfUnitWithDeliverySettings | null | undefined;
  unitIndex?: number | null | undefined;
  experimentXCond?: unknown;
  unitType?: unknown;
  isLearningSession?: boolean | undefined;
  silent?: boolean | undefined;
} = {}): DeliverySettingsResolution {
  const tdfFile = params.tdfFile || (Session.get('currentTdfFile') as TdfFileWithDeliverySettings | null | undefined) || null;
  const tutor = params.tutor || tdfFile?.tdfs?.tutor || null;
  const unitIndex = Number.isFinite(Number(params.unitIndex)) ? Number(params.unitIndex) : Number(Session.get('currentUnitNumber') || 0);
  const unit = params.unit || (Session.get('currentTdfUnit') as TdfUnitWithDeliverySettings | null | undefined) || tutor?.unit?.[unitIndex] || null;
  const experimentXCond = params.experimentXCond ?? Session.get('experimentXCond');

  const tutorTimingSettings = pickTimingRuntimeSettings(tutor?.deliverySettings, experimentXCond);
  const unitTimingSettings = pickTimingRuntimeSettings(unit?.deliverySettings, experimentXCond);
  const tutorDisplaySettings = pickDisplayRuntimeSettings(tutor?.deliverySettings, experimentXCond);
  const unitDisplaySettings = pickDisplayRuntimeSettings(unit?.deliverySettings, experimentXCond);

  const timingSettings = {
    ...(DELIVERY_SETTINGS_DEFAULTS as DeliverySettingsRecord),
    ...tutorTimingSettings,
    ...unitTimingSettings,
  };
  const rawDisplaySettings = {
    ...tutorDisplaySettings,
    ...unitDisplaySettings,
  };
  const displaySettings = sanitizeDeliverySettings(rawDisplaySettings, { silent: params.silent });
  const unitType = params.unitType ?? Session.get('unitType');

  return {
    settings: {
      ...timingSettings,
      ...displaySettings,
      scoringEnabled: resolveLearningSessionFlag(unitType, params.isLearningSession),
    },
    hasTutorSettings: Object.keys(tutorTimingSettings).length > 0 || Object.keys(tutorDisplaySettings).length > 0,
    hasUnitSettings: Object.keys(unitTimingSettings).length > 0 || Object.keys(unitDisplaySettings).length > 0,
  };
}
