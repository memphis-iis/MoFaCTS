import { LESSON_PROVIDER_KEY_FIELDS } from '../../common/lessonProviderKeys';
import { omitSparcAuthoredContent } from '../../../learning-components/runtime/sparcAuthoredContent';

export function cloneJsonLike<T>(value: T): T {
  if (value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Sanitize a copy so a learner read never changes the stored lesson or a shared cache. */
export function removeRuntimeTdfSecrets<T>(tdf: T): T {
  const copy = cloneJsonLike(tdf) as any;
  if (copy) delete copy.mediaReferenceKeys;
  const setspec = copy?.content?.tdfs?.tutor?.setspec;
  if (setspec && typeof setspec === 'object') {
    for (const field of LESSON_PROVIDER_KEY_FIELDS) delete setspec[field];
  }
  omitSparcAuthoredContent(copy?.rawStimuliFile);
  return copy;
}
