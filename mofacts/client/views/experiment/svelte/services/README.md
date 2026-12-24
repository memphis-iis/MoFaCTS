# Card Runtime Services

This directory contains side-effectful runtime services and pure helpers used by the Svelte card runtime.

## Ownership

- `contentSurfaceInit.ts`: launch bootstrap orchestration, including entry intent resolution, TDF/unit preconditions, stimuli loading, shared unit-engine type resolution, engine initialization, resume dispatch, instruction redirects, audio startup, and launch-time diagnostics.
- `contentEntryBootstrap.ts`: content-entry intent classification before initialization dispatch.
- `contentReadiness.ts`: card display readiness predicates and diagnostics.
- `contentLaunchCoordinator.ts`: canonical content entry and first-visible-render lifecycle.
- `contentLaunchOrchestration.ts`: content initialization and readiness sequencing.
- `contentSurfaceLifecycleRuntime.ts`: owns the mounted screen's pending launch. Unmount revokes its generation before cleanup; the launch orchestrator discards late initialization or readiness results instead of reporting failure, routing, committing render readiness, or starting the runtime. Active launch failures still use `contentLaunchFailure.ts`.
- `contentLaunchEnvironment.ts`: Meteor/session dependencies for content launch diagnostics.
- `contentLaunchFailure.ts`: launch failure reporting, loading cleanup, and failure routing.
- `unitEngineService.ts`: unit-engine construction and integration with standard card, assessment, video, and AutoTutor unit behavior.
- `resumeService.ts`, `assessmentResume.ts`, `videoResume.ts`, `resumeIntegrity.ts`, and `historyReconstruction.ts`: resume and reconstruction behavior.
- `historyLogging.ts` builds the canonical history record. `pendingTrial.ts` retains its identity and prepared payload in memory, shares overlapping saves and retries only incomplete work. `mappingRecordService.ts` owns mapping persistence.
- `speechRecognitionService.ts` and `ttsService.ts`: speech recognition and text-to-speech runtime integration.
- `videoSessionInit.ts`, `videoMachineBridge.ts`, and `../components/VideoSessionMode.svelte`: video-session initialization, machine bridge behavior, and player integration.
- `sessionSurfaceMode.ts`: shared AutoTutor/video/card surface selection, shell classes, learning-progress-panel visibility, video instruction overlay eligibility, video-readiness requirements, and specialized launch-completion decisions.
- `mediaResolver.ts`, `cardPayloadBuilder.ts`, and `trialDisplayState.ts`: media, card payload, and display-state helpers.

## Boundary Rules

- Keep Meteor database calls, subscriptions, Session access, browser APIs, media APIs, and engine integration in services rather than machine files.
- Keep pure predicates and payload builders small enough to test directly.
- Keep `contentSurfaceInit.ts` as the launch bootstrap coordinator, but extract new domain-specific logic into a named service before it becomes another launch concern.
- Keep shared AutoTutor/video/card surface decisions in `sessionSurfaceMode.ts`; `ContentSurface.svelte` should compose the selected surface and keep DOM/event wiring local.
- Keep video-session bridge behavior in the video service/component files until the unit-runtime adapter design is implemented.
- SPARC AutoTutor integration belongs to the SPARC controller/services and `components/SparcSessionSurface.svelte`; shared launch or machine changes should only cover behavior common to all supported unit kinds.
- Keep history writes on the shared canonical path: standard cards prepare once in `historyLogging.ts` and retry with `insertPreparedHistory`, AutoTutor goes through its history runtime capability, and video-session events go through the shared compressed-history client helper. That helper stamps `historySchemaVersion`, compresses stable fields, and calls `insertHistory`; do not add raw `insertHistory` calls from new components.

## Fail-Clear Expectations

Services must not silently manufacture missing runtime state. Missing TDF/unit data, invalid launch context, unavailable required media, incompatible resume/mapping state, and malformed video checkpoints should either throw a clear error, return an explicit failure result, or route through an intentional user-facing stop path.

## Verification

For service changes, run the checks that match the behavior touched:

```bash
cd mofacts
npm run typecheck
npm run lint
```

Add or update focused service tests when changing launch bootstrap, readiness, resume, history logging, media resolution, speech, video, or AutoTutor behavior.
