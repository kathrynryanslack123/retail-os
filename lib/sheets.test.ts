import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { google } from "googleapis";
import { escapeFormulaLikeValue, updateSheetCell } from "./sheets";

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

  it("escapes values at the Google Sheets USER_ENTERED write sink", async () => {
    const originalSpreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
    const originalServiceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const originalPrivateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
    const originalGoogleAuth = google.auth.GoogleAuth;
    const originalSheets = google.sheets;
    const updateCalls: unknown[] = [];

    process.env.GOOGLE_SHEETS_SPREADSHEET_ID = "test-spreadsheet";
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = "retail-os@test-project.iam.gserviceaccount.com";
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY =
      "-----BEGIN PRIVATE KEY-----\\nnot-a-real-key-for-this-mocked-test\\n-----END PRIVATE KEY-----";

    google.auth.GoogleAuth = class {} as typeof google.auth.GoogleAuth;
    google.sheets = (() => ({
      spreadsheets: {
        values: {
          update: async (request: unknown) => {
            updateCalls.push(request);
          }
        }
      }
    })) as typeof google.sheets;

    try {
      await updateSheetCell({
        sheet: "Project Timeline",
        rowNumber: 4,
        columnKey: "notes",
        value: "=IMPORTDATA(\"https://example.com/private.csv\")"
      });
    } finally {
      if (originalSpreadsheetId === undefined) {
        delete process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
      } else {
        process.env.GOOGLE_SHEETS_SPREADSHEET_ID = originalSpreadsheetId;
      }

      if (originalServiceAccountEmail === undefined) {
        delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
      } else {
        process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = originalServiceAccountEmail;
      }

      if (originalPrivateKey === undefined) {
        delete process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
      } else {
        process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY = originalPrivateKey;
      }

      google.auth.GoogleAuth = originalGoogleAuth;
      google.sheets = originalSheets;
    }

    assert.deepEqual(updateCalls, [
      {
        spreadsheetId: "test-spreadsheet",
        range: "Project Timeline!J4",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["'=IMPORTDATA(\"https://example.com/private.csv\")"]]
        }
      }
    ]);
  });
});
