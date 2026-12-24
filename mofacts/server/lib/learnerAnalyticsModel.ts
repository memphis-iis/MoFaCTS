import { applyLearnerTdfConfig, type LearnerTdfConfig } from '../../common/lib/learnerTdfConfig';
import { removeRuntimeTdfSecrets } from './runtimeTdf';

// Keep in sync with buildLearnerUnitModelSnapshots. Mongo projects the arrays in place,
// including empty entries for units that don't contribute to the probability model.
export const MODEL_TDF_FIELDS = {
  _id: 1,
  stimuliSetId: 1,
  'content.tdfs.tutor.deliverySettings.optimalThreshold': 1,
  'content.tdfs.tutor.deliverySettings.branchingEnabled': 1,
  'content.tdfs.tutor.unit.deliverySettings.optimalThreshold': 1,
  'content.tdfs.tutor.unit.deliverySettings.branchingEnabled': 1,
  'content.tdfs.tutor.unit.learningsession.clusterlist': 1,
  'content.tdfs.tutor.unit.learningsession.calculateProbability': 1,
  'content.tdfs.tutor.unit.assessmentsession.clusterlist': 1,
  'rawStimuliFile.setspec.clusters.clusterKC': 1,
  'rawStimuliFile.setspec.clusters.stims.stimulusKC': 1,
  'rawStimuliFile.setspec.clusters.stims.parameter': 1,
  'rawStimuliFile.setspec.clusters.stims.response.correctResponse': 1,
} as const;

// The runtime interpreter combines these values with the nested stimuli by position.
export function analyticsStimulus(stimulus: Record<string, unknown>) {
  const { stimuliSetId, clusterKC, stimulusKC, responseKC, correctResponse, params } = stimulus;
  return { stimuliSetId, clusterKC, stimulusKC, responseKC, correctResponse, params };
}

function modelSettings(settings: Record<string, unknown>) {
  const { optimalThreshold, branchingEnabled } = settings;
  return {
    ...(optimalThreshold !== undefined ? { optimalThreshold } : {}),
    ...(branchingEnabled !== undefined ? { branchingEnabled } : {}),
  };
}

function deliverySettingsForModel(settings: any) {
  if (!settings) return {};
  // Analytics uses the first settings entry when the lesson provides an array.
  return { deliverySettings: Array.isArray(settings) ? settings.slice(0, 1).map(modelSettings) : modelSettings(settings) };
}

export function analyticsModelTdf(document: any, config: LearnerTdfConfig | null | undefined) {
  const units = document.content?.tdfs?.tutor?.unit;
  if (!Array.isArray(units) || !units.some(unit => unit?.learningsession)) return undefined;

  // Apply overrides before trimming. Even a display override can replace an array of settings.
  const { _id, stimuliSetId, content, rawStimuliFile } = removeRuntimeTdfSecrets(document);
  const { tutor } = applyLearnerTdfConfig(content, config ?? undefined).tdf.tdfs;
  return {
    _id, stimuliSetId, rawStimuliFile,
    content: { tdfs: { tutor: {
      ...deliverySettingsForModel(tutor.deliverySettings),
      unit: tutor.unit.map((unit: any) => unit?.learningsession ? {
        learningsession: unit.learningsession,
        ...(unit.assessmentsession ? { assessmentsession: unit.assessmentsession } : {}),
        ...deliverySettingsForModel(unit.deliverySettings),
      } : {}),
    } } },
  };
}
