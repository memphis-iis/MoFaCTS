import type { HistoryRecord } from '../../../../../common/types';

type PreparedTrial = {
  record: HistoryRecord;
  applyOutcome: () => void;
};

/** One accepted presentation, retained only by its live machine. Never persist an
 * answer to browser storage or re-read launch context when acknowledgement is lost. */
export class PendingTrial {
  readonly trialId = crypto.randomUUID();
  #prepared?: PreparedTrial;
  #accepted = false;
  #followupComplete = false;
  get completedRecord() { return this.#prepared?.record; }
  #history: Promise<HistoryRecord> | undefined;
  #advance: Promise<void> | undefined;

  save(
    prepare: (trialId: string) => PreparedTrial,
    write: (record: HistoryRecord) => Promise<void>,
    afterWrite: (record: HistoryRecord) => Promise<void>,
  ): Promise<HistoryRecord> {
    if (this.#history) return this.#history;
    this.#history = Promise.resolve().then(async () => {
      if (!this.#prepared) {
        const { record, applyOutcome } = prepare(this.trialId);
        this.#prepared = { record: structuredClone(record), applyOutcome };
      }
      const { record, applyOutcome } = this.#prepared;
      if (!this.#accepted) {
        await write(record);
        this.#accepted = true;
      }
      if (!this.#followupComplete) {
        await afterWrite(record);
        this.#followupComplete = true;
      }
      applyOutcome();
      return record;
    }).catch(error => {
      this.#history = undefined;
      throw error;
    });
    return this.#history;
  }

  /** The engine can finish advancing before the separate completion check fails. */
  advance(work: (timestamp: number) => Promise<void>): Promise<void> {
    if (!this.#advance) {
      const timestamp = this.completedRecord?.learningTime;
      if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) throw new Error('Missing completed trial learning time');
      this.#advance = Promise.resolve().then(() => work(timestamp)).catch(error => {
        this.#advance = undefined;
        throw error;
      });
    }
    return this.#advance;
  }
}
