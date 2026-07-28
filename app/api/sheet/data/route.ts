import { NextResponse } from "next/server";
import { isRetailEventOsEnabled } from "@/lib/feature-flags";
import { getCommandCenterData } from "@/lib/sheets";

export const runtime = "nodejs";

export async function GET() {
  if (!isRetailEventOsEnabled()) {
    return NextResponse.json({ error: "Feature disabled." }, { status: 404 });
  }

  try {
    const data = await getCommandCenterData();
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Google Sheet data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
