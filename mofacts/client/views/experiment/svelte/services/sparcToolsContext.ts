import { writable } from 'svelte/store';
import type { SparcAutoTutorProgressSnapshot } from './sparcAutoTutorProgress';

export const SPARC_TOOLS_CONTEXT = Symbol('SPARC learner tools');
export type ToolsPresentation = {
  scope: string;
  progress: SparcAutoTutorProgressSnapshot | null;
  simulator?: { busy: boolean; open: (summary: HTMLElement) => void };
};

/** Route-owned presentation only. Learning state stays in the SPARC surface. */
export function createSparcToolsContext() {
  const presentation = writable<ToolsPresentation | null>(null);
  const element = writable<HTMLElement | null>(null);
  let owner: symbol | null = null;
  return {
    presentation, element,
    register() {
      const token = Symbol('surface');
      owner = token;
      presentation.set(null);
      return {
        update(value: ToolsPresentation) { if (owner === token) presentation.set(value); },
        destroy() { if (owner === token) { owner = null; presentation.set(null); } },
      };
    },
    destroy() { owner = null; presentation.set(null); element.set(null); },
  };
}
export type SparcToolsContext = ReturnType<typeof createSparcToolsContext>;
