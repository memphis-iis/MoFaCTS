import type { UnitEngineSessionRuntime } from '../../../../../../learning-components/units/createUnitEngine';

/** Stage both arrays before writing history. Publish these exact values only after acknowledgement. */
export function prepareTrialHistoryUpdate(
  session: UnitEngineSessionRuntime,
  testType: string,
  outcomes: readonly boolean[],
): () => void {
  if (typeof testType !== 'string') {
    throw new Error('[History Logging] testType is missing or invalid');
  }
  const previousOutcomes = session.getSessionValue('overallOutcomeHistory');
  if (!Array.isArray(previousOutcomes)) {
    throw new Error('[History Logging] overallOutcomeHistory is not initialized');
  }

  const overallOutcomeHistory = [...previousOutcomes];
  if (testType !== 'i' && testType !== 's') {
    if (!Array.isArray(outcomes) || outcomes.length === 0 || outcomes.some((outcome) => typeof outcome !== 'boolean')) {
      throw new Error('[History Logging] outcome history update requires at least one boolean outcome');
    }
    for (const outcome of outcomes) {
      overallOutcomeHistory.push(outcome ? 1 : 0);
    }
  }

  const previousStudy = session.getSessionValue('overallStudyHistory');
  if (!Array.isArray(previousStudy)) {
    throw new Error('[History Logging] overallStudyHistory is not initialized');
  }

  const overallStudyHistory = [...previousStudy];
  if (testType === 's') {
    overallStudyHistory.push(1);
  }
  if (testType === 'd') {
    overallStudyHistory.push(0);
  }
  return () => {
    session.setSessionValue('overallOutcomeHistory', overallOutcomeHistory);
    session.setSessionValue('overallStudyHistory', overallStudyHistory);
  };
}
