<script>
  import { sparcMoveLibraryClient, readSparcAdministrativeRemovals } from "../services/sparcMoveLibraryClient";
  import { createSparcTurnClock } from '../services/sparcTurnClock';
  import { mountSparcActiveLearning } from '../services/sparcActiveLearning';
  import { Session } from 'meteor/session';
  import { Meteor } from 'meteor/meteor';
  import { parseSparcPersonas, parseSparcPreviewPersonas } from '../../../../../../learning-components/runtime/sparcPersonas';
  import { sparcContentReferenceIds, projectSparcAdministrativeRemovals } from '../../../../../../learning-components/runtime/sparcAdministrativeRemoval';
  import { createEventDispatcher, onMount, onDestroy, tick, setContext, getContext } from 'svelte';
  import { SPARC_TOOLS_CONTEXT } from '../services/sparcToolsContext';
  import { SIMULATION_HOST_CONTEXT } from '../services/simulationResearchHost';
  import {
    resolveSparcControllerDisplay,
    resolveSparcControllerResult,
  } from '../services/sparcController';
  import {
    commitSparcAutoTutorSubmit,
    commitSparcAutoTutorDocumentLoad,
    isSparcAutoTutorDisplay,
  } from '../services/sparcAutoTutorRuleCommit';
  import {
    createSparcDialogueOpenRouterProvider,
  } from '../services/sparcControllerDialogueOpenRouter';
  import { createSparcOpenRouterSession } from '../services/sparcOpenRouterSession';
  import { projectSparcReplayStateToNodeValues, readSparcResumeSnapshot } from '../services/sparcRuntimeState';
  import { isSparcCategorizedPolicy } from '../../../../../../learning-components/runtime/sparcInstructionalPolicies';
  import { projectSparcInstructionMessages } from '../../../../../../learning-components/units/sparcsession/sparcInstructionalPrimitives';
  import { commitSparcProductionRuleAction } from '../services/sparcProductionRuleActionCommit';
  import { buildSparcBoxedNodeGroups } from '../../../../../../learning-components/trial-displays/sparc/sparcBoxLayout';
  import {
    SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY,
    applySparcProgressiveNodeOperations,
  } from '../../../../../../learning-components/trial-displays/sparc/sparcProgressiveNodes';
  import { parseSparcQuestionChoices } from '../../../../../../learning-components/runtime/sparcQuestionChoiceContract';
  import { sparcQuestionFormatFromAction, isSparcChoiceFormat } from '../../../../../../learning-components/runtime/sparcTargetCategories';
  import SparcNode from './SparcNode.svelte';
  import SparcLearningPrediction from './SparcLearningPrediction.svelte';
  import SparcStudentSimulator from './SparcStudentSimulator.svelte';
  import SparcStudentMoveMenu from './SparcStudentMoveMenu.svelte';
  import { resolveSparcSessionOrientationMode } from '../../../../../../learning-components/units/sparcsession/sparcSessionRuntimeConfig';
  import SparcAutoTutorProgress from './SparcAutoTutorProgress.svelte';
  import {
    buildSparcAutoTutorProgressSnapshot,
    selectSparcAutoTutorProgressSnapshotForRender,
  } from '../services/sparcAutoTutorProgress';
  import TrialInteractionPane from './TrialInteractionPane.svelte';
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  import { clientConsole } from '../../../../lib/clientLogger';
  import { redactSparcDialogueDiagnosticText } from '../../../../../common/lib/sparcDiagnosticText';
  import { createSparcDialogueScroll } from '../services/sparcDialogueScroll';
  import { resolveSparcReadingLevel } from '../../../../../../learning-components/runtime/sparcReadingLevel';
  import { buildSparcTurnHeadings, SPARC_TURN_ORIENTATIONS_VALUE_KEY } from '../services/sparcTurnHeadings';

  const dispatch = createEventDispatcher();
  const platformText = (key, values) => translatePlatformString(getActiveUiLocale(), key, values);
  const openRouterSession = createSparcOpenRouterSession();

  export let display = {};
  export let toolsPresentation = 'standalone';
  const toolsContext = getContext(SPARC_TOOLS_CONTEXT);
  let toolsRegistration = null;
  onMount(() => {
    if (toolsPresentation === 'learner-route') {
      if (!toolsContext) throw new Error('Learner SPARC requires route-owned tools context');
      toolsRegistration = toolsContext.register();
    }
  });
  onDestroy(() => toolsRegistration?.destroy());
  export let adminDiagnosticMode = false;
  export let engine = null;
  export let tdfId = '';
  export let userId = '';
  export let attemptId = '';
  export let levelUnit = null;
  export let runtimeNodeValues = {};
  export let learningProgressSnapshot = null;
  export let showQuestionNumber = false;
  export let questionNumber = 0;
  export let subsetKind = 'none';
  export let feedbackVisible = false;
  export let isCorrect = false;
  export let isTimeout = false;
  export let feedbackUserAnswer = '';
  export let correctAnswer = '';
  export let correctAnswerImageSrc = '';
  export let correctLabelText = '';
  export let incorrectLabelText = '';
  export let feedbackMessage = '';
  export let correctColor = 'var(--feedback-correct-color)';
  export let incorrectColor = 'var(--feedback-error-color)';
  export let displayUserAnswerInFeedback = 'onIncorrect';
  export let feedbackLayout = 'stacked';
  export let displayCorrectAnswerInIncorrectFeedback = true;
  export let inputLanguage = '';
  export let inputTextDirection = '';
  export let onAuthoringNodeValueChange = null;
  export let onAuthoringNodeFocus = null;
  export let authoringSelectedNodeId = '';
  export let authoringSelectOnly = false;

  let learningClock = null;
  let learningClockScope = '';
  let timingSaveFailed = false;
  function syncLearningClock(scope, readable) {
    if (scope !== learningClockScope) {
      learningClock?.destroy(); learningClock = null;
      learningClockScope = scope;
      if (engine && !onAuthoringNodeValueChange && !authoringSelectOnly && levelUnit !== null && userId && tdfId && attemptId && sparcDisplay?.pageKey && Number.isInteger(Number(levelUnit))) {
        try {
          learningClock = mountSparcActiveLearning({
            core: { userId, TDFId: tdfId, sessionID: attemptId, levelUnit: Number(levelUnit),
              levelUnitName: Session.get('currentTdfUnit')?.unitname ?? '' },
            pageKey: sparcDisplay.pageKey, onError: failed => { timingSaveFailed = failed; },
          });
        } catch { timingSaveFailed = true; }
      }
    }
    learningClock?.setReadable(readable);
  }
  let activeNodeId = '';
  const simulationActivities = new Map();
  const simulationHosts = new Map();
  setContext(SIMULATION_HOST_CONTEXT, {
    registerHost(nodeId, host) { if (host) simulationHosts.set(nodeId, host); else { simulationHosts.delete(nodeId); simulationActivities.delete(nodeId); } },
    scope(nodeId, buildId) {
      const current = currentSparcControllerDisplay('[Simulation]');
      if (isSparcAutoTutorDisplay(current) || !Array.isArray(current.productionRules)) throw new Error('Simulation pilot requires authored SPARC production rules');
      return { tdfId, pageKey: current.pageKey, nodeId, buildId, history: { sessionID: attemptId, levelUnit: Number(levelUnit) } };
    },
    async observation(nodeId, facts, evidence, activity) {
      simulationActivities.set(nodeId, activity);
      await handleSparcAction({ eventType: 'simulation-observation', triggeredBy: nodeId,
        submittedNodes: { [nodeId]: { facts, evidence, activity } }, timestamp: Date.now() });
    },
  });
  let feedbackFadeElement;
  let dialogueInputResetVersion = 0;
  let dialogueSubmitPending = false;
  let dialogueActivity = 'common.loading';

  function reportDialogueActivity(activity) {
    dialogueActivity = `sparc.activity.${activity}`;
  }

  // Focus the response region on touch devices; only a direct field tap edits text.
  function focusDialogueControl(control) {
    if (!control) return;
    const touchTextEntry = window.matchMedia('(any-pointer: coarse)').matches
      && control.matches('textarea, input');
    const target = touchTextEntry
      ? control.closest('.sparc-auto-tutor-input-bar')
      : control;
    target?.focus({ preventScroll: true });
  }
  let pendingAutoTutorProgressSnapshot = null;
  let dialogueSubmitError = '';
  let dialogueSubmitErrorDetail = '';
  let surfaceElement;
  let lastFeedbackRevealSignature = '';
  let observedProgressiveNodeOperationCount = 0;
  let observedAutoTutorDialogueSignature = '';
  let mounted = false;
  let startedDialogueScope = '';
  let dialogueLifetime = new AbortController();
  let dialogueInitialized = false;
  let checkedContentIds = new Set(), removedContentIds = new Set(), removalSignature = '', removalError = '';
  let figureReadyKeys = new Set();
  let figureFailedKeys = new Set();
  let initialPresentationComplete = false;
  let restoringDialogue = false;
  let restoreRevealPending = false;
  let readinessScope = '';
  let dialogueScroll;

  function figureStateReporter(scope) {
    return ({ figureId, assetId, status }) => {
      if (!mounted || scope !== dialogueScope) return;
      if (!savedDialogueMessages.some(node => node.id === figureId && node.figure?.assetId === assetId)) return;
      const key = JSON.stringify([scope, figureId, assetId]);
      if (figureFailedKeys.has(key) !== (status === 'failed')) {
        const failed = new Set(figureFailedKeys);
        if (status === 'failed') failed.add(key); else failed.delete(key);
        figureFailedKeys = failed;
      }
      if (figureReadyKeys.has(key) === (status === 'ready')) return;
      const next = new Set(figureReadyKeys);
      if (status === 'ready') next.add(key); else next.delete(key);
      figureReadyKeys = next;
    };
  }

  function componentReady(node, scope, readyKeys) {
    return node.administrativeRemoval || node.primitiveReference?.priorNodeId || !node.figure
      || readyKeys.has(JSON.stringify([scope, node.id, node.figure.assetId]));
  }

  async function revealInitialPresentation(scope) {
    restoreRevealPending = true;
    // Let the decoded figures, released questions, menus and scroll owner lay
    // out before exposing a restored conversation. Do not remount its images.
    await tick();
    await new Promise(resolve => window.requestAnimationFrame(resolve));
    if (!mounted || scope !== dialogueScope) return;
    if (!initialPresentationSettled) {
      restoreRevealPending = false;
      return;
    }
    initialPresentationComplete = true;
    restoringDialogue = false;
    restoreRevealPending = false;
    await tick();
    const control = surfaceElement?.querySelector('.sparc-auto-tutor-input-bar textarea, .sparc-auto-tutor-input-bar input');
    if (dialogueScroll?.isFollowing()) focusDialogueControl(control);
  }
  async function checkContentRemovals(ids, signature) {
    const unchecked = ids.filter(id => !checkedContentIds.has(id));
    try {
      const removed = [];
      for (let offset = 0; offset < unchecked.length; offset += 100) {
        removed.push(...await readSparcAdministrativeRemovals(unchecked.slice(offset, offset + 100), tdfId));
      }
      if (!mounted || removalSignature !== signature) return;
      removedContentIds = new Set([...removedContentIds, ...removed]);
      checkedContentIds = new Set([...checkedContentIds, ...unchecked]);
      removalError = '';
    } catch { if (mounted && removalSignature === signature) removalError = 'Saved instructional content could not be checked. Reload the lesson.'; }
  }
  onMount(() => {
    mounted = true;
    return () => { learningClock?.destroy(); learningClock = null; mounted = false; dialogueLifetime.abort(); };
  });

  let observingSimulator = false;
  let simulatorComponent, simulatorBusy = false;
  let questionPresentation = null;
  let reviewSaveFailed = false;
  const turnClock = createSparcTurnClock(Date.now, failed => { reviewSaveFailed = failed; });
  let renderVersion = 0;
  async function observeTurn(scope, messages, headings, question, completed, restoring) {
    const version = ++renderVersion;
    await tick();
    if (!mounted || version !== renderVersion || restoring) return;
    questionPresentation = turnClock.observe(scope, messages, headings, question?.id,
      questionTurnStart(messages, headings, question), completed);
  }
  let simulationView = null;
  function learnerPersonas(currentDisplay) {
    const parse = currentDisplay.instructionalController?.learningPreview ? parseSparcPreviewPersonas : parseSparcPersonas;
    return parse({ student: Meteor.user()?.profile?.sparcPersona, teacher: engine.curUnit.sparcsession.teacherPersona });
  }
  function simulationTutor(mockRun, personas) {
    const provider = createSparcDialogueOpenRouterProvider({
      personas,
      contentLanguage: Session.get('currentTdfFile')?.tdfs?.tutor?.setspec?.contentLanguage,
      readingLevel: resolveSparcReadingLevel(engine.curUnit.sparcsession.readingLevel),
      policyId: mockRun.policyId, tdfId: mockRun.TDFId, sessionId: mockRun.sessionID, mockRun,
    });
    return { generateTutorUtterance: provider.generateTutorUtterance, generateOrientation: provider.generateOrientation,
      orientationMode: resolveSparcSessionOrientationMode(engine.curUnit) };
  }

  async function startCategorizedDialogue(currentDisplay, scope) {
    if (dialogueSubmitPending && startedDialogueScope === scope) return;
    const signal = dialogueLifetime.signal;
    startedDialogueScope = scope;
    dialogueInitialized = false;
    dialogueSubmitPending = true;
    dialogueActivity = 'common.loading';
    dialogueSubmitError = '';
    dialogueSubmitErrorDetail = '';
    const timestamp = Date.now();
    try {
      restoringDialogue = !initialPresentationComplete && readSparcResumeSnapshot({
        userId, TDFId: tdfId, levelUnit, pageKey: currentDisplay.pageKey, display: currentDisplay,
      }).retainedHistoryRecords.length > 0;
      const personas = learnerPersonas(currentDisplay);
      const provider = createSparcDialogueOpenRouterProvider({
        personas,
        contentLanguage: Session.get('currentTdfFile')?.tdfs?.tutor?.setspec?.contentLanguage,
        readingLevel: resolveSparcReadingLevel(engine.curUnit.sparcsession.readingLevel), onActivity: activity => { if (!signal.aborted && mounted && dialogueScope === scope) reportDialogueActivity(activity); }, ...(isSparcCategorizedPolicy(currentDisplay.instructionalController?.policyId) ? { moveLibrary: sparcMoveLibraryClient } : {}), policyId: currentDisplay.instructionalController.policyId,
        tdfId, sessionId: openRouterSession.sessionIdForScope({ tdfId, attemptId, pageKey: currentDisplay.pageKey }) });
      await provider.prepareAssessment(currentDisplay);
      signal.throwIfAborted();
      const result = await commitSparcAutoTutorDocumentLoad({ signal, engine, currentDisplay, personas, onFeedback: turnClock.arm, tdfId, userId, attemptId, levelUnit,
        scoreLearnerResponse: provider.scoreLearnerResponse, generateTutorUtterance: provider.generateTutorUtterance,
        generateOrientation: provider.generateOrientation,
        onNodeValues: async values => {
          if (signal.aborted || !mounted || dialogueScope !== scope) return;
          dispatchSparcNodeValues(values, timestamp); await tick();
        },
      });
      if (signal.aborted || !mounted || dialogueScope !== scope) return;
      dispatch('runtimewatchedstatechanged');
      dispatchSparcNodeValues(result.sparcNodeValues, timestamp);
      dialogueInitialized = true;
    } catch (error) {
      if (signal.aborted || !mounted || dialogueScope !== scope) return;
      dispatchSparcNodeValues(readSparcResumeSnapshot({ userId, TDFId: tdfId, levelUnit,
        pageKey: currentDisplay.pageKey, display: currentDisplay }).nodeValues, timestamp);
      dialogueSubmitError = platformText('sparc.serviceError');
      dialogueSubmitErrorDetail = dialogueSubmissionErrorDetail(error);
      clientConsole(1, '[SPARC][Dialogue] initialization failed', { detail: dialogueSubmitErrorDetail });
    } finally {
      if (!signal.aborted && mounted && dialogueScope === scope) dialogueSubmitPending = false;
      if (!signal.aborted && mounted && dialogueScope === scope) {
        await tick();
        const nextControl = surfaceElement?.querySelector('[data-node-id="instructional-choice-menu"] button:not(:disabled)')
          || surfaceElement?.querySelector('textarea:not(:disabled):not([readonly]), input:not(:disabled):not([readonly])');
        if (dialogueScroll?.isFollowing()) {
          focusDialogueControl(nextControl);
          dialogueScroll.schedule();
        }
      }
    }
  }

  function handleFeedbackContent(event) {
    dispatch('feedbackcontent', event.detail);
  }

  function dialogueSubmissionErrorDetail(error) {
    const value = error && typeof error === 'object' ? error : {};
    const code = typeof value.error === 'string' ? value.error.trim() : '';
    const message = typeof value.reason === 'string' && value.reason.trim()
      ? value.reason.trim()
      : (error instanceof Error && error.message.trim()
        ? error.message.trim()
        : String(error || 'Unknown error'));
    return redactSparcDialogueDiagnosticText(
      `${code ? `${code}: ` : ''}${message}`
    ).replace(/\s+/g, ' ').slice(0, 800);
  }

  function buildInitialNodeValues(nodes = [], values = {}) {
    for (const node of nodes) {
      if (!node || typeof node !== 'object') {
        continue;
      }
      if (node.nodeType === 'group') {
        buildInitialNodeValues(node.children || [], values);
        continue;
      }
      if (!node.id) {
        continue;
      }
      if (node.atomType === 'dropdown') {
        values[node.id] = node.selected ?? node.value ?? '';
      } else if (node.atomType === 'checkbox') {
        values[node.id] = node.checked === true;
      } else {
        values[node.id] = node.value ?? '';
      }
    }
    return values;
  }

  function mergeRuntimeNodeValues(baseValues, runtimeValues) {
    if (!runtimeValues || typeof runtimeValues !== 'object' || Array.isArray(runtimeValues)) {
      return baseValues;
    }
    return {
      ...baseValues,
      ...runtimeValues,
    };
  }

  function applyInitialStateNodeValues(values = {}, initialState = []) {
    const nextValues = { ...values };
    for (const write of initialState || []) {
      const nodeId = typeof write?.target?.nodeId === 'string' ? write.target.nodeId.trim() : '';
      const key = typeof write?.key === 'string' ? write.key.trim() : '';
      if (!nodeId || !key) {
        continue;
      }
      if (key === 'value' || key === 'message' || key === 'text') {
        nextValues[nodeId] = write.value;
      } else if (key === 'correctness' || key === 'visible') {
        nextValues[`${nodeId}::${key}`] = write.value;
      }
    }
    return nextValues;
  }

  function isSubmitButton(node) {
    const label = String(node?.label || node?.value || '').trim().toLowerCase();
    return /done|submit|check/.test(label);
  }

  function hasProductionRules() {
    return Array.isArray(sparcDisplay?.productionRules);
  }

  function collectDefaultSubmissionValues(nodes = [], values = {}) {
    for (const candidate of nodes || []) {
      if (!candidate || typeof candidate !== 'object') {
        continue;
      }
      if (candidate.nodeType === 'atomic' && candidate.id && candidate.atomType === 'checkbox') {
        values[candidate.id] = candidate.checked === true;
      }
      if (Array.isArray(candidate.children)) {
        collectDefaultSubmissionValues(candidate.children, values);
      }
      if (Array.isArray(candidate.panels)) {
        for (const panel of candidate.panels) {
          collectDefaultSubmissionValues(panel.children || [], values);
        }
      }
    }
    return values;
  }

  function collectAnswerSubmissionValues(values = {}) {
    const answerValues = {};
    for (const [key, value] of Object.entries(values || {})) {
      if (key.includes('::') || key === SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY) {
        continue;
      }
      answerValues[key] = value;
    }
    return answerValues;
  }

  function isAutoTutorDialogueDisplay(candidate) {
    return candidate?.unitType === 'sparc-autotutor-dialogue';
  }

  function flattenNodes(nodes = [], collected = []) {
    for (const node of nodes || []) {
      if (!node || typeof node !== 'object') {
        continue;
      }
      collected.push(node);
      if (Array.isArray(node.children)) {
        flattenNodes(node.children, collected);
      }
      if (Array.isArray(node.panels)) {
        for (const panel of node.panels) {
          flattenNodes(panel?.children || [], collected);
        }
      }
    }
    return collected;
  }

  function dialogueNodes(nodes = [], options = {}) {
    const includeOpening = options.includeOpening === true;
    return flattenNodes(nodes).filter((node) => (
      (node?.atomType === 'dialogue-utterance' || (node?.atomType === 'html-block' && node?.turnEventId) || node?.id === 'instructional-choice-menu' || (node?.groupType === 'button-group' && node.id?.endsWith(':selected')))
      // Grouped instructions are presentation containers, not another primitive.
      // flattenNodes visits their children; the projector groups those exactly once.
      && !(node.turnEventId && node.id === `${node.turnEventId}:instruction` && Array.isArray(node.children))
      && (includeOpening || node.id !== 'opening-tutor-message')
    ));
  }

  function firstNodeById(nodes = [], id) {
    return flattenNodes(nodes).find((node) => node?.id === id) || null;
  }

  function firstNodeByAtomType(nodes = [], atomType) {
    return flattenNodes(nodes).find((node) => node?.atomType === atomType) || null;
  }

  function dialoguePrompt(nodes = []) {
    const opening = firstNodeById(nodes, 'opening-tutor-message') || firstNodeByAtomType(nodes, 'dialogue-utterance');
    const value = opening?.value;
    return typeof value === 'string' && value.trim() ? value.trim() : '';
  }

  function dialogueInputNodes(nodes = []) {
    return flattenNodes(nodes).filter((node) => (
      node?.atomType === 'text-input'
      && node.id === 'learner-response-input'
    ));
  }

  function dialogueInputValuePatch(nodes = [], values = {}) {
    return dialogueInputNodes(nodes).reduce((patch, inputNode) => {
      if (Object.prototype.hasOwnProperty.call(values, inputNode.id)) {
        patch[inputNode.id] = values[inputNode.id];
      }
      return patch;
    }, {});
  }

  function clearedDialogueInputValuePatch(nodes = []) {
    return dialogueInputNodes(nodes).reduce((patch, inputNode) => ({
      ...patch,
      [inputNode.id]: '',
    }), {});
  }

  function handleNodeValueChange(nodeId, value) {
    if (!simulationView && nodeId === 'learner-response-input' && value !== '') turnClock.input();
    nodeValues = {
      ...nodeValues,
      [nodeId]: value,
    };
    if (typeof onAuthoringNodeValueChange === 'function') {
      onAuthoringNodeValueChange(nodeId, value);
    }
  }

  function handleNodeValueCommit(nodeId, value) {
    nodeValues = {
      ...nodeValues,
      [nodeId]: value,
    };
    if (authoringSelectOnly) {
      if (typeof onAuthoringNodeValueChange === 'function') {
        onAuthoringNodeValueChange(nodeId, value);
      }
      return;
    }
    if (value === undefined || value === null || value === '') {
      return;
    }
    void handleSparcAction({
      submittedNodes: {
        [nodeId]: value,
      },
      triggeredBy: nodeId,
      timestamp: Date.now(),
    });
  }

  function clearDialogueInputs() {
    const clearedValues = clearedDialogueInputValuePatch(realizedSparcDisplay?.nodes);
    if (Object.keys(clearedValues).length === 0) {
      return;
    }
    nodeValues = {
      ...nodeValues,
      ...clearedValues,
    };
    dialogueInputResetVersion += 1;
  }

  function restoreDialogueInputs(values) {
    if (Object.keys(values).length === 0) {
      return;
    }
    nodeValues = {
      ...nodeValues,
      ...values,
    };
    dialogueInputResetVersion += 1;
  }

  function handleButtonActivate(node, nextTargetOption = null) {
    if (authoringSelectOnly) {
      handleNodeFocus(node?.id);
      return;
    }
    const buttonSubmission = node?.id
      ? { [node.id]: node.value ?? node.submitValue ?? buttonLabel(node) }
      : {};
    if ((node?.menuId && node?.optionId) || node?.questionId) {
      return submitAutoTutorDialogue({ submittedNodes: {
        ...buttonSubmission,
        ...(nextTargetOption ? { [nextTargetOption.id]: nextTargetOption.value } : {}),
      }, triggeredBy: node.id, timestamp: Date.now() });
    }
    if (!isSubmitButton(node)) {
      void handleSparcAction({
        submittedNodes: buttonSubmission,
        triggeredBy: node?.id,
        focusedNodeId: activeNodeId || undefined,
        timestamp: Date.now(),
      });
      return;
    }
    const submission = {
      submittedNodes: hasProductionRules()
        ? {
            ...collectDefaultSubmissionValues(sparcDisplay?.nodes),
            ...collectAnswerSubmissionValues(nodeValues),
            ...buttonSubmission,
          }
        : {
            ...collectAnswerSubmissionValues(nodeValues),
            ...buttonSubmission,
          },
      triggeredBy: node?.id,
      focusedNodeId: activeNodeId || undefined,
      timestamp: Date.now(),
    };
    if (isAutoTutorDialogueDisplay(sparcDisplay)) {
      void submitAutoTutorDialogue(submission);
      return;
    }
    void handleSparcSubmit(submission);
  }

  function handleNodeEnter(nodeId, value) {
    if (
      !isAutoTutorDialogueDisplay(sparcDisplay)
      || nodeId !== 'learner-response-input'
      || authoringSelectOnly
    ) {
      return false;
    }
    const learnerText = String(value ?? '');
    nodeValues = {
      ...nodeValues,
      [nodeId]: learnerText,
    };
    void submitAutoTutorDialogue({
      submittedNodes: {
        ...collectDefaultSubmissionValues(sparcDisplay?.nodes),
        ...collectAnswerSubmissionValues({
          ...nodeValues,
          [nodeId]: learnerText,
        }),
        ...(autoTutorDialogueSubmitNode?.id
          ? { [autoTutorDialogueSubmitNode.id]: autoTutorDialogueSubmitNode.value ?? autoTutorDialogueSubmitNode.submitValue ?? buttonLabel(autoTutorDialogueSubmitNode) }
          : {}),
      },
      triggeredBy: autoTutorDialogueSubmitNode?.id || nodeId,
      focusedNodeId: activeNodeId || undefined,
      timestamp: Date.now(),
    });
    return true;
  }

  function handleNodeFocus(nodeId) {
    if (!nodeId || activeNodeId === nodeId) {
      return;
    }
    activeNodeId = nodeId;
    if (typeof onAuthoringNodeFocus === 'function') {
      onAuthoringNodeFocus(nodeId);
    }
    if (authoringSelectOnly) {
      return;
    }
    void handleSparcAction({
      submittedNodes: {},
      triggeredBy: nodeId,
      eventType: 'focus-changed',
      timestamp: Date.now(),
    });
  }

  function buttonLabel(node) {
    return String(node?.label || node?.value || '').trim();
  }

  function getProgressiveNodeOperations(values = {}) {
    const operations = values?.[SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY];
    return Array.isArray(operations) ? operations : [];
  }

  function describeSparcBoundaryContext(candidateDisplay, source) {
    const displayRecord = candidateDisplay && typeof candidateDisplay === 'object' ? candidateDisplay : {};
    const pageKey = typeof displayRecord.pageKey === 'string' && displayRecord.pageKey.trim()
      ? displayRecord.pageKey.trim()
      : 'missing';
    return `${source}; pageKey=${pageKey}; tdfId=${tdfId || 'missing'}; unit=${levelUnit ?? 'missing'}; hasUserId=${Boolean(userId)}; hasAttemptId=${Boolean(attemptId)}`;
  }

  function currentSparcProgressiveNodeOperations() {
    const operations = runtimeNodeValues?.[SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY];
    return Array.isArray(operations) ? operations : [];
  }

  function buildOptimisticDialogueLearnerValues(candidateDisplay, sparcResult) {
    if (!isSparcAutoTutorDisplay(candidateDisplay)) return {};
    const question = latestDialogueQuestion;
    const responseFormat = sparcQuestionFormatFromAction(question?.action);
    const choice = isSparcChoiceFormat(responseFormat)
      ? parseSparcQuestionChoices(question.choices, responseFormat).find(option =>
        sparcResult.triggeredBy === `${question.id}:answer:${option.id}`
        && sparcResult.submittedNodes?.[sparcResult.triggeredBy] === option.id)
      : undefined;
    // A clicked answer is represented by its original option, not a learner
    // utterance. Typed/cloze responses still receive their own message.
    if (choice) return { [`${sparcResult.triggeredBy}::correctness`]: choice.correct ? 'correct' : 'incorrect' };
    const learnerText = String(sparcResult?.submittedNodes?.['learner-response-input'] ?? '').trim();
    if (!learnerText) return {};
    const eventId = `optimistic:${sparcResult.timestamp}:${sparcResult.triggeredBy || 'submit'}`;
    const learnerId = `${eventId}:learner`;
    return {
      [SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY]: [
        ...currentSparcProgressiveNodeOperations(),
        { type: 'append-node-if-missing', boxId: 'dialogue-flow', node: {
          id: learnerId, nodeType: 'atomic', atomType: 'dialogue-utterance', speaker: 'learner',
          value: learnerText, turnEventId: eventId, optimistic: true,
        } },
      ],
    };
  }

  function dispatchRuntimeEvent(event) {
    dispatch('runtimeevent', event);
  }

  function dispatchSparcNodeValues(sparcNodeValues, timestamp) {
    if (Object.keys(sparcNodeValues).length === 0) {
      return;
    }
    dispatchRuntimeEvent({
      type: 'SPARC_ACTION',
      timestamp,
      sparcNodeValues,
    });
  }

  function currentSparcControllerDisplay(source) {
    if (!display) {
      throw new Error(describeSparcBoundaryContext(display, `${source} SPARC session is missing controller display`));
    }
    const resolvedDisplay = resolveSparcControllerDisplay(display, source);
    if (!resolvedDisplay) {
      throw new Error(describeSparcBoundaryContext(display, `${source} SPARC session has invalid controller display`));
    }
    return resolvedDisplay;
  }

  function withSimulationActivity(detail) {
    if (detail?.eventType !== 'simulation-observation' && simulationActivities.size === 1) {
      const activity = [...simulationActivities.values()][0];
      detail = { ...detail, simulationActivity: { ...activity, origin: 'input', eventName: 'host-action', sourceEventId: `${activity.attemptId}:host:${crypto.randomUUID()}` } };
    }
    return detail;
  }

  function markCompletedSimulations(attempts) {
    for (const [nodeId, activity] of simulationActivities) if (attempts.includes(activity.attemptId)) simulationHosts.get(nodeId)?.complete();
  }

  async function handleSparcAction(detail) {
    detail = withSimulationActivity(detail);
    const scope = dialogueScope;
    if (subsetKind !== 'question' && detail?.eventType !== 'simulation-observation') {
      return;
    }
    const currentDisplay = currentSparcControllerDisplay('[SparcSessionSurface] SPARC action');
    if (isSparcAutoTutorDisplay(currentDisplay)) {
      return;
    }
    const pageKey = typeof currentDisplay.pageKey === 'string' ? currentDisplay.pageKey.trim() : '';
    const hasProductionRuleSource = Array.isArray(currentDisplay.productionRules);
    if (!pageKey || !hasProductionRuleSource) {
      return;
    }
    const sparcResult = resolveSparcControllerResult(currentDisplay, detail || {}, '[SparcSessionSurface]');
    if (!sparcResult) {
      throw new Error(describeSparcBoundaryContext(currentDisplay, '[SparcSessionSurface] SPARC action received for non-SPARC display'));
    }
    const { sparcNodeValues, completedSimulationAttempts = [] } = await commitSparcProductionRuleAction({
      engine,
      currentDisplay,
      sparcResult,
      tdfId,
      userId,
      attemptId,
      levelUnit,
    });
    markCompletedSimulations(completedSimulationAttempts);
    if (!mounted || dialogueScope !== scope) return;
    dispatch('runtimewatchedstatechanged');
    dispatchSparcNodeValues(sparcNodeValues, sparcResult.timestamp);
  }

  async function commitSparcSubmitProductionRules(detail, submissionPresentation) {
    const scope = dialogueScope;
    const signal = dialogueLifetime.signal;
    if (subsetKind !== 'question') {
      return { canSubmit: true };
    }
    const currentDisplay = currentSparcControllerDisplay('[SparcSessionSurface] SPARC submit');
    if (isSparcAutoTutorDisplay(currentDisplay)) {
      const sparcResult = resolveSparcControllerResult(currentDisplay, detail || {}, '[SparcSessionSurface]');
      if (!sparcResult) {
        throw new Error(describeSparcBoundaryContext(currentDisplay, '[SparcSessionSurface] SPARC dialogue submit received for non-SPARC display'));
      }
      const personas = learnerPersonas(currentDisplay);
      const provider = createSparcDialogueOpenRouterProvider({
        personas,
        contentLanguage: Session.get('currentTdfFile')?.tdfs?.tutor?.setspec?.contentLanguage,
        readingLevel: resolveSparcReadingLevel(engine.curUnit.sparcsession.readingLevel), onActivity: activity => { if (mounted && dialogueScope === scope) reportDialogueActivity(activity); }, ...(isSparcCategorizedPolicy(currentDisplay.instructionalController?.policyId) ? { moveLibrary: sparcMoveLibraryClient } : {}),
        ...(currentDisplay.instructionalController?.policyId ? { policyId: currentDisplay.instructionalController.policyId } : {}),
        tdfId: typeof tdfId === 'string' ? tdfId : null,
        sessionId: openRouterSession.sessionIdForScope({
          tdfId,
          attemptId,
          pageKey: currentDisplay.pageKey,
        }),
      });
      const optimisticValues = buildOptimisticDialogueLearnerValues(currentDisplay, sparcResult);
      if (Object.keys(optimisticValues).length > 0) {
        dispatchSparcNodeValues({
          ...optimisticValues,
          ...clearedDialogueInputValuePatch(currentDisplay.nodes),
        }, sparcResult.timestamp);
      }
      let result;
      try {
        result = await commitSparcAutoTutorSubmit({
          signal,
          submissionPresentation,
          engine,
          currentDisplay,
          onFeedback: turnClock.arm,
          sparcResult: { ...sparcResult, questionPresentation },
          personas,
          tdfId,
          userId,
          attemptId,
          levelUnit,
          scoreLearnerResponse: provider.scoreLearnerResponse,
          generateTutorUtterance: provider.generateTutorUtterance,
          generateOrientation: provider.generateOrientation,
          onNodeValues: async values => {
            if (!mounted || dialogueScope !== scope) return;
            // These values follow durable history acceptance, including assessment.
            // Show credited progress while feedback and instruction are still pending.
            pendingAutoTutorProgressSnapshot = null;
            dispatchSparcNodeValues(values, sparcResult.timestamp);
            await tick();
          },
        });
      } catch (error) {
        if (!mounted || dialogueScope !== scope) throw error;
        // Accepted assessment/selection remains visible even if the subsequent provider call fails.
        dispatchSparcNodeValues(readSparcResumeSnapshot({ userId, TDFId: tdfId, levelUnit,
          pageKey: currentDisplay.pageKey, display: currentDisplay }).nodeValues, sparcResult.timestamp);
        throw error;
      }
      if (!mounted || dialogueScope !== scope) return { canSubmit: false, dialogueSubmit: true };
      dispatch('runtimewatchedstatechanged');
      dispatchSparcNodeValues(result.sparcNodeValues, sparcResult.timestamp);
      return { canSubmit: false, dialogueSubmit: true };
    }
    const pageKey = typeof currentDisplay.pageKey === 'string' ? currentDisplay.pageKey.trim() : '';
    const hasProductionRuleSource = Array.isArray(currentDisplay.productionRules);
    if (!pageKey || !hasProductionRuleSource) {
      return { canSubmit: true, productionRuleSubmit: false };
    }
    const sparcResult = resolveSparcControllerResult(currentDisplay, detail || {}, '[SparcSessionSurface]');
    if (!sparcResult) {
      throw new Error(describeSparcBoundaryContext(currentDisplay, '[SparcSessionSurface] SPARC submit received for non-SPARC display'));
    }
    Object.assign(sparcResult, withSimulationActivity(sparcResult));
    const triggeredBy = typeof sparcResult.triggeredBy === 'string' ? sparcResult.triggeredBy : '';
    const submittedNodes = triggeredBy && Object.prototype.hasOwnProperty.call(sparcResult.submittedNodes, triggeredBy)
      ? { [triggeredBy]: sparcResult.submittedNodes[triggeredBy] }
      : sparcResult.submittedNodes;
    const result = await commitSparcProductionRuleAction({
      engine,
      currentDisplay,
      sparcResult: {
        ...sparcResult,
        submittedNodes,
      },
      tdfId,
      userId,
      attemptId,
      levelUnit,
    });
    dispatch('runtimewatchedstatechanged');
    markCompletedSimulations(result.completedSimulationAttempts || []);
    dispatchSparcNodeValues(result.sparcNodeValues, sparcResult.timestamp);
    return {
      canSubmit: result.classifications.includes('correct'),
      productionRuleSubmit: true,
    };
  }

  async function handleSparcSubmit(detail, submissionPresentation) {
    const { canSubmit, productionRuleSubmit } = await commitSparcSubmitProductionRules(detail, submissionPresentation);
    if (!canSubmit) {
      return;
    }
    if (productionRuleSubmit) {
      dispatch('forceadvance', { reason: 'SPARC Done' });
      return;
    }
    const sparcResult = resolveSparcControllerResult(display, detail || {}, '[SparcSessionSurface]');
    if (!sparcResult) {
      throw new Error(describeSparcBoundaryContext(display, '[SparcSessionSurface] SPARC result received for non-SPARC display'));
    }
    dispatchRuntimeEvent({
      type: 'SUBMIT',
      userAnswer: '__SPARC_COMPLETED__',
      timestamp: sparcResult.timestamp,
      source: 'sparc',
      sparcResult,
    });
  }

  async function submitAutoTutorDialogue(detail) {
    if (dialogueSubmitPending) {
      return;
    }
    // Submit and Enter share the same empty-response boundary. Menu and
    // multiple-choice buttons carry their own bindings and bypass this guard.
    if (detail?.triggeredBy === 'learner-response-submit'
      && !String(detail?.submittedNodes?.['learner-response-input'] ?? '').trim()) {
      focusDialogueControl(surfaceElement?.querySelector('[data-node-id="learner-response-input"]'));
      return;
    }
    const submissionScope = dialogueScope;
    // Capture the actual control before the pending state disables/replaces it.
    const submittedButton = Array.from(surfaceElement?.querySelectorAll('button[data-node-id]') || [])
      .find(button => button.getAttribute('data-node-id') === detail?.triggeredBy);
    const displayedQuestion = autoTutorDialogueMessages.flatMap(node => node.children || [node])
      .filter(node => node.component === 'question' || String(node.id).endsWith(':question')).at(-1);
    const submissionPresentation = {
      displayedQuestionId: displayedQuestion?.id || null,
      submittedButtonPresent: !!submittedButton,
      submittedButtonDisabled: submittedButton ? submittedButton.disabled : null,
      submittedButtonSelected: submittedButton?.hasAttribute('aria-pressed') ? submittedButton.getAttribute('aria-pressed') === 'true' : null,
      submissionPending: dialogueSubmitPending,
    };
    pendingAutoTutorProgressSnapshot = autoTutorProgressSnapshot;
    dialogueSubmitPending = true;
    dialogueActivity = 'common.loading';
    dialogueSubmitError = '';
    dialogueSubmitErrorDetail = '';
    const submittedInputValues = dialogueInputValuePatch(
      realizedSparcDisplay?.nodes,
      detail?.submittedNodes,
    );
    clearDialogueInputs();
    try {
      await handleSparcSubmit(detail, submissionPresentation);
    } catch (error) {
      if (!mounted || dialogueScope !== submissionScope) return;
      restoreDialogueInputs(submittedInputValues);
      dispatchSparcNodeValues(submittedInputValues, detail?.timestamp);
      dialogueSubmitError = platformText('sparc.serviceError');
      dialogueSubmitErrorDetail = dialogueSubmissionErrorDetail(error);
      clientConsole(1, '[SPARC][Dialogue] submission failed', {
        detail: dialogueSubmitErrorDetail,
      });
    } finally {
      if (mounted && dialogueScope === submissionScope) {
        dialogueSubmitPending = false;
        pendingAutoTutorProgressSnapshot = null;
        await tick();
        const nextControl = surfaceElement?.querySelector('[data-node-id="instructional-choice-menu"] button:not(:disabled)')
          || surfaceElement?.querySelector('textarea:not(:disabled):not([readonly]), input:not(:disabled):not([readonly])');
        if (dialogueScroll?.isFollowing()) {
          focusDialogueControl(nextControl);
          dialogueScroll.schedule();
        }
      }
    }
  }

  function handleAutoTutorContinue() {
    dispatch('forceadvance', { reason: 'SPARC AutoTutor Complete' });
  }

  function isVerticallyScrollable(element) {
    if (!element) {
      return false;
    }
    const style = window.getComputedStyle(element);
    return (
      (style.overflowY === 'auto' || style.overflowY === 'scroll')
      && element.scrollHeight > element.clientHeight
    );
  }

  function scrollSparcScrollableNodesToBottom() {
    if (!surfaceElement || typeof window === 'undefined') {
      return;
    }
    const candidates = [surfaceElement, ...surfaceElement.querySelectorAll('*')];
    for (const element of candidates) {
      if (isVerticallyScrollable(element)) {
        element.scrollTop = element.scrollHeight;
      }
    }
  }

  async function scrollAfterProgressiveNodeAdditions() {
    if (autoTutorDialogueMode) return;
    await tick();
    if (typeof window === 'undefined') {
      return;
    }
    window.requestAnimationFrame(() => {
      if (!autoTutorDialogueMode) scrollSparcScrollableNodesToBottom();
    });
  }

  function buildAutoTutorDialogueSignature(messages = []) {
    return messages.map((message) => [
      message?.id || '',
      message?.speaker || '',
      message?.value || '',
      (message?.children || []).map(child => `${child.id}:${child.value ?? child.label ?? ''}`).join('|'),
    ].join(':')).join('|');
  }

  // A bridge can own the heading even when the question belongs to a later
  // message. Use the same visual-turn boundaries as the conversation.
  function questionTurnStart(messages, starts, question) {
    if (!question) return;
    let start;
    for (const message of messages) {
      if (starts.has(message.id)) start = message.id;
      if (message.turnEventId === question.turnEventId && (message.id === question.id || message.children?.some(child => child.id === question.id))) {
        return start;
      }
    }
  }

  function showTurnSpeaker(messages, index, starts) {
    const node = messages[index];
    if (starts.has(node.id)) return true;
    for (let prior = index - 1; prior >= 0; prior--) {
      const previous = messages[prior];
      if (previous.navigationOnly && !previous.value) {
        if (starts.has(previous.id)) return true;
        continue;
      }
      if (previous.atomType === 'dialogue-utterance') {
        return (node.speaker === 'learner') !== (previous.speaker === 'learner');
      }
      if (starts.has(previous.id)) return true;
    }
    return true;
  }

  function focusTextResponse(element) {
    tick().then(() => {
      if (!element.isConnected || !dialogueScroll?.isFollowing()) return;
      focusDialogueControl(element.querySelector('textarea, input'));
      dialogueScroll.schedule();
    });
  }

  function followDialogue(element) {
    const controller = createSparcDialogueScroll(element, element.querySelector('.sparc-auto-tutor-content'));
    dialogueScroll = controller;
    return {
      destroy() {
        controller.destroy();
        if (dialogueScroll === controller) dialogueScroll = undefined;
      },
    };
  }

  // This surface owns both the floating Progress control and the conversation.
  // Reserve its measured footprint only when it would cover the first history
  // row at scrollTop=0; keep desktop rows and other conversation starts compact.
  function keepHistoryClearOfProgress(content) {
    const viewport = content.parentElement;
    let summary = toolsPresentation === 'standalone'
      ? viewport.parentElement.querySelector('.sparc-auto-tutor-progress-popout > summary') : null;
    let clearance = 0;
    let observedRow;
    const fit = () => {
      if (!summary || !summary.isConnected) return;
      const heading = content.firstElementChild?.matches('.sparc-dialogue-turn-heading') ? content.firstElementChild : null;
      if (heading) {
        const control = summary.getBoundingClientRect();
        const rect = heading.getBoundingClientRect();
        const gap = parseFloat(getComputedStyle(content).rowGap);
        const unpaddedTop = rect.top + viewport.scrollTop - clearance;
        // The Progress toggle is physically at the upper right. Reserve only
        // its width inside the first heading, so long KC labels wrap around it.
        heading.style.paddingRight = unpaddedTop < control.bottom
          ? `${Math.max(0, rect.right - control.left + gap)}px` : '';
      }
      const first = content.firstElementChild?.matches('.sparc-dialogue-turn-label, .sparc-dialogue-turn-heading')
        ? content.firstElementChild.nextElementSibling : content.firstElementChild;
      // The menu owns a wrapper around its measured history row.
      const row = first?.matches('.sparc-agent-prediction') ? first
        : first?.querySelector('.sparc-student-move-history .sparc-student-menu-size');
      if (row !== observedRow) {
        if (observedRow) observer.unobserve(observedRow);
        observedRow = row;
        if (row) observer.observe(row);
      }
      let next = 0;
      if (row) {
        const control = summary.getBoundingClientRect();
        const rect = row.getBoundingClientRect();
        const unpaddedTop = rect.top + viewport.scrollTop - clearance;
        if (rect.left < control.right && rect.right > control.left) {
          const gap = parseFloat(getComputedStyle(content).rowGap);
          next = Math.max(0, control.bottom - unpaddedTop + gap);
        }
      }
      if (Math.abs(next - clearance) > 0.5) {
        clearance = next;
        content.style.paddingBlockStart = `${clearance}px`;
      }
    };
    const observer = new ResizeObserver(fit);
    observer.observe(content);
    observer.observe(viewport);
    let unsubscribe;
    if (toolsPresentation === 'learner-route') {
      unsubscribe = toolsContext.element.subscribe(element => {
        if (summary) observer.unobserve(summary);
        summary = element;
        if (summary) observer.observe(summary);
        fit();
      });
    } else if (summary) observer.observe(summary);
    const children = new MutationObserver(fit);
    children.observe(content, { childList: true });
    fit();
    return { destroy() {
      observer.disconnect();
      children.disconnect();
      unsubscribe?.();
    } };
  }

  async function scrollAutoTutorChatToLatest() {
    await tick();
    dialogueScroll?.schedule();
  }

  $: sparcDisplay = resolveSparcControllerDisplay(display, '[SparcSessionSurface]');
  $: feedbackRevealSignature = [
    subsetKind,
    feedbackMessage,
    correctAnswer,
    feedbackUserAnswer,
    isCorrect ? 'correct' : 'incorrect',
    isTimeout ? 'timeout' : 'answered',
  ].join('::');
  $: if (!feedbackVisible) {
    lastFeedbackRevealSignature = '';
  }
  $: if (feedbackVisible && lastFeedbackRevealSignature !== feedbackRevealSignature) {
    lastFeedbackRevealSignature = feedbackRevealSignature;
    dispatch('reviewrevealstarted', {
      subsetKind,
      transitionDurationMs: 0,
      timestamp: Date.now(),
    });
  }
  $: progressiveNodeOperations = getProgressiveNodeOperations(runtimeNodeValues);
  $: topLevelNodes = sparcDisplay
    ? applySparcProgressiveNodeOperations(sparcDisplay.nodes || [], progressiveNodeOperations)
    : [];
  $: realizedSparcDisplay = sparcDisplay
    ? { ...sparcDisplay, nodes: topLevelNodes }
    : null;
  $: boxedNodeGroups = realizedSparcDisplay
    ? buildSparcBoxedNodeGroups(realizedSparcDisplay).filter((group) => group.nodes.length > 0)
    : [];
  $: usesBoxLayout = boxedNodeGroups.length > 0;
  $: authoredNodeValues = applyInitialStateNodeValues(
    buildInitialNodeValues(topLevelNodes, {}),
    sparcDisplay?.initialState || [],
  );
  $: nodeValues = mergeRuntimeNodeValues(authoredNodeValues, runtimeNodeValues);
  // Project the mock replay only for display. Keep the learner's in-progress
  // input, history, submission handlers and runtime snapshot independent.
  $: conversationValues = simulationView ? projectSparcReplayStateToNodeValues(simulationView) : nodeValues;
  $: conversationNodes = simulationView
    ? applySparcProgressiveNodeOperations(sparcDisplay.nodes || [], getProgressiveNodeOperations(conversationValues))
    : topLevelNodes;
  $: autoTutorDialogueMode = isAutoTutorDialogueDisplay(sparcDisplay);
  $: currentAutoTutorProgressSnapshot = buildSparcAutoTutorProgressSnapshot({
    display: sparcDisplay,
    runtimeNodeValues: conversationValues,
  });
  $: autoTutorProgressSnapshot = selectSparcAutoTutorProgressSnapshotForRender({
    currentSnapshot: currentAutoTutorProgressSnapshot,
    pendingSnapshot: pendingAutoTutorProgressSnapshot,
    submissionPending: !simulationView && dialogueSubmitPending,
  });
  $: if (toolsRegistration && attemptId) toolsRegistration.update({
    scope: JSON.stringify([userId, tdfId, attemptId, levelUnit]),
    progress: autoTutorDialogueMode ? autoTutorProgressSnapshot : null,
    simulator: simulatorComponent && !observingSimulator
      ? { busy: simulatorBusy, open: simulatorComponent.openSetup } : undefined,
  });
  $: autoTutorDialogueCompleted = autoTutorDialogueMode && currentAutoTutorProgressSnapshot.completed
    && (!isSparcCategorizedPolicy(sparcDisplay?.instructionalController?.policyId) || !dialogueSubmitPending);
  $: categorizedDialogue = autoTutorDialogueMode && isSparcCategorizedPolicy(sparcDisplay?.instructionalController?.policyId);
  $: dialogueScope = JSON.stringify([userId, tdfId, attemptId, levelUnit, sparcDisplay?.pageKey]);
  $: if (readinessScope !== dialogueScope) {
    dialogueLifetime.abort();
    dialogueLifetime = new AbortController();
    dialogueSubmitPending = false;
    readinessScope = dialogueScope;
    figureReadyKeys = new Set();
    figureFailedKeys = new Set();
    initialPresentationComplete = false;
    restoringDialogue = false;
    restoreRevealPending = false;
    checkedContentIds = new Set();
    removedContentIds = new Set();
    removalError = '';
  }
  $: reportFigureState = figureStateReporter(dialogueScope);
  $: if (mounted && categorizedDialogue && engine && userId && tdfId && attemptId && subsetKind === 'question'
    && startedDialogueScope !== dialogueScope && !dialogueSubmitPending) {
    startCategorizedDialogue(sparcDisplay, dialogueScope);
  }
  $: autoTutorDialoguePrompt = autoTutorDialogueMode && !categorizedDialogue ? dialoguePrompt(topLevelNodes) : '';
  $: savedDialogueMessages = autoTutorDialogueMode ? dialogueNodes(conversationNodes).map((node) =>
    (simulationView ? node.id !== 'instructional-choice-menu' : dialogueSubmitPending)
    ? { ...node, readOnly: true, children: node.children?.map((child) => ({ ...child, readOnly: true })) } : node) : [];
  $: contentReferenceIds = sparcContentReferenceIds(savedDialogueMessages);
  $: initialPresentationSettled = !!(removalError || dialogueSubmitError
      || (!dialogueSubmitPending && savedDialogueMessages.length > 0
        && contentReferenceIds.every(id => checkedContentIds.has(id))
        && projectSparcAdministrativeRemovals(savedDialogueMessages, removedContentIds)
          .every(node => componentReady(node, dialogueScope, figureReadyKeys)
            || figureFailedKeys.has(JSON.stringify([dialogueScope, node.id, node.figure?.assetId])))));
  $: if (mounted && !simulationView && !initialPresentationComplete && !restoreRevealPending && initialPresentationSettled) {
    revealInitialPresentation(dialogueScope);
  }
  $: contentReferenceSignature = JSON.stringify([dialogueScope, contentReferenceIds]);
  $: if (mounted && contentReferenceSignature !== removalSignature) {
    removalSignature = contentReferenceSignature;
    checkContentRemovals(contentReferenceIds, contentReferenceSignature);
  }
  $: autoTutorDialogueMessages = projectSparcInstructionMessages(
    projectSparcAdministrativeRemovals(savedDialogueMessages, removedContentIds), {
      canReveal: node => sparcContentReferenceIds([node]).every(id => checkedContentIds.has(id)),
      isReady: node => componentReady(node, dialogueScope, figureReadyKeys),
    });
  $: latestDialogueQuestion = savedDialogueMessages.flatMap(node => node.children || [node])
    .filter(node => node.component === 'question' || String(node.id).endsWith(':question')).at(-1);
  $: currentQuestionRemoved = !!latestDialogueQuestion && !!projectSparcAdministrativeRemovals([latestDialogueQuestion], removedContentIds)[0].administrativeRemoval;
  $: currentQuestionVisible = !latestDialogueQuestion || autoTutorDialogueMessages.flatMap(node => node.children || [node])
    .some(node => node.id === latestDialogueQuestion.id && componentReady(node, dialogueScope, figureReadyKeys));
  $: autoTutorDialogueSignature = buildAutoTutorDialogueSignature(autoTutorDialogueMessages);
  $: autoTutorTurnStarts = categorizedDialogue ? buildSparcTurnHeadings(autoTutorDialogueMessages,
    conversationValues[SPARC_TURN_ORIENTATIONS_VALUE_KEY]) : new Map();
  $: if (mounted && categorizedDialogue) observeTurn(simulationView?.sessionID ?? dialogueScope,
    autoTutorDialogueMessages, autoTutorTurnStarts,
    currentQuestionVisible && !currentQuestionRemoved ? latestDialogueQuestion : undefined,
    simulationView ? simulationView.complete : autoTutorDialogueCompleted, restoringDialogue && !simulationView);
  $: predictionHeading = conversationValues.sparcAgentPrediction && (simulationView || !dialogueSubmitPending)
    && !currentQuestionRemoved && currentQuestionVisible
    ? questionTurnStart(autoTutorDialogueMessages, autoTutorTurnStarts, latestDialogueQuestion) : undefined;
  $: if (
    autoTutorDialogueMode
    && autoTutorDialogueSignature !== observedAutoTutorDialogueSignature
  ) {
    observedAutoTutorDialogueSignature = autoTutorDialogueSignature;
    scrollAutoTutorChatToLatest();
  }
  $: autoTutorDialogueInputNode = autoTutorDialogueMode ? firstNodeById(topLevelNodes, 'learner-response-input') : null;
  $: autoTutorDialogueSubmitNode = autoTutorDialogueMode ? firstNodeById(topLevelNodes, 'learner-response-submit') : null;
  $: showAutoTutorTextResponse = autoTutorDialogueMode && !simulationView
    && !!autoTutorDialogueInputNode && !!autoTutorDialogueSubmitNode
    && !autoTutorDialogueInputNode.readOnly && !autoTutorDialogueSubmitNode.readOnly
    && !dialogueSubmitPending && !autoTutorDialogueCompleted
    && !currentQuestionRemoved && currentQuestionVisible && contentReferenceIds.every(id => checkedContentIds.has(id))
    && (!categorizedDialogue || dialogueInitialized);
  $: progressiveNodeOperationCount = progressiveNodeOperations.length;
  $: if (progressiveNodeOperationCount > observedProgressiveNodeOperationCount) {
    scrollAfterProgressiveNodeAdditions();
  }
  $: observedProgressiveNodeOperationCount = progressiveNodeOperationCount;
  // Existing readable messages remain learning material during provider work.
  // The initial skeleton and retention/instruction screens are not this surface.
  $: if (mounted) syncLearningClock(engine && !onAuthoringNodeValueChange && !authoringSelectOnly ? dialogueScope : '',
    !observingSimulator && !restoringDialogue && (autoTutorDialogueMode
      ? !!autoTutorDialoguePrompt || autoTutorDialogueMessages.flatMap(node => node.children || [node]).some(node => !node.administrativeRemoval && componentReady(node, dialogueScope, figureReadyKeys) && (typeof node.value === 'string' && node.value.trim() || node.video || node.figure))
      : topLevelNodes.length > 0));
</script>

<div bind:this={surfaceElement} class="sparc-surface" class:sparc-auto-tutor-dialogue-surface={autoTutorDialogueMode}>
  {#if timingSaveFailed || reviewSaveFailed}
    <p role="alert">{platformText('sparc.timingSaveFailed')}
      <button type="button" class="btn btn-secondary" on:click={() => { if (reviewSaveFailed) void turnClock.flush(); if (learningClock) learningClock.retry(); else { learningClockScope = ''; syncLearningClock(dialogueScope, false); } }}>{platformText('common.tryAgain')}</button>
    </p>
  {/if}
  {#if showQuestionNumber}
    <div class="sparc-question-number">Question {questionNumber}</div>
  {/if}

  {#if autoTutorDialogueMode}
    {#if autoTutorDialoguePrompt}<header class="sparc-auto-tutor-header">
      <div class="sparc-auto-tutor-question">
        <h1>{autoTutorDialoguePrompt}</h1>
      </div>
    </header>{/if}
    {#if toolsPresentation === 'standalone'}<SparcAutoTutorProgress snapshot={autoTutorProgressSnapshot} />{/if}
    {#if restoringDialogue && !simulationView}<p class="sparc-restore-status" role="status">{platformText('common.loading')}</p>{/if}

    {#key dialogueScope}
    {#if adminDiagnosticMode && categorizedDialogue && sparcDisplay.instructionalController.learningPreview && engine && userId && tdfId && attemptId && subsetKind === 'question'}
      <SparcStudentSimulator bind:this={simulatorComponent} onBusyChange={busy => simulatorBusy = busy} display={sparcDisplay} {tdfId} {levelUnit} createTutor={simulationTutor}
        bind:observing={observingSimulator} bind:view={simulationView} {questionPresentation} {turnClock}
        ready={!removalError && (!simulationView?.question || (currentQuestionVisible && !currentQuestionRemoved))} />
    {/if}
    {#key simulationView?.sessionID}
    <section
      class="sparc-auto-tutor-chat"
      class:sparc-restoring-dialogue={restoringDialogue && !simulationView}
      hidden={observingSimulator && !simulationView}
      inert={(restoringDialogue || observingSimulator) && !simulationView}
      aria-label={platformText('autoTutor.conversation')}
      aria-busy={!simulationView && (dialogueSubmitPending || restoringDialogue)}
      use:followDialogue
    >
      <div class="sparc-auto-tutor-content" use:keepHistoryClearOfProgress>
      {#if removalError}<p role="alert">{removalError}</p>{/if}
      {#each autoTutorDialogueMessages as node, index (node.id)}
        {#if autoTutorTurnStarts.has(node.id)}
          {@const heading = autoTutorTurnStarts.get(node.id)}
          {#if heading.orientation?.current}
            <header class="sparc-dialogue-turn-heading">
              <h2 class="sparc-dialogue-turn-label">{platformText('autoTutor.turnLabel', { count: heading.count })} · {heading.orientation.current.text}</h2>
              <p class="sparc-dialogue-turn-progress">{platformText('autoTutor.turnProgress', heading.orientation.progress)}</p>
            </header>
          {:else}
            <h2 class="sparc-dialogue-turn-label">{platformText('autoTutor.turnLabel', { count: heading.count })}</h2>
          {/if}
          {#if predictionHeading === node.id}
            <SparcLearningPrediction prediction={conversationValues.sparcAgentPrediction} agentControlled />
          {/if}
        {/if}
        {#if node.completionOrientation && conversationValues[SPARC_TURN_ORIENTATIONS_VALUE_KEY]?.[node.turnEventId]?.reason === 'completion'}
          <p class="sparc-dialogue-turn-progress sparc-dialogue-completion-progress" role="status">{platformText('autoTutor.turnProgress', conversationValues[SPARC_TURN_ORIENTATIONS_VALUE_KEY][node.turnEventId].progress)}</p>
        {/if}
        {#if simulationView && node.id === 'instructional-choice-menu'}
          {#if simulationView.choosing}
            <fieldset disabled class="border-0 p-0 m-0"><SparcStudentMoveMenu {node} /></fieldset>
          {/if}
        {:else if !node.navigationOnly || node.value}
        <SparcNode
          {node}
          showDialogueSpeaker={showTurnSpeaker(autoTutorDialogueMessages, index, autoTutorTurnStarts)}
          {categorizedDialogue}
          {adminDiagnosticMode}
          nodeValues={conversationValues}
          {learningProgressSnapshot}
          {authoringSelectedNodeId}
          {authoringSelectOnly}
          {inputLanguage}
          {inputTextDirection}
          onNodeValueChange={simulationView ? undefined : handleNodeValueChange}
          onNodeCommit={simulationView ? undefined : handleNodeValueCommit}
          onNodeFocus={simulationView ? undefined : handleNodeFocus}
          onButtonActivate={simulationView ? undefined : handleButtonActivate}
          onFigureState={reportFigureState}
        />
        {/if}
      {/each}
      {#if dialogueSubmitPending && !simulationView}
        <div
          class="sparc-auto-tutor-pending-turn"
          data-sparc-speaker="tutor"
          role="status"
          aria-atomic="true"
        >
          {#if !autoTutorDialogueMessages.length || autoTutorDialogueMessages.at(-1).speaker === 'learner'}
            <div class="sparc-auto-tutor-pending-speaker" aria-hidden="true">Tutor</div>
          {/if}
          <div class="sparc-auto-tutor-pending-bubble">
            <span class="sparc-auto-tutor-pending-spinner" aria-hidden="true"></span>
            <span>{platformText(dialogueActivity)}</span>
          </div>
        </div>
      {/if}

      {#if autoTutorDialogueCompleted && !simulationView}
        <button
          type="button"
          class="btn btn-primary sparc-auto-tutor-continue"
          on:click={handleAutoTutorContinue}
        >
          {platformText('common.continue')}
        </button>
      {/if}
      {#if showAutoTutorTextResponse}
      <div class="sparc-auto-tutor-input-bar" tabindex="-1" use:focusTextResponse>
        <div class="sparc-auto-tutor-input">
          {#key `${autoTutorDialogueInputNode.id}:${dialogueInputResetVersion}`}
          <SparcNode
            node={autoTutorDialogueInputNode}
            {adminDiagnosticMode}
            {nodeValues}
            {learningProgressSnapshot}
            {authoringSelectedNodeId}
            {authoringSelectOnly}
            {inputLanguage}
            {inputTextDirection}
            onNodeValueChange={handleNodeValueChange}
            onNodeCommit={handleNodeValueCommit}
            onNodeEnter={handleNodeEnter}
            onNodeFocus={handleNodeFocus}
            onButtonActivate={handleButtonActivate}
          />
          {/key}
        </div>

        <div class="sparc-auto-tutor-submit">
          <SparcNode
            node={autoTutorDialogueSubmitNode}
            {adminDiagnosticMode}
            {nodeValues}
            {learningProgressSnapshot}
            {authoringSelectedNodeId}
            {authoringSelectOnly}
            {inputLanguage}
            {inputTextDirection}
            onNodeValueChange={handleNodeValueChange}
            onNodeCommit={handleNodeValueCommit}
            onNodeFocus={handleNodeFocus}
            onButtonActivate={handleButtonActivate}
          />
        </div>
      </div>
      {/if}
    {#if dialogueSubmitError && !simulationView}
      <p class="sparc-auto-tutor-submit-error" role="alert">
        {dialogueSubmitError}
      </p>
      {#if categorizedDialogue && !dialogueInitialized}
        <button type="button" class="btn btn-primary" disabled={dialogueSubmitPending}
          on:click={() => startCategorizedDialogue(sparcDisplay, dialogueScope)}>
          {platformText('common.tryAgain')}
        </button>
      {/if}
      {#if dialogueSubmitErrorDetail}
        <p class="sparc-auto-tutor-submit-error-detail">
          <span>Technical detail:</span>
          <code>{dialogueSubmitErrorDetail}</code>
        </p>
      {/if}
    {/if}
      </div>
    </section>
    {/key}
    {/key}
  {:else if sparcDisplay?.topbar?.title}
    <div class="sparc-topbar">
      <div class="sparc-topbar-title">{sparcDisplay.topbar.title}</div>
      {#if sparcDisplay.topbar.helpLabel}
        <div class="sparc-topbar-help">{sparcDisplay.topbar.helpLabel}</div>
      {/if}
    </div>
  {/if}

  {#if !autoTutorDialogueMode}
  {#key dialogueScope}
  <div class:sparc-surface-body={!usesBoxLayout} class:sparc-box-layout={usesBoxLayout}>
    {#if usesBoxLayout}
      {#each boxedNodeGroups as group (group.box.id)}
        <section
          class={`sparc-box sparc-box-${group.box.id}`}
          data-sparc-box-id={group.box.id}
          data-sparc-box-role={group.box.role || ''}
          data-sparc-box-region={group.box.region || ''}
        >
          {#each group.nodes as node (node.id)}
            <SparcNode
              {node}
              {adminDiagnosticMode}
              {nodeValues}
              {learningProgressSnapshot}
              {authoringSelectedNodeId}
              {authoringSelectOnly}
              {inputLanguage}
              {inputTextDirection}
              onNodeValueChange={handleNodeValueChange}
              onNodeCommit={handleNodeValueCommit}
              onNodeFocus={handleNodeFocus}
              onButtonActivate={handleButtonActivate}
            />
          {/each}
        </section>
      {/each}
    {:else}
      {#each topLevelNodes as node (node.id)}
        <SparcNode
          {node}
          {adminDiagnosticMode}
          {nodeValues}
          {learningProgressSnapshot}
          {authoringSelectedNodeId}
          {authoringSelectOnly}
          {inputLanguage}
          {inputTextDirection}
          onNodeValueChange={handleNodeValueChange}
          onNodeCommit={handleNodeValueCommit}
          onNodeFocus={handleNodeFocus}
          onButtonActivate={handleButtonActivate}
        />
      {/each}
    {/if}
  </div>
  {/key}
  {/if}

  {#if feedbackVisible}
    <div class="sparc-feedback-container">
      <TrialInteractionPane
        bind:fadeElement={feedbackFadeElement}
        interactionVisible={feedbackVisible}
        mountedFeedbackVisible={feedbackVisible}
        mountedResponseVisible={false}
        {isCorrect}
        {isTimeout}
        {feedbackUserAnswer}
        {correctAnswer}
        {correctAnswerImageSrc}
        {correctLabelText}
        {incorrectLabelText}
        {feedbackMessage}
        {correctColor}
        {incorrectColor}
        {displayUserAnswerInFeedback}
        {feedbackLayout}
        {displayCorrectAnswerInIncorrectFeedback}
        on:feedbackcontent={handleFeedbackContent}
        on:blockingassetstate
      />
    </div>
  {/if}
</div>
