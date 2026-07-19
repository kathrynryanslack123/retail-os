import type { SheetName } from "@/lib/types";

export type CellCommitPayload = {
  sheet: SheetName;
  rowNumber: number;
  columnKey: string;
  value: string | number;
};

export type CellCommitSink = (payload: CellCommitPayload) => Promise<void>;

type CommitResolver = {
  resolve: () => void;
  reject: (error: unknown) => void;
};

type PendingCommit = CellCommitPayload & {
  resolvers: CommitResolver[];
};

function getCommitKey(payload: CellCommitPayload) {
  return JSON.stringify([payload.sheet, payload.rowNumber, payload.columnKey]);
}

export function createCellCommitQueue(writeCell: CellCommitSink) {
  const runningKeys = new Set<string>();
  const pendingCommits = new Map<string, PendingCommit>();

  async function drain(key: string, commit: PendingCommit) {
    runningKeys.add(key);

    try {
      await writeCell(commit);
      commit.resolvers.forEach(({ resolve }) => resolve());
    } catch (error) {
      commit.resolvers.forEach(({ reject }) => reject(error));
    } finally {
      const nextCommit = pendingCommits.get(key);

      if (nextCommit) {
        pendingCommits.delete(key);
        void drain(key, nextCommit);
      } else {
        runningKeys.delete(key);
      }
    }
  }

  return function enqueueCellCommit(payload: CellCommitPayload) {
    const key = getCommitKey(payload);

    return new Promise<void>((resolve, reject) => {
      const resolver = { resolve, reject };

      if (runningKeys.has(key)) {
        const pendingCommit = pendingCommits.get(key);

        if (pendingCommit) {
          pendingCommit.value = payload.value;
          pendingCommit.resolvers.push(resolver);
        } else {
          pendingCommits.set(key, { ...payload, resolvers: [resolver] });
        }

        return;
      }

      void drain(key, { ...payload, resolvers: [resolver] });
    });
  };
}
