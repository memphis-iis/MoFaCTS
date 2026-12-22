import type { SparcPrimitiveContent, SparcPrimitiveKind } from '../../../../../learning-components/runtime/sparcMoveLibraryContract';

/** Adapt a saved library primitive to the learner's existing display contract.
 * Inspection cannot submit responses or write learner history.
 */
export function sparcLibraryPreviewNode(entry: {
  id: string; kind: SparcPrimitiveKind | 'video'; move: string; content: SparcPrimitiveContent;
}, scope: 'inspection' | 'thumbnail' = 'inspection') {
  const turnEventId = `library:${scope}:${entry.id}`;
  const component = {
    id: `${turnEventId}:${entry.kind}`, turnEventId,
    nodeType: 'atomic', atomType: 'dialogue-utterance', speaker: 'tutor',
    action: entry.move, component: entry.kind, value: entry.content.text,
    ...(entry.content.video ? { video: entry.content.video } : {}),
    ...(entry.content.figure ? { figure: entry.content.figure } : {}),
    ...(entry.content.supportHeading ? { supportHeading: entry.content.supportHeading } : {}),
    ...(entry.content.choices ? { choices: entry.content.choices } : {}),
    readOnly: true,
  };
  const sources = entry.content.sources ? { sources: entry.content.sources } : {};
  // A catalog entry is independently inspectable. Learner sequence readiness
  // applies to complete teaching moves, not to their individual saved components.
  if (entry.kind === 'feedback' || entry.kind === 'video') return component;
  const children = entry.kind === 'instruction' ? [
    { ...component, ...sources, id: `${turnEventId}:explanation`, component: 'explanation' },
    ...(entry.content.support ? [{ ...component, id: `${turnEventId}:richContent`, component: 'richContent',
      value: entry.content.support.text, ...entry.content.support }] : []),
  ] : [{ ...component, ...sources }];
  return { ...component, id: `${turnEventId}:instruction`, children };
}
