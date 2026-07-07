import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coerceInputValue, parseSheetUpdatePayload } from "../lib/sheets";

describe("coerceInputValue", () => {
  it("preserves blank numeric values instead of coercing them to zero", () => {
    assert.equal(coerceInputValue("", "number"), "");
    assert.equal(coerceInputValue("   ", "currency"), "");
    assert.equal(coerceInputValue("\t", "percent"), "");
  });

  it("coerces populated numeric values", () => {
    assert.equal(coerceInputValue("42", "number"), 42);
    assert.equal(coerceInputValue(" 12.5 ", "currency"), 12.5);
  });
});

describe("parseSheetUpdatePayload", () => {
  it("accepts data rows within the configured table range", () => {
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

  it("rejects header and out-of-range row writes", () => {
    assert.throws(
      () =>
        parseSheetUpdatePayload({
          sheet: "Project Timeline",
          rowNumber: 3,
          columnKey: "status",
          value: "Complete"
        }),
      /rowNumber must be between 4 and 200/
    );

    assert.throws(
      () =>
        parseSheetUpdatePayload({
          sheet: "Project Timeline",
          rowNumber: 201,
          columnKey: "status",
          value: "Complete"
        }),
      /rowNumber must be between 4 and 200/
    );
  });

  it("keeps cleared numeric cells blank", () => {
    assert.deepEqual(
      parseSheetUpdatePayload({
        sheet: "Budget Tracker",
        rowNumber: 4,
        columnKey: "actualCost",
        value: ""
      }),
      {
        sheet: "Budget Tracker",
        rowNumber: 4,
        columnKey: "actualCost",
        value: ""
      }
    );
  });
});
