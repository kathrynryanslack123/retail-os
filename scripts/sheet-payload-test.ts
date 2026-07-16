import assert from "node:assert/strict";
import { parseSheetUpdatePayload } from "../lib/sheets";

assert.equal(
  parseSheetUpdatePayload({
    sheet: "Merch Tracker",
    rowNumber: 4,
    columnKey: "unitsSold",
    value: "1,234"
  }).value,
  1234
);

assert.equal(
  parseSheetUpdatePayload({
    sheet: "Budget Tracker",
    rowNumber: 4,
    columnKey: "actualCost",
    value: "$1,250.50"
  }).value,
  1250.5
);

assert.equal(
  parseSheetUpdatePayload({
    sheet: "KPI Tracking",
    rowNumber: 4,
    columnKey: "actual",
    value: "(42)"
  }).value,
  -42
);

assert.equal(
  parseSheetUpdatePayload({
    sheet: "Project Timeline",
    rowNumber: 4,
    columnKey: "notes",
    value: "12x"
  }).value,
  "12x"
);

assert.throws(
  () =>
    parseSheetUpdatePayload({
      sheet: "Merch Tracker",
      rowNumber: 4,
      columnKey: "unitsSold",
      value: "12x"
    }),
  /valid numbers/
);

assert.throws(
  () =>
    parseSheetUpdatePayload({
      sheet: "KPI Tracking",
      rowNumber: 4,
      columnKey: "actual",
      value: Infinity
    }),
  /finite number/
);

console.log("sheet payload validation tests passed");
