import assert from "node:assert/strict";
import { createCellCommitQueue, type CellCommitPayload } from "../lib/cell-commit-queue";

function flushMicrotasks() {
  return new Promise<void>((resolve) => {
    queueMicrotask(() => {
      queueMicrotask(resolve);
    });
  });
}

function makePayload(value: string, overrides: Partial<CellCommitPayload> = {}): CellCommitPayload {
  return {
    sheet: "Project Timeline",
    rowNumber: 4,
    columnKey: "status",
    value,
    ...overrides
  };
}

async function testSameCellWritesAreSerializedToLatestValue() {
  const writes: CellCommitPayload[] = [];
  const releaseWrite: Array<() => void> = [];
  const queue = createCellCommitQueue(async (payload) => {
    writes.push({ ...payload });
    await new Promise<void>((resolve) => releaseWrite.push(resolve));
  });

  const first = queue(makePayload("In Progress"));
  await flushMicrotasks();

  assert.deepEqual(
    writes.map((write) => write.value),
    ["In Progress"],
    "first same-cell write should start immediately"
  );

  const superseded = queue(makePayload("Blocked"));
  const latest = queue(makePayload("Complete"));
  await flushMicrotasks();

  assert.equal(writes.length, 1, "same-cell writes must not overlap while the first write is in flight");

  releaseWrite[0]();
  await first;
  await flushMicrotasks();

  assert.deepEqual(
    writes.map((write) => write.value),
    ["In Progress", "Complete"],
    "queued same-cell writes should coalesce to the latest value"
  );

  releaseWrite[1]();
  await Promise.all([superseded, latest]);
}

async function testDifferentCellsCanWriteConcurrently() {
  const writes: CellCommitPayload[] = [];
  const queue = createCellCommitQueue(async (payload) => {
    writes.push({ ...payload });
    await new Promise(() => undefined);
  });

  void queue(makePayload("In Progress"));
  void queue(makePayload("Paid", { sheet: "Budget Tracker", rowNumber: 12, columnKey: "paidStatus" }));
  await flushMicrotasks();

  assert.deepEqual(
    writes.map((write) => `${write.sheet}:${write.rowNumber}:${write.columnKey}`),
    ["Project Timeline:4:status", "Budget Tracker:12:paidStatus"],
    "different cells should not be blocked by an unrelated in-flight write"
  );
}

async function main() {
  await testSameCellWritesAreSerializedToLatestValue();
  await testDifferentCellsCanWriteConcurrently();
  console.log("Cell commit queue regression tests passed.");
}

void main();
