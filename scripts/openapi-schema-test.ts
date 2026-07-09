import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/openapi.json/route";
import { sheetDefinitions } from "@/lib/sheet-config";

type UpdateCellRequestSchema = {
  properties: {
    sheet: { enum: string[] };
    columnKey: { description: string; enum: string[] };
  };
};

async function main() {
  const request = new NextRequest("https://retail.example/api/openapi.json");
  const response = await GET(request);
  const schema = await response.json();
  const updateCellSchema = schema.components.schemas.UpdateCellRequest as UpdateCellRequestSchema;

  const expectedSheets = Object.keys(sheetDefinitions).sort();
  const expectedEditableColumnKeys = Array.from(
    new Set(
      Object.values(sheetDefinitions).flatMap((definition) =>
        definition.columns.filter((column) => column.editable).map((column) => column.key)
      )
    )
  ).sort();

  assert.deepEqual([...updateCellSchema.properties.sheet.enum].sort(), expectedSheets);
  assert.deepEqual([...updateCellSchema.properties.columnKey.enum].sort(), expectedEditableColumnKeys);
  assert(!updateCellSchema.properties.columnKey.enum.includes("inStock"));
  assert(!updateCellSchema.properties.columnKey.description.includes("inStock"));
}

void main();
