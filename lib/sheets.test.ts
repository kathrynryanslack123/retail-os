import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { escapeFormulaLikeValue } from "./sheets";

describe("escapeFormulaLikeValue", () => {
  it("escapes strings that Google Sheets would evaluate as formulas", () => {
    assert.equal(escapeFormulaLikeValue("=IMPORTDATA(\"https://example.com/private.csv\")"), "'=IMPORTDATA(\"https://example.com/private.csv\")");
    assert.equal(escapeFormulaLikeValue("+SUM(A1:A2)"), "'+SUM(A1:A2)");
    assert.equal(escapeFormulaLikeValue("-HYPERLINK(\"https://example.com\", \"click\")"), "'-HYPERLINK(\"https://example.com\", \"click\")");
    assert.equal(escapeFormulaLikeValue("@SUM(A1:A2)"), "'@SUM(A1:A2)");
    assert.equal(escapeFormulaLikeValue(" \t=IMPORTXML(\"https://example.com\", \"//title\")"), "' \t=IMPORTXML(\"https://example.com\", \"//title\")");
  });

  it("preserves safe strings, already-escaped strings, and numeric values", () => {
    assert.equal(escapeFormulaLikeValue("Launch notes"), "Launch notes");
    assert.equal(escapeFormulaLikeValue("'=already literal"), "'=already literal");
    assert.equal(escapeFormulaLikeValue(42), 42);
    assert.equal(escapeFormulaLikeValue(-5), -5);
  });
});
