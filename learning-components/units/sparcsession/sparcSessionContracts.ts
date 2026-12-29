import type { CanonicalHistoryRecord } from '../../runtime/historyEnvelope';
import type { ModelPracticeUpdateRequest } from '../../runtime/modelPracticeUpdates';
import type { ModelPracticeMetric } from '../../runtime/modelPracticeStateQueries';
import type {
  ModelPracticeHistoryIdentity,
} from '../../runtime/historyStimulusIdentity';

export type SparcDocumentAddress = {
  readonly pageKey: string;
  readonly nodeId: string;
};

export type SparcModelMetric = ModelPracticeMetric;

export type SparcAddressReference = {
  readonly target: SparcDocumentAddress;
  readonly relation?:
    | 'contains'
    | 'controls'
    | 'depends-on'
    | 'feedback-for'
    | 'model-target'
    | 'navigates-to';
  readonly stateKey?: string;
  readonly modelMetric?: SparcModelMetric;
};

export type SparcNodeKind =
  | 'document'
  | 'section'
  | 'panel'
  | 'module'
  | 'widget'
  | 'input'
  | 'output'
  | 'feedback'
  | 'hint'
  | 'expression';

export type SparcScrollAxis = 'none' | 'vertical';

export type SparcWideContentPolicy =
  | 'constrain'
  | 'reflow'
  | 'shrink'
  | 'stack';

export type SparcLayoutMode =
  | 'document'
  | 'stack'
  | 'columns'
  | 'sidebar'
  | 'tabs';

export type SparcVisualPreset =
  | 'assignment'
  | 'chapter'
  | 'section'
  | 'practice-panel'
  | 'feedback-panel'
  | 'callout'
  | 'control-panel';

export type SparcVisualDensity =
  | 'compact'
  | 'comfortable'
  | 'spacious';

export type SparcLayoutPolicy = {
  readonly scrollAxis?: SparcScrollAxis;
  readonly layoutMode?: SparcLayoutMode;
  readonly visualPreset?: SparcVisualPreset;
  readonly density?: SparcVisualDensity;
  readonly width?: number | string;
  readonly minWidth?: number | string;
  readonly maxWidth?: number | string;
  readonly wideContent?: SparcWideContentPolicy;
  readonly overflowX?: 'clip' | 'hidden' | 'visible';
};

export type SparcAuthoredNode = {
  readonly id: string;
  readonly kind: SparcNodeKind;
  readonly children?: readonly SparcAuthoredNode[];
  readonly refs?: readonly SparcAddressReference[];
  readonly clusterIndices?: readonly number[];
  readonly modelTarget?: SparcModelTargetIdentity;
  readonly layout?: SparcLayoutPolicy;
};

export type SparcClusterModelTarget = ModelPracticeHistoryIdentity & {
  readonly clusterIndex: number;
  readonly label?: string;
};

export type SparcAutoTutorExpectation = {
  readonly category?: import('../../runtime/sparcTargetCategories').SparcTargetCategory;
  readonly clusterKC: string;
  readonly text: string;
};

export type SparcAutoTutorMisconception = {
  readonly category?: import('../../runtime/sparcTargetCategories').SparcTargetCategory;
  readonly id: string;
  readonly text: string;
};

export type SparcAutoTutorTargets = {
  readonly expectations: readonly SparcAutoTutorExpectation[];
  readonly misconceptions: readonly SparcAutoTutorMisconception[];
};

export type SparcInstructionalControllerConfig = {
  readonly adapterId: string;
  readonly policyId: string;
  readonly policyVersion: number;
  readonly learningPreview?: boolean;
  readonly calculateProbability?: string | undefined;
  readonly simulateProbability?: string | undefined;
  readonly parameters?: Readonly<Record<string, unknown>>;
};

export type SparcAuthoredDocument = {
  readonly id: string;
  readonly schemaVersion: 2;
  readonly layout?: SparcLayoutPolicy;
  readonly clusterTargets?: readonly SparcClusterModelTarget[];
  readonly autoTutorTargets?: SparcAutoTutorTargets;
  readonly instructionalController?: SparcInstructionalControllerConfig;
  readonly initialState?: readonly SparcStateWrite[];
  readonly workingMemoryFacts?: readonly SparcWorkingMemoryFact[];
  readonly derivedFacts?: readonly SparcDerivedFactRule[];
  readonly productionRules?: readonly SparcProductionRule[];
  readonly root: SparcAuthoredNode;
};

export type SparcOutcome = 'correct' | 'incorrect' | 'partial' | 'study' | 'skipped' | 'unknown';

export type SparcPracticeObservation = {
  readonly observationId: string;
  readonly sourceAddress: SparcDocumentAddress;
  readonly modelTarget?: SparcModelTargetIdentity;
  readonly time: number;
  readonly problemStartTime: number;
  readonly practiceDurationMs?: number;
  readonly outcome: SparcOutcome;
  readonly responseValue: unknown;
  readonly input?: unknown;
  readonly displayedStimulus?: unknown;
  readonly context?: Record<string, unknown>;
};

export type SparcModelPracticeObservation = SparcPracticeObservation & {
  readonly modelTarget: SparcModelTargetIdentity;
};

export type SparcModelUpdateRequest = ModelPracticeUpdateRequest<SparcModelTargetIdentity> & {
  readonly outcome: SparcOutcome;
  readonly sourceAddress: SparcDocumentAddress;
};

export type SparcModelTargetIdentity = ModelPracticeHistoryIdentity & {
  readonly sparcPageKey: string;
  readonly sparcNodeId: string;
};

export type SparcModelQuery = {
  readonly target: SparcModelTargetIdentity;
  readonly metric: SparcModelMetric;
};

export type SparcStateQuery = {
  readonly target: SparcDocumentAddress;
  readonly key: string;
};

export type SparcInterfaceEventType =
  | 'choice-selected'
  | 'document-loaded'
  | 'node-mounted'
  | 'focus-changed'
  | 'value-changed'
  | 'simulation-observation'
  | 'response-submitted'
  | 'outcome-recorded'
  | 'model-updated'
  | 'condition-evaluated'
  | 'trace-step-recorded';

export type SparcInterfaceEvent = {
  readonly eventId: string;
  readonly type: SparcInterfaceEventType;
  readonly source: SparcDocumentAddress;
  readonly time: number;
  readonly payload?: Record<string, unknown>;
  readonly practiceObservation?: SparcPracticeObservation;
};

export type SparcStateTransition = {
  readonly transitionId: string;
  readonly event: SparcInterfaceEvent;
  readonly writes: readonly SparcStateWrite[];
};

export type SparcStateWrite = {
  readonly target: SparcDocumentAddress;
  readonly key: string;
  readonly value: unknown;
};

export type SparcWorkingMemoryFact = {
  readonly factId?: string;
  readonly factType: string;
  readonly slots?: Readonly<Record<string, unknown>>;
};

export type SparcRuleExpression =
  | {
      readonly type: 'literal';
      readonly value: unknown;
    }
  | {
      readonly type: 'variable';
      readonly name: string;
    }
  | {
      readonly type: 'function';
      readonly name: 'add' | 'subtract' | 'multiply' | 'divide' | 'mod' | 'gcd' | 'lcm';
      readonly args: readonly SparcRuleExpression[];
    };

export type SparcRuleNumericExpression = number | SparcRuleExpression;

export type SparcFactSlotPattern =
  | {
      readonly type: 'literal';
      readonly value: unknown;
    }
  | {
      readonly type: 'bind';
      readonly variable: string;
    }
  | {
      readonly type: 'bound';
      readonly variable: string;
    }
  | {
      readonly type: 'range';
      readonly min?: SparcRuleNumericExpression;
      readonly max?: SparcRuleNumericExpression;
      readonly minInclusive?: boolean;
      readonly maxInclusive?: boolean;
    };

export type SparcFactPattern = {
  readonly factType: string;
  readonly slots?: Readonly<Record<string, SparcFactSlotPattern>>;
};

export type SparcProductionRuleCondition =
  | SparcFactPattern
  | {
      readonly type: 'not';
      readonly pattern: SparcFactPattern;
    }
  | {
      readonly type: 'any';
      readonly conditions: readonly SparcProductionRuleCondition[];
    }
  | {
      readonly type: 'all';
      readonly conditions: readonly SparcProductionRuleCondition[];
    };

export type SparcProductionRuleTest = {
  readonly op: 'eq' | 'neq' | 'in' | 'not-in' | 'gt' | 'gte' | 'lt' | 'lte' | 'truthy' | 'falsy' | 'regex' | 'not-regex';
  readonly left: SparcRuleExpression;
  readonly right?: SparcRuleExpression;
};

export type SparcProductionRuleEffect =
  | {
      readonly type: 'history-event';
      readonly endsAttempt?: boolean;
      readonly selection: SparcRuleExpression;
      readonly action: SparcRuleExpression;
      readonly input: string | SparcRuleExpression;
      readonly outcome?: SparcRuleExpression;
      readonly values?: Readonly<Record<string, SparcRuleExpression>>;
    }
  | {
      /** Runtime-registered capability; never evaluated while matching rules. */
      readonly type: 'invoke-action';
      readonly actionId: string;
      readonly args?: Readonly<Record<string, SparcRuleExpression>>;
    }
  | {
      readonly type: 'assert-fact';
      readonly fact: SparcWorkingMemoryFactTemplate;
      readonly persist?: boolean;
      readonly identitySlots?: readonly string[];
    }
  | {
      readonly type: 'write-state';
      readonly write: SparcStateWriteTemplate;
    }
  | {
      readonly type: 'message';
      readonly messageType: 'hint' | 'buggy' | 'success' | 'feedback';
      readonly template: string;
      readonly target?: SparcStateWriteAddressTemplate;
    }
  | {
      readonly type: 'classify';
      readonly outcome: SparcOutcome | 'buggy';
    }
  | {
      readonly type: 'credit';
      readonly kc: string;
    }
  | {
      readonly type: 'model-practice';
      readonly outcome: SparcOutcome;
      readonly clusterIndex?: number | SparcRuleExpression;
      readonly nodeId?: string | SparcRuleExpression;
      readonly responseValue?: SparcRuleExpression;
      readonly input?: SparcRuleExpression;
    }
  | {
      readonly type: 'terminate-production-phase';
      readonly reason?: string;
    }
  | SparcProgressiveNodeOperationTemplate;

export type SparcWorkingMemoryFactTemplate = {
  readonly factId?: string;
  readonly factType: string;
  readonly slots?: Readonly<Record<string, SparcRuleExpression>>;
};

export type SparcDerivedFactRule = {
  readonly id: string;
  readonly when: readonly SparcProductionRuleCondition[];
  readonly tests?: readonly SparcProductionRuleTest[];
  readonly fact: SparcWorkingMemoryFactTemplate;
};

export type SparcStateWriteAddressTemplate = {
  readonly pageKey: string | SparcRuleExpression;
  readonly nodeId: string | SparcRuleExpression;
};

export type SparcStateWriteTemplate = {
  readonly target: SparcStateWriteAddressTemplate;
  readonly key: string;
  readonly value: SparcRuleExpression;
};

export type SparcProgressiveNodeTemplate = Readonly<Record<string, unknown>>;

export type SparcProgressiveNodeOperationTemplate =
  | {
      readonly type: 'append-node';
      readonly frontier?: string | SparcRuleExpression;
      readonly boxId: string | SparcRuleExpression;
      readonly node: SparcProgressiveNodeTemplate;
    }
  | {
      readonly type: 'append-node-if-missing';
      readonly frontier?: string | SparcRuleExpression;
      readonly boxId: string | SparcRuleExpression;
      readonly beforeNodeId?: string | SparcRuleExpression;
      readonly afterNodeId?: string | SparcRuleExpression;
      readonly node: SparcProgressiveNodeTemplate;
    }
  | {
      readonly type: 'insert-node';
      readonly boxId?: string | SparcRuleExpression;
      readonly beforeNodeId?: string | SparcRuleExpression;
      readonly afterNodeId?: string | SparcRuleExpression;
      readonly node: SparcProgressiveNodeTemplate;
    }
  | {
      readonly type: 'append-text';
      readonly nodeId: string | SparcRuleExpression;
      readonly text: string | SparcRuleExpression;
      readonly separator?: string | SparcRuleExpression;
    };

export type SparcProductionRule = {
  readonly id: string;
  readonly module?: string;
  readonly salience?: number;
  readonly when: readonly SparcProductionRuleCondition[];
  readonly tests?: readonly SparcProductionRuleTest[];
  readonly then: readonly SparcProductionRuleEffect[];
};

export type SparcProductionRuleFiring = {
  readonly historyEvent?: { selection: string; action: string; input: string; outcome: SparcOutcome; values: Record<string, unknown>; endsAttempt?: boolean };
  readonly ruleId: string;
  readonly bindings: Readonly<Record<string, unknown>>;
  readonly assertedFacts: readonly SparcWorkingMemoryFact[];
  readonly persistentAssertedFacts: readonly SparcWorkingMemoryFact[];
  readonly persistentAssertedFactIdentitySlots: readonly (Readonly<Record<string, unknown>> | undefined)[];
  readonly writes: readonly SparcStateWrite[];
  readonly messages: readonly {
    readonly messageType: 'hint' | 'buggy' | 'success' | 'feedback';
    readonly text: string;
    readonly target?: SparcDocumentAddress;
  }[];
  readonly modelPracticeObservations: readonly {
    readonly outcome: SparcOutcome;
    readonly clusterIndex?: number;
    readonly nodeId?: string;
    readonly responseValue?: unknown;
    readonly input?: unknown;
  }[];
  readonly classifications: readonly (SparcOutcome | 'buggy')[];
  readonly credits: readonly string[];
  readonly terminatesProductionPhase: boolean;
  readonly terminalReason?: string;
  readonly executedActions?: readonly string[];
};

export type SparcProductionActionResult = {
  readonly assertions: readonly {
    readonly fact: SparcWorkingMemoryFact;
    readonly persist?: boolean;
    readonly identitySlots?: Readonly<Record<string, unknown>>;
  }[];
  readonly writes: readonly SparcStateWrite[];
};

export type SparcProductionActionRequest = {
  readonly actionId: string;
  readonly ruleId: string;
  readonly args: Readonly<Record<string, unknown>>;
  readonly facts: readonly SparcWorkingMemoryFact[];
};

export type SparcProductionActionHandler = (
  request: SparcProductionActionRequest,
) => SparcProductionActionResult | Promise<SparcProductionActionResult>;

export type SparcProductionRuleExecution = {
  readonly initialFacts: readonly SparcWorkingMemoryFact[];
  readonly facts: readonly SparcWorkingMemoryFact[];
  readonly firings: readonly SparcProductionRuleFiring[];
  readonly cycles: number;
};

export type SparcTraceStep = {
  readonly traceId: string;
  readonly sourceAddress: SparcDocumentAddress;
  readonly productionRuleId: string;
  readonly actionId: string;
  readonly outcome: SparcOutcome;
  readonly time: number;
  readonly details?: Record<string, unknown>;
};

export type SparcCanonicalHistoryExtension = {
  readonly mockOutcome?: import('../../runtime/sparcSimulationModel').SparcMockOutcome;
  readonly personaCodes?: { student: string; teacher: string };
  readonly reportingVersion?: 1;
  readonly assessment?: import('../../runtime/sparcReporting').SparcAssessmentReport;
  readonly activeLearning?: import('../../runtime/sparcReporting').SparcActiveLearningInterval;
  readonly simulationActivity?: import('../../runtime/simulationActivityHistory').SimulationActivityHistory;
  readonly expectationLogitChanges?: readonly import('../../runtime/expectationLogitHistory').ExpectationLogitChange[];
  readonly pageKey: string;
  readonly sourceAddress: SparcDocumentAddress;
  readonly practiceObservation?: SparcPracticeObservation;
  readonly stateTransition?: SparcStateTransition;
  readonly traceStep?: SparcTraceStep;
};

export type SparcCanonicalHistoryRecord = CanonicalHistoryRecord & Partial<ModelPracticeHistoryIdentity> & {
  readonly eventType: 'sparc';
  readonly TDFId: string;
  readonly sessionID: string;
  readonly levelUnit: number;
  readonly levelUnitType: string;
  readonly time: number;
  readonly problemStartTime: number;
  readonly selection: string;
  readonly action: string;
  readonly outcome: string;
  readonly typeOfResponse: string;
  readonly responseValue: unknown;
  readonly input: unknown;
  readonly displayedStimulus: unknown;
  readonly sparc: SparcCanonicalHistoryExtension;
};

export type SparcPracticeHistoryBridge = {
  readonly toCanonicalHistoryRecord: (
    observation: SparcPracticeObservation,
  ) => SparcCanonicalHistoryRecord;
  readonly fromCanonicalHistoryRecord: (
    record: CanonicalHistoryRecord,
  ) => SparcPracticeObservation | null;
};
