import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Scenario } from "@/models/Scenario";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await connectToDatabase();

    const scenario = await Scenario.findOne({ shortId: id }).lean();
    if (!scenario) {
      return NextResponse.json(
        { error: `Scenario "${id}" not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load scenario.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
