import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseSheetUpdatePayload, updateSheetCell } from "../lib/sheets";

describe("select update validation", () => {
  it("accepts configured select options", () => {
    assert.deepEqual(
      parseSheetUpdatePayload({
        sheet: "Project Timeline",
        rowNumber: 4,
        columnKey: "status",
        value: "Complete"
      }),
      {
        sheet: "Project Timeline",
        rowNumber: 4,
        columnKey: "status",
        value: "Complete"
      }
    );
  });

  it("rejects unconfigured select strings before they can corrupt sheet state", () => {
    assert.throws(
      () =>
        parseSheetUpdatePayload({
          sheet: "Project Timeline",
          rowNumber: 4,
          columnKey: "status",
          value: "Completed"
        }),
      /value for status must be one of: Not Started, In Progress, Blocked, Complete/
    );
  });

  it("rejects numeric values for select columns", () => {
    assert.throws(
      () =>
        parseSheetUpdatePayload({
          sheet: "Budget Tracker",
          rowNumber: 4,
          columnKey: "paidStatus",
          value: 1
        }),
      /value for paidStatus must be one of: Pending, No, Yes/
    );
  });

  it("guards the Google Sheets write sink for direct callers", async () => {
    await assert.rejects(
      () =>
        updateSheetCell({
          sheet: "KPI Tracking",
          rowNumber: 4,
          columnKey: "status",
          value: "Off Track"
        }),
      /value for status must be one of: On Track, Needs Attention/
    );
  });
});
