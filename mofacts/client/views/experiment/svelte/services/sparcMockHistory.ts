import type { SparcMockRun } from '../../../../../../learning-components/units/sparcsession/sparcStudentSimulator';
import type { SparcHistorySources } from '../../../../../../learning-components/runtime/sparcHistoryFields';
import { compressHistoryRecord } from '../../../../../common/historyCompression';
import { assertCanonicalHistoryEnvelope, validateHistoryWirePayload } from '../../../../../common/historyEnvelope';
import { meteorCallAsync } from '../../../../lib/meteorAsync';

type Lesson = Pick<SparcMockRun, 'TDFId' | 'levelUnit' | 'pageKey' | 'policyId'>;
type SavedStudent = Pick<SparcMockRun, 'sessionID' | 'batch'>;

export type SparcMockRunScope = Lesson & { sessionID: string };

export function sparcMockHistory(lesson: Lesson) {
  return {
    async list() {
      const students: SavedStudent[] = [];
      for (;;) {
        const page = await meteorCallAsync<SavedStudent[]>('listSparcMockUsers', lesson, students.at(-1)?.sessionID ?? '');
        students.push(...page);
        if (page.length < 100) break;
      }
      // Keep a batch together, with the most recent student first. Older
      // students remain available for inspection and individual downloads.
      return students.sort((a, b) => (a.batch?.id ?? a.sessionID).localeCompare(b.batch?.id ?? b.sessionID)
        || (b.batch?.position ?? 0) - (a.batch?.position ?? 0));
    },
    async read(sessionID: string, sources?: Map<string, SparcHistorySources>): Promise<SparcMockRun> {
      const records: SparcMockRun['records'] = [];
      for (;;) {
        const { sourcesByQuestion, ...page } = await meteorCallAsync<SparcMockRun & {
          sourcesByQuestion?: [string, SparcHistorySources][];
        }>('readSparcMockHistory', { ...lesson, sessionID }, records.length, !!sources);
        if (sources) {
          if (!sourcesByQuestion) throw new Error('Missing simulation export data');
          for (const [id, values] of sourcesByQuestion) sources.set(id, values);
        }
        for (const row of page.records) {
          if (row.isMockUser !== true || row.historySequence !== records.length + 1) throw new Error('Invalid mock history sequence');
          records.push(row);
        }
        if (page.records.length < 50) return { ...page, records };
      }
    },
    async create(run: SparcMockRun, total: number, previousSessionID?: string) {
      await meteorCallAsync('createSparcMockUser', { ...lesson, sessionID: run.sessionID, model: run.model,
        ...(run.population ? { population: run.population } : {}),
        ...(run.menuStrategy ? { menuStrategy: run.menuStrategy } : {}) }, run.initial, run.personas,
        total, ...(previousSessionID ? [previousSessionID] : []));
      // Always read back the assigned batch and any committed history on retry.
      return total === 1 ? run : this.read(run.sessionID);
    },
    async append(run: SparcMockRun, previousCount: number) {
      const rows = run.records.slice(previousCount);
      const wire = rows.map(row => {
        assertCanonicalHistoryEnvelope(row);
        const compressed = compressHistoryRecord(row);
        validateHistoryWirePayload(compressed);
        return compressed;
      });
      // Even a single assessment completion row uses the atomic batch path.
      const last = rows.at(-1)?.sparc as { stateTransition: { transitionId: string } };
      const batch = last.stateTransition.transitionId.endsWith(':assessment');
      if (!batch && wire.length !== 1) throw new Error('Invalid mock history batch');
      await meteorCallAsync('appendSparcMockHistory', { ...lesson, sessionID: run.sessionID }, previousCount, batch ? wire : wire[0]);
    },
  };
}
