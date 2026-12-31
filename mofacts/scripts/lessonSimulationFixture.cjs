const { reconstructLearningStateFromHistory } = require('../common/lib/historyReconstruction.ts');
const { SPARC_STOCK_EQUATION } = require('../../learning-components/units/sparcsession/sparcPracticePrediction.ts');
const units = [{ unitinstructions: 'Begin' },
  { unitname: 'Practice', learningsession: { maxTrials: 3, clusterlist: '0', simulateProbability: 'p.probability=1;return p;' } }];
const current = { currentTdfId: 'lesson', currentTdfFile: { tdfs: { tutor: { setspec: {}, unit: units } } } };
const clusters = [{ clusterKC: 'a', stims: [{ stimuliSetId: 'set', stimulusKC: '1', clusterKC: 'a',
  correctResponse: 'Paris', display: 'Capital of France', params: '0,0' }] }];
const app = {
  app: { extend: Object.assign }, session: {}, logging: { log() {} }, authz: { currentUserHasRole: () => false },
  stimuli: { getStimCount: () => clusters.length, getStimCluster: i => clusters[i], getDisplayAnswerText: String,
    rangeVal: x => [Number(x)], legacyFloat: Number, legacyInt: Number, displayify: String,
    extractDelimFields: (x, out) => out.push(x), findTdfById: () => current.currentTdfDoc },
  history: { reconstructLearningStateFromHistory }, assessmentState: { hasScheduleArtifactForUnit: require('../client/views/experiment/svelte/services/assessmentResume.ts').hasScheduleArtifactForUnit },
  serverMethods: { getResponseKCMapForTdf: async () => ({ paris: 1 }), getStimulusCrowdStatsForDeck: async () => { throw Error('Simulation attempted a human crowd read'); },
    getSparcHistoryForUnit: async () => [] },
};

const stubs = {
  './cardPayloadBuilder': { buildButtonList: ({ curUnit }) => curUnit.buttonOptions.map(buttonName => ({ buttonName })) },
  'meteor/session': { Session: { get: k => current[k] } },
  '../../../../lib/meteorAsync': { meteorCallAsync: async (name, key, position) => {
    if (name === 'checkpointLessonMock') return position+1;
    if (name !== 'appendLessonMock') throw Error(name);
  } },
  '../../unitEngineRuntimeContext': { createAppUnitEngineRuntimeContext: () => app },
  '../../../../../common/Definitions': { KC_MULTIPLE: 1000 },
  '../../../../lib/deliverySettingsResolver': { resolveCurrentDeliverySettings: ({unit}) => ({ settings: { optimalThreshold: .7, ...unit.deliverySettings } }) },
  './sparcControllerDialogueOpenRouter': { createSparcDialogueOpenRouterProvider: () => ({ generateTutorUtterance: async request => {
    const { components, responseFormat } = request.moveDefinition;
    const explanation = components.includes('explanation') ? 'Explanation' : null;
    const richContent = components.includes('richContent') ? 'Example' : null;
    if (explanation) await request.onInstructionCheckpoint({ stage: 'accepted', content: {
      text: explanation, ...(richContent ? { support: { text: richContent } } : {}) } });
    const question = responseFormat === 'cloze' ? 'The answer is _____.' : 'Which city?';
    const key = responseFormat === 'true-false' ? { choices: [
      {id: 'true', label: 'True', correct: true}, {id: 'false', label: 'False', correct: false}] }
      : responseFormat === 'multiple-choice' ? { choices: ['Paris','London','Oslo'].map((label,i) => ({ id:String(i),label,correct:!i })) }
        : { referenceAnswer: 'Paris' };
    await request.onInstructionComponent('question', question, undefined, key);
    return { question, explanation, richContent, ...key };
  } }) }, './sparcInstructionMarkdown': { hasSparcInstructionTable: () => false },
};
function addMixedUnits() {
  const ids = ['a','b'];
  clusters.push({ clusterKC: 'b', stims: [{ ...clusters[0].stims[0], clusterKC: 'b', stimulusKC: '2' }] });
  const display = {
    schema: 'tutorscript-sparc/2.0', unitType: 'sparc-autotutor-dialogue',
    instructionalController: { adapterId: 'sparc-autotutor-v1', policyId: 'dynamic-instruction-student-v2', policyVersion: 1 },
    autoTutorTargets: { expectations: ids.map(clusterKC => ({ clusterKC, text: 'Explain ' + clusterKC, category: 'model' })), misconceptions: [] },
    clusterTargets: ids.map((clusterKC, clusterIndex) => ({ clusterKC, clusterIndex })),
    workingMemoryFacts: [{ factType: 'dialogue.source', slots: { topic: 'The lesson topic' } },
      ...ids.map(clusterKC => ({ factType: 'kcGraph.node', slots: { clusterKC, centrality: .5 } })),
      ...ids.map((sourceClusterKC, i) => ({ factType: 'kcGraph.relationship', slots: { sourceClusterKC, targetClusterKC: ids[1-i], strength: .5 } }))],
    nodes: [{ id: 'learner-response-input', nodeType: 'atomic', atomType: 'text-input' },
      { id: 'learner-response-submit', nodeType: 'atomic', atomType: 'button', label: 'Submit', value: 'submit' }],
  };
  current.currentTdfDoc = { rawStimuliFile: { setspec: { sparcPages: [{ pageId: 'preview', display }] } } };
  const assessment = { assessmentsession: { clusterlist: '0-0', assignrandomclusters:'false', randomizegroups:'false',
    initialpositions:'',randomchoices:'',conditiontemplatesbygroup:{ groupnames:'A',clustersrepeated:'1',templatesrepeated:'1',
      initialpositions:'A_1',group:'0,t,d,0' }, simulateProbability:'p.probability=0;return p;' } };
  const preview = { sparcsession: { learningPreview: true, orientationMode: 'off', pageId: 'preview', calculateProbability: SPARC_STOCK_EQUATION } };
  units.splice(1,0,assessment,preview);
  units.push(assessment);
}
function simulatedLearner() {
  const { buildPopulation, populationDefaults } = require('../../learning-components/runtime/simulationPopulation.ts');
  const population = buildPopulation(populationDefaults, 1, clusters.map(cluster => cluster.clusterKC));
  return { population, student: population.students[0], lesson: lessonDocument(), crowdPrior: [] };
}
function lessonDocument() {
  return { content: current.currentTdfFile, stimuliSetId: 'set', rawStimuliFile: { setspec: {
    ...current.currentTdfDoc?.rawStimuliFile?.setspec,
    clusters: clusters.map(({clusterKC,stims}) => ({clusterKC,stims:stims.map(stim => ({
      stimulusKC:stim.stimulusKC, display:{text:stim.display}, parameter:stim.params, response:{correctResponse:stim.correctResponse}
    }))}))
  } } };
}
module.exports = { simulatedLearner, lessonDocument, stubs, addMixedUnits, current, clusters };
